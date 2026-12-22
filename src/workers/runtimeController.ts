import {
  buildRunRequest,
  createRequestId,
  routeOutboundMessage,
  type RunDispatchOptions,
} from './messageRouter';
import type {
  RuntimeKind,
  WorkerOutboundMessage,
  WorkerStatus,
} from '../types/phascolar';

export interface RuntimeCallbacks {
  onStatus: (status: WorkerStatus, detail: string, source?: string) => void;
  onStdout: (text: string) => void;
  onStderr: (text: string) => void;
  onResult: (msg: Extract<WorkerOutboundMessage, { type: 'result' }>) => void;
  onError: (message: string, durationMs?: number) => void;
}

export class RuntimeController {
  private workers: Partial<Record<RuntimeKind, Worker>> = {};
  private activeRequestId: string | null = null;
  private activeRuntime: RuntimeKind | null = null;
  private timeoutTimer: number | null = null;

  private getOrCreateWorker(runtime: RuntimeKind): Worker {
    const existing = this.workers[runtime];
    if (existing) {
      return existing;
    }

    let worker: Worker;
    switch (runtime) {
      case 'python':
        worker = new Worker(new URL('./pythonWorker.ts', import.meta.url), {
          type: 'module',
          name: 'phascolar-python',
        });
        break;
      case 'zig-wasm':
        worker = new Worker(new URL('./zigWasmWorker.ts', import.meta.url), {
          type: 'module',
          name: 'phascolar-zig-wasm',
        });
        break;
      case 'javascript':
        worker = new Worker(new URL('./jsSandboxWorker.ts', import.meta.url), {
          type: 'module',
          name: 'phascolar-js-sandbox',
        });
        break;
    }

    this.workers[runtime] = worker;
    return worker;
  }

  private clearTimer(): void {
    if (this.timeoutTimer !== null) {
      window.clearTimeout(this.timeoutTimer);
      this.timeoutTimer = null;
    }
  }

  private terminateWorker(runtime: RuntimeKind): void {
    const worker = this.workers[runtime];
    if (worker) {
      worker.terminate();
      delete this.workers[runtime];
    }
  }

  run(options: RunDispatchOptions, callbacks: RuntimeCallbacks): void {
    this.cancel('Superseded by new execution request.');

    const req = buildRunRequest(options);
    this.activeRequestId = req.requestId;
    this.activeRuntime = options.runtime;

    const worker = this.getOrCreateWorker(options.runtime);

    worker.onmessage = (event: MessageEvent<unknown>) => {
      routeOutboundMessage(this.activeRequestId, event.data, {
        onStatus: (msg) => {
          callbacks.onStatus(msg.status, msg.detail, msg.source);
        },
        onStdout: (msg) => {
          callbacks.onStdout(msg.text);
        },
        onStderr: (msg) => {
          callbacks.onStderr(msg.text);
        },
        onResult: (msg) => {
          this.clearTimer();
          this.activeRequestId = null;
          this.activeRuntime = null;
          callbacks.onStatus('ready', `Completed in ${msg.durationMs} ms.`, msg.source);
          callbacks.onResult(msg);
        },
        onError: (msg) => {
          this.clearTimer();
          this.activeRequestId = null;
          this.activeRuntime = null;
          callbacks.onStatus('error', msg.message);
          callbacks.onError(msg.message, msg.durationMs);
        },
      });
    };

    worker.onerror = (event: ErrorEvent) => {
      this.clearTimer();
      const message =
        event.message ||
        'Could not run this example right now. Please refresh the page and try again.';
      this.terminateWorker(options.runtime);
      this.activeRequestId = null;
      this.activeRuntime = null;
      callbacks.onStatus('error', message);
      callbacks.onError(message);
    };

    this.timeoutTimer = window.setTimeout(() => {
      const elapsedSeconds = (req.timeoutMs / 1000).toFixed(0);
      this.terminateWorker(options.runtime);
      this.activeRequestId = null;
      this.activeRuntime = null;
      const message = `This example took longer than ${elapsedSeconds} seconds and was stopped automatically.`;
      callbacks.onStatus('cancelled', message);
      callbacks.onError(message, req.timeoutMs);
    }, req.timeoutMs);

    callbacks.onStatus('loading', 'Preparing Python…');
    worker.postMessage(req);
  }

  cancel(reason = 'Execution cancelled by user; worker terminated.'): boolean {
    this.clearTimer();
    const hadActive = this.activeRuntime !== null;
    if (this.activeRuntime) {
      this.terminateWorker(this.activeRuntime);
    }
    this.activeRequestId = null;
    this.activeRuntime = null;
    if (hadActive && reason) {
      return true;
    }
    return false;
  }

  resetRuntime(runtime: RuntimeKind): void {
    this.cancel();
    const worker = this.workers[runtime];
    if (worker) {
      worker.postMessage({
        type: 'reset',
        requestId: createRequestId('reset'),
      });
    }
  }

  disposeAll(): void {
    this.clearTimer();
    (['python', 'zig-wasm', 'javascript'] as RuntimeKind[]).forEach((rt) => {
      this.terminateWorker(rt);
    });
    this.activeRequestId = null;
    this.activeRuntime = null;
  }
}
