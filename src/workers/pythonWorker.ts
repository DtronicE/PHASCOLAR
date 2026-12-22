/// <reference lib="webworker" />
import { isValidInboundMessage } from './messageRouter';
import type { WorkerOutboundMessage, WorkerRunRequest } from '../types/phascolar';

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: { batched: (line: string) => void }) => void;
  setStderr: (options: { batched: (line: string) => void }) => void;
  setInterruptBuffer?: (buffer: Uint8Array) => void;
  globals: {
    get: (name: string) => unknown;
    set: (name: string, value: unknown) => void;
    delete: (name: string) => void;
  };
}

declare function loadPyodide(options: { indexURL: string }): Promise<PyodideInstance>;

const ctx = self as DedicatedWorkerGlobalScope;
const DEFAULT_LOCAL_PYODIDE_URL = './pyodide/';
const DEFAULT_CDN_PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';

let pyodide: PyodideInstance | null = null;
let loadedFromUrl: string | null = null;

function post(message: WorkerOutboundMessage): void {
  ctx.postMessage(message);
}

async function tryImportPyodide(baseUrl: string): Promise<PyodideInstance> {
  const normalized = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const moduleUrl = `${normalized}pyodide.mjs`;

  // Dynamically import the ES module entrypoint (works for both local ./pyodide/ and CDN).
  const mod = (await import(/* @vite-ignore */ moduleUrl)) as {
    loadPyodide?: typeof loadPyodide;
  };
  if (typeof mod.loadPyodide !== 'function') {
    throw new Error(`Module at ${moduleUrl} did not export loadPyodide().`);
  }

  return mod.loadPyodide({ indexURL: normalized });
}

async function ensurePyodide(requestId: string, preferredUrl?: string): Promise<PyodideInstance> {
  if (pyodide) {
    return pyodide;
  }

  const candidates = preferredUrl
    ? [preferredUrl]
    : [DEFAULT_LOCAL_PYODIDE_URL, DEFAULT_CDN_PYODIDE_URL];

  const errors: string[] = [];

  for (const url of candidates) {
    post({
      type: 'status',
      requestId,
      status: 'loading',
      detail: 'Preparing Python…',
      source: url,
    });

    try {
      const instance = await tryImportPyodide(url);
      pyodide = instance;
      loadedFromUrl = url;
      post({
        type: 'status',
        requestId,
        status: 'ready',
        detail: 'Ready',
        source: url,
      });
      return instance;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${url}: ${message}`);
    }
  }

  // Keep technical diagnostics in internal developer console only.
  console.warn('[phascolar internal] runtime bootstrap attempts failed:', errors);
  throw new Error(
    'Python could not start right now. Please check your connection and try running this example again.',
  );
}

async function handleRun(req: WorkerRunRequest): Promise<void> {
  const startedAt = performance.now();

  try {
    const py = await ensurePyodide(req.requestId, req.pyodideIndexUrl);

    py.setStdout({
      batched: (line: string) => {
        post({ type: 'stdout', requestId: req.requestId, text: line });
      },
    });

    py.setStderr({
      batched: (line: string) => {
        post({ type: 'stderr', requestId: req.requestId, text: line });
      },
    });

    post({
      type: 'status',
      requestId: req.requestId,
      status: 'running',
      detail: 'Running…',
      source: loadedFromUrl ?? undefined,
    });

    // Isolate user execution inside a clean namespace per run while keeping builtins intact.
    await py.runPythonAsync(`
import sys, traceback
__phascolar_ns = {"__name__": "__main__"}
`);

    const wrappedCode = req.code;
    await py.runPythonAsync(`exec(${JSON.stringify(wrappedCode)}, __phascolar_ns)`);

    if (req.mode === 'check' && req.solutionCheckCode) {
      const rawJson = await py.runPythonAsync(`
import json as __p_json
__p_results = []
${req.solutionCheckCode}
__p_json.dumps(__p_results)
`);
      const parsed =
        typeof rawJson === 'string'
          ? (JSON.parse(rawJson) as { passed: boolean; label: string; detail: string }[])
          : [];
      const allPassed = parsed.length > 0 && parsed.every((item) => item.passed);
      post({
        type: 'result',
        requestId: req.requestId,
        ok: allPassed,
        durationMs: Math.round(performance.now() - startedAt),
        summary: parsed,
        source: loadedFromUrl ?? undefined,
      });
      return;
    }

    post({
      type: 'result',
      requestId: req.requestId,
      ok: true,
      durationMs: Math.round(performance.now() - startedAt),
      source: loadedFromUrl ?? undefined,
    });
  } catch (err) {
    const durationMs = Math.round(performance.now() - startedAt);
    const message = err instanceof Error ? err.message : String(err);
    post({
      type: 'stderr',
      requestId: req.requestId,
      text: message,
    });
    post({
      type: 'error',
      requestId: req.requestId,
      message,
      durationMs,
    });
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
      status: pyodide ? 'ready' : 'idle',
      detail: pyodide ? `Pyodide warm (${loadedFromUrl})` : 'Pyodide not loaded yet (lazy).',
      source: loadedFromUrl ?? undefined,
    });
    return;
  }

  if (msg.type === 'reset') {
    pyodide = null;
    loadedFromUrl = null;
    post({
      type: 'status',
      requestId: msg.requestId,
      status: 'idle',
      detail: 'Python runtime state cleared.',
    });
    return;
  }

  if (msg.type === 'run') {
    void handleRun(msg);
  }
};
