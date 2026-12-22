/// <reference lib="webworker" />
import { isValidInboundMessage } from './messageRouter';
import type {
  SolutionTestSummary,
  WorkerOutboundMessage,
  WorkerRunRequest,
} from '../types/phascolar';

const ctx = self as DedicatedWorkerGlobalScope;

function post(message: WorkerOutboundMessage): void {
  ctx.postMessage(message);
}

function formatArg(arg: unknown): string {
  if (typeof arg === 'string') return arg;
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
}

async function handleRun(req: WorkerRunRequest): Promise<void> {
  const startedAt = performance.now();

  post({
    type: 'status',
    requestId: req.requestId,
    status: 'running',
    detail: 'Executing JavaScript worker sandbox…',
    source: 'browser-js-worker',
  });

  const sandboxConsole = {
    log: (...args: unknown[]) => {
      post({
        type: 'stdout',
        requestId: req.requestId,
        text: args.map(formatArg).join(' '),
      });
    },
    error: (...args: unknown[]) => {
      post({
        type: 'stderr',
        requestId: req.requestId,
        text: args.map(formatArg).join(' '),
      });
    },
    warn: (...args: unknown[]) => {
      post({
        type: 'stderr',
        requestId: req.requestId,
        text: args.map(formatArg).join(' '),
      });
    },
  };

  try {
    if (req.mode === 'check' && req.solutionCheckCode) {
      const fn = new Function(
        'console',
        `return (async () => {\n${req.code}\nconst __results = [];\n${req.solutionCheckCode}\nreturn __results;\n})();`,
      ) as (c: typeof sandboxConsole) => Promise<SolutionTestSummary[]>;
      const results = await fn(sandboxConsole);
      const passed = Array.isArray(results) && results.length > 0 && results.every((r) => r.passed);
      post({
        type: 'result',
        requestId: req.requestId,
        ok: passed,
        durationMs: Math.round(performance.now() - startedAt),
        summary: results,
        source: 'browser-js-worker',
      });
      return;
    }

    const fn = new Function(
      'console',
      `return (async () => {\n${req.code}\n})();`,
    ) as (c: typeof sandboxConsole) => Promise<unknown>;
    await fn(sandboxConsole);

    post({
      type: 'result',
      requestId: req.requestId,
      ok: true,
      durationMs: Math.round(performance.now() - startedAt),
      source: 'browser-js-worker',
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
  if (msg.type === 'ping' || msg.type === 'reset') {
    post({
      type: 'status',
      requestId: msg.requestId,
      status: 'ready',
      detail: 'JavaScript worker sandbox ready.',
      source: 'browser-js-worker',
    });
    return;
  }
  if (msg.type === 'run') {
    void handleRun(msg);
  }
};
