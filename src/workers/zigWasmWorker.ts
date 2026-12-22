/// <reference lib="webworker" />
import {
  computeExpectedChecksum,
  decodeGraderWasmBytes,
  type PhascolarGraderExports,
} from './graderWasmBytes';
import { isValidInboundMessage } from './messageRouter';
import type {
  SolutionTestSummary,
  WorkerOutboundMessage,
  WorkerRunRequest,
} from '../types/phascolar';

const ctx = self as DedicatedWorkerGlobalScope;
const DEFAULT_WASM_URL = './wasm/phascolar_grader.wasm';

interface LoadedWasm {
  exports: PhascolarGraderExports;
  sourceLabel: string;
  byteLength: number;
}

let cachedWasm: LoadedWasm | null = null;

function post(message: WorkerOutboundMessage): void {
  ctx.postMessage(message);
}

async function loadGraderWasm(requestId: string, artifactUrl?: string): Promise<LoadedWasm> {
  if (cachedWasm) {
    return cachedWasm;
  }

  const targetUrl = artifactUrl ?? DEFAULT_WASM_URL;
  post({
    type: 'status',
    requestId,
    status: 'loading',
    detail: `Checking for Zig-compiled artifact at ${targetUrl}…`,
  });

  try {
    const response = await fetch(targetUrl);
    if (response.ok) {
      const contentType = response.headers.get('content-type') ?? '';
      const buffer = await response.arrayBuffer();
      const header = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
      const isWasmMagic =
        header[0] === 0x00 &&
        header[1] === 0x61 &&
        header[2] === 0x73 &&
        header[3] === 0x6d;

      if (isWasmMagic && !contentType.includes('text/html')) {
        const instantiated = await WebAssembly.instantiate(buffer);
        const exports = instantiated.instance.exports as unknown as PhascolarGraderExports;
        cachedWasm = {
          exports,
          sourceLabel: `zig-artifact (${targetUrl})`,
          byteLength: buffer.byteLength,
        };
        post({
          type: 'status',
          requestId,
          status: 'ready',
          detail: `Loaded Zig-compiled Wasm (${buffer.byteLength} bytes).`,
          source: cachedWasm.sourceLabel,
        });
        return cachedWasm;
      }
    }
  } catch {
    // Expected before `zig build` or when running under file:// without a server.
  }

  const fallbackBytes = decodeGraderWasmBytes();
  const instantiated = await WebAssembly.instantiate(fallbackBytes);
  const exports = instantiated.instance.exports as unknown as PhascolarGraderExports;
  cachedWasm = {
    exports,
    sourceLabel: 'embedded-abi-fallback (462 bytes — compile zig/grader.zig to replace)',
    byteLength: fallbackBytes.byteLength,
  };
  post({
    type: 'status',
    requestId,
    status: 'ready',
    detail: `Loaded embedded ABI-compatible Wasm (${fallbackBytes.byteLength} bytes).`,
    source: cachedWasm.sourceLabel,
  });
  return cachedWasm;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
}

interface ParsedZigHarness {
  sumA: number;
  sumB: number;
  fibN: number;
  sampleText: string;
  expectedSum: number;
  expectedFib: number;
}

function parseHarness(code: string): ParsedZigHarness {
  const num = (key: string, fallback: number): number => {
    const match = code.match(new RegExp(`${key}\\s*=\\s*(-?\\d+)`));
    if (!match) return fallback;
    const value = Number(match[1]);
    return Number.isFinite(value) ? value : fallback;
  };
  const str = (key: string, fallback: string): string => {
    const match = code.match(new RegExp(`${key}\\s*=\\s*"([^"]*)"`));
    return match ? match[1] : fallback;
  };

  return {
    sumA: num('sum_a', 19),
    sumB: num('sum_b', 23),
    fibN: Math.max(0, Math.min(46, num('fib_n', 10))),
    sampleText: str('sample_text', 'PHASCOLAR'),
    expectedSum: num('expected_sum', 42),
    expectedFib: num('expected_fib', 55),
  };
}

function referenceFibonacci(n: number): number {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  let prev = 0;
  let curr = 1;
  for (let i = 2; i <= n; i += 1) {
    const next = (prev + curr) >>> 0;
    prev = curr;
    curr = next;
  }
  return curr;
}

async function handleRun(req: WorkerRunRequest): Promise<void> {
  const startedAt = performance.now();

  try {
    const loaded = await loadGraderWasm(req.requestId, req.wasmArtifactUrl);
    const { exports, sourceLabel, byteLength } = loaded;

    post({
      type: 'status',
      requestId: req.requestId,
      status: 'running',
      detail: 'Running WebAssembly linear-memory grader…',
      source: sourceLabel,
    });

    const args = parseHarness(req.code);

    exports.reset_heap();
    const selfTest = exports.run_self_test() >>> 0;
    const actualSum = exports.grade_sum(args.sumA, args.sumB) | 0;
    const actualFib = exports.grade_fibonacci(args.fibN) >>> 0;

    const encoded = new TextEncoder().encode(args.sampleText);
    const ptr = exports.alloc(encoded.length);
    if (encoded.length > 0 && ptr === 0) {
      throw new Error(`Wasm bump allocator returned 0 (out of heap) for ${encoded.length} bytes.`);
    }

    let actualChecksum = 7;
    let hexPreview = '';
    if (encoded.length > 0) {
      const memView = new Uint8Array(exports.memory.buffer, ptr, encoded.length);
      memView.set(encoded);
      actualChecksum = exports.grade_byte_checksum(ptr, encoded.length) >>> 0;
      hexPreview = toHex(memView);
    }

    const expectedChecksum = computeExpectedChecksum(args.sampleText);
    const refFib = referenceFibonacci(args.fibN);

    post({
      type: 'stdout',
      requestId: req.requestId,
      text: `[wasm source] ${sourceLabel} (${byteLength} bytes)`,
    });
    post({
      type: 'stdout',
      requestId: req.requestId,
      text: `run_self_test() => ${selfTest === 1 ? '1 (pass)' : '0 (fail)'}`,
    });
    post({
      type: 'stdout',
      requestId: req.requestId,
      text: `grade_sum(${args.sumA}, ${args.sumB}) => ${actualSum}`,
    });
    post({
      type: 'stdout',
      requestId: req.requestId,
      text: `grade_fibonacci(${args.fibN}) => ${actualFib}`,
    });
    post({
      type: 'stdout',
      requestId: req.requestId,
      text: `alloc(${encoded.length}) => offset ${ptr} | bytes: [${hexPreview || 'empty'}]`,
    });
    post({
      type: 'stdout',
      requestId: req.requestId,
      text: `grade_byte_checksum(${ptr}, ${encoded.length}) => ${actualChecksum} (expected ${expectedChecksum})`,
    });

    const summary: SolutionTestSummary[] = [
      {
        passed: selfTest === 1,
        label: 'Module self-test',
        detail: selfTest === 1 ? 'run_self_test() returned 1.' : 'run_self_test() returned 0.',
      },
      {
        passed: actualSum === args.expectedSum,
        label: 'grade_sum prediction',
        detail: `Wasm returned ${actualSum}; expected_sum was ${args.expectedSum}.`,
      },
      {
        passed: actualFib === args.expectedFib && actualFib === refFib,
        label: 'grade_fibonacci prediction',
        detail: `Wasm returned ${actualFib}; expected_fib was ${args.expectedFib} (reference ${refFib}).`,
      },
      {
        passed: actualChecksum === expectedChecksum,
        label: 'Linear-memory checksum',
        detail: `"${args.sampleText}" at offset ${ptr} hashed to ${actualChecksum} (expected ${expectedChecksum}).`,
      },
    ];

    const ok = req.mode === 'check' ? summary.every((s) => s.passed) : selfTest === 1;

    post({
      type: 'result',
      requestId: req.requestId,
      ok,
      durationMs: Math.round(performance.now() - startedAt),
      summary: req.mode === 'check' ? summary : undefined,
      source: sourceLabel,
      memorySnapshot: {
        offset: ptr,
        length: encoded.length,
        hex: hexPreview,
        checksum: actualChecksum,
      },
    });
  } catch (err) {
    const durationMs = Math.round(performance.now() - startedAt);
    const message = err instanceof Error ? err.message : String(err);
    post({ type: 'stderr', requestId: req.requestId, text: message });
    post({ type: 'error', requestId: req.requestId, message, durationMs });
  }
}

ctx.onmessage = (event: MessageEvent<unknown>) => {
  if (!isValidInboundMessage(event.data)) {
    return;
  }
  const msg = event.data;

  if (msg.type === 'ping') {
    post({
      type: 'status',
      requestId: msg.requestId,
      status: cachedWasm ? 'ready' : 'idle',
      detail: cachedWasm ? cachedWasm.sourceLabel : 'Zig/Wasm module not loaded yet (lazy).',
      source: cachedWasm?.sourceLabel,
    });
    return;
  }

  if (msg.type === 'reset') {
    if (cachedWasm) {
      cachedWasm.exports.reset_heap();
    }
    post({
      type: 'status',
      requestId: msg.requestId,
      status: 'ready',
      detail: 'Wasm linear-memory heap reset.',
      source: cachedWasm?.sourceLabel,
    });
    return;
  }

  if (msg.type === 'run') {
    void handleRun(msg);
  }
};
