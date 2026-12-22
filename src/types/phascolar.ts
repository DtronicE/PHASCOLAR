export type RuntimeKind = 'python' | 'zig-wasm' | 'javascript';

export type ThemeMode = 'light' | 'dark';

export type AppView = 'reader' | 'architecture' | 'guide';

export type WorkerStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'running'
  | 'cancelled'
  | 'error';

export type ExecutionMode = 'run' | 'check';

export interface SolutionTestSummary {
  passed: boolean;
  label: string;
  detail: string;
}

export interface ChapterDefinition {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  runtime: RuntimeKind;
  runtimeLabel: string;
  fileName: string;
  estimatedMinutes: number;
  markdown: string;
  starterCode: string;
  solutionCode: string;
  hint: string;
  solutionCheckCode?: string;
  rubric: string[];
  zigArgs?: {
    sumA: number;
    sumB: number;
    fibN: number;
    sampleText: string;
  };
}

export interface ChapterProgressRecord {
  chapterId: string;
  code: string;
  notes: string;
  completed: boolean;
  lastSavedAt: string;
  lastRunAt: string | null;
  lastRunPassed: boolean | null;
}

export interface ProgressExportEnvelope {
  format: 'phascolar-progress';
  schemaVersion: 1;
  exportedAt: string;
  activeChapterId: string;
  chapters: Record<string, ChapterProgressRecord>;
}

export interface WorkerRunRequest {
  type: 'run';
  requestId: string;
  chapterId: string;
  runtime: RuntimeKind;
  mode: ExecutionMode;
  code: string;
  solutionCheckCode?: string;
  timeoutMs: number;
  pyodideIndexUrl?: string;
  wasmArtifactUrl?: string;
}

export interface WorkerResetRequest {
  type: 'reset';
  requestId: string;
}

export interface WorkerPingRequest {
  type: 'ping';
  requestId: string;
}

export type WorkerInboundMessage =
  | WorkerRunRequest
  | WorkerResetRequest
  | WorkerPingRequest;

export type WorkerOutboundMessage =
  | {
      type: 'status';
      requestId: string;
      status: WorkerStatus;
      detail: string;
      source?: string;
    }
  | {
      type: 'stdout';
      requestId: string;
      text: string;
    }
  | {
      type: 'stderr';
      requestId: string;
      text: string;
    }
  | {
      type: 'result';
      requestId: string;
      ok: boolean;
      durationMs: number;
      summary?: SolutionTestSummary[];
      source?: string;
      memorySnapshot?: {
        offset: number;
        length: number;
        hex: string;
        checksum: number;
      };
    }
  | {
      type: 'error';
      requestId: string;
      message: string;
      durationMs?: number;
    };

export interface ConsoleEntry {
  id: string;
  stream: 'stdout' | 'stderr' | 'system' | 'check-pass' | 'check-fail';
  text: string;
  timestamp: string;
}

export interface RuntimeExecutionReport {
  runtime: RuntimeKind;
  status: WorkerStatus;
  sourceLabel: string;
  detail: string;
}
