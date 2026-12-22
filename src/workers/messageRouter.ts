import type {
  ExecutionMode,
  RuntimeKind,
  WorkerInboundMessage,
  WorkerOutboundMessage,
  WorkerRunRequest,
} from '../types/phascolar';

export interface RunDispatchOptions {
  chapterId: string;
  runtime: RuntimeKind;
  mode: ExecutionMode;
  code: string;
  solutionCheckCode?: string;
  timeoutMs: number;
  pyodideIndexUrl?: string;
  wasmArtifactUrl?: string;
}

let sequenceCounter = 0;

export function createRequestId(prefix = 'req'): string {
  sequenceCounter += 1;
  return `${prefix}-${Date.now()}-${sequenceCounter}`;
}

export function resolveWorkerChannel(runtime: RuntimeKind): 'python' | 'zig-wasm' | 'javascript' {
  switch (runtime) {
    case 'python':
      return 'python';
    case 'zig-wasm':
      return 'zig-wasm';
    case 'javascript':
      return 'javascript';
  }
}

export function clampTimeoutMs(timeoutMs: number): number {
  if (!Number.isFinite(timeoutMs)) return 15_000;
  return Math.min(60_000, Math.max(1_000, Math.round(timeoutMs)));
}

export function buildRunRequest(options: RunDispatchOptions): WorkerRunRequest {
  return {
    type: 'run',
    requestId: createRequestId(options.runtime),
    chapterId: options.chapterId,
    runtime: options.runtime,
    mode: options.mode,
    code: options.code,
    solutionCheckCode: options.solutionCheckCode,
    timeoutMs: clampTimeoutMs(options.timeoutMs),
    pyodideIndexUrl: options.pyodideIndexUrl,
    wasmArtifactUrl: options.wasmArtifactUrl,
  };
}

export function isValidInboundMessage(value: unknown): value is WorkerInboundMessage {
  if (!value || typeof value !== 'object') return false;
  const msg = value as Record<string, unknown>;
  if (typeof msg.requestId !== 'string' || msg.requestId.length === 0) return false;

  if (msg.type === 'reset' || msg.type === 'ping') {
    return true;
  }

  if (msg.type === 'run') {
    return (
      typeof msg.chapterId === 'string' &&
      (msg.runtime === 'python' || msg.runtime === 'zig-wasm' || msg.runtime === 'javascript') &&
      (msg.mode === 'run' || msg.mode === 'check') &&
      typeof msg.code === 'string' &&
      typeof msg.timeoutMs === 'number' &&
      Number.isFinite(msg.timeoutMs)
    );
  }

  return false;
}

export function isValidOutboundMessage(value: unknown): value is WorkerOutboundMessage {
  if (!value || typeof value !== 'object') return false;
  const msg = value as Record<string, unknown>;
  if (typeof msg.requestId !== 'string' || msg.requestId.length === 0) return false;

  switch (msg.type) {
    case 'status':
      return typeof msg.status === 'string' && typeof msg.detail === 'string';
    case 'stdout':
    case 'stderr':
      return typeof msg.text === 'string';
    case 'result':
      return typeof msg.ok === 'boolean' && typeof msg.durationMs === 'number';
    case 'error':
      return typeof msg.message === 'string';
    default:
      return false;
  }
}

export function routeOutboundMessage(
  activeRequestId: string | null,
  message: unknown,
  handlers: {
    onStatus?: (msg: Extract<WorkerOutboundMessage, { type: 'status' }>) => void;
    onStdout?: (msg: Extract<WorkerOutboundMessage, { type: 'stdout' }>) => void;
    onStderr?: (msg: Extract<WorkerOutboundMessage, { type: 'stderr' }>) => void;
    onResult?: (msg: Extract<WorkerOutboundMessage, { type: 'result' }>) => void;
    onError?: (msg: Extract<WorkerOutboundMessage, { type: 'error' }>) => void;
    onIgnoredStale?: (requestId: string) => void;
  },
): boolean {
  if (!isValidOutboundMessage(message)) {
    return false;
  }

  if (activeRequestId && message.requestId !== activeRequestId) {
    handlers.onIgnoredStale?.(message.requestId);
    return false;
  }

  switch (message.type) {
    case 'status':
      handlers.onStatus?.(message);
      return true;
    case 'stdout':
      handlers.onStdout?.(message);
      return true;
    case 'stderr':
      handlers.onStderr?.(message);
      return true;
    case 'result':
      handlers.onResult?.(message);
      return true;
    case 'error':
      handlers.onError?.(message);
      return true;
  }
}
