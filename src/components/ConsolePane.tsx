import { Check, X, Trash2 } from 'lucide-react';
import type {
  ConsoleEntry,
  SolutionTestSummary,
  WorkerStatus,
} from '../types/phascolar';

interface ConsolePaneProps {
  entries: ConsoleEntry[];
  status: WorkerStatus;
  statusDetail: string;
  activeSource: string | null;
  lastDurationMs: number | null;
  solutionSummary: SolutionTestSummary[] | null;
  memorySnapshot: {
    offset: number;
    length: number;
    hex: string;
    checksum: number;
  } | null;
  onClear: () => void;
}

export function ConsolePane({
  entries,
  status,
  statusDetail,
  activeSource,
  lastDurationMs,
  solutionSummary,
  memorySnapshot,
  onClear,
}: ConsolePaneProps) {
  const statusLabel = (() => {
    switch (status) {
      case 'loading':
        return 'Loading runtime';
      case 'running':
        return 'Running';
      case 'cancelled':
        return 'Cancelled';
      case 'error':
        return 'Error';
      case 'ready':
        return 'Ready';
      default:
        return 'Idle';
    }
  })();

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 border-t border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between gap-4 px-4 py-2 border-b border-slate-800 bg-slate-900 shrink-0">
        <div className="flex items-center gap-3 min-w-0 text-xs">
          <span className="font-semibold text-slate-200 whitespace-nowrap">Console</span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span
            className={`whitespace-nowrap ${
              status === 'error'
                ? 'text-rose-400'
                : status === 'running' || status === 'loading'
                  ? 'text-sky-400'
                  : status === 'cancelled'
                    ? 'text-amber-400'
                    : 'text-slate-400'
            }`}
          >
            {statusLabel}
          </span>
          {lastDurationMs !== null && (
            <>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-slate-400 whitespace-nowrap">
                {lastDurationMs} ms
              </span>
            </>
          )}
          {activeSource && (
            <span className="hidden xl:inline text-slate-500 truncate max-w-[300px]">
              · {activeSource}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1.5 px-2 py-1 text-xs text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 font-mono text-[13px] leading-relaxed space-y-2">
        {solutionSummary && solutionSummary.length > 0 && (
          <div className="mb-3 pb-3 border-b border-slate-800 space-y-1.5">
            <div className="text-xs font-sans font-semibold text-slate-300">
              Solution check results
            </div>
            {solutionSummary.map((item) => (
              <div
                key={item.label}
                className="flex items-start gap-2 text-xs font-sans"
              >
                {item.passed ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <span className={item.passed ? 'text-emerald-300 font-medium' : 'text-rose-300 font-medium'}>
                    {item.passed ? 'Pass' : 'Fail'} · {item.label}:
                  </span>{' '}
                  <span className="text-slate-400">{item.detail}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {memorySnapshot && (
          <div className="mb-3 pb-3 border-b border-slate-800 text-xs space-y-1">
            <div className="font-sans font-semibold text-slate-300">
              Wasm linear memory snapshot
            </div>
            <div className="text-slate-400 tabular-nums">
              offset {memorySnapshot.offset} · {memorySnapshot.length} bytes · checksum {memorySnapshot.checksum}
            </div>
            <div className="text-amber-300 break-all">
              {memorySnapshot.hex || '(empty)'}
            </div>
          </div>
        )}

        {entries.length === 0 ? (
          <div className="text-slate-500 font-sans text-xs">
            {statusDetail || 'Click Run or press Ctrl/Cmd + Enter to execute the active chapter.'}
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.id}
              className={`whitespace-pre-wrap break-words ${
                entry.stream === 'stderr' || entry.stream === 'check-fail'
                  ? 'text-rose-300'
                  : entry.stream === 'check-pass'
                    ? 'text-emerald-300'
                    : entry.stream === 'system'
                      ? 'text-slate-400'
                      : 'text-slate-100'
              }`}
            >
              {entry.text}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
