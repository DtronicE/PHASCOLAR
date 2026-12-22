import { useEffect, useRef, useState } from 'react';
import { Play, Square, RotateCcw } from 'lucide-react';
import { EditorState, Compartment } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';
import type { BookPythonCellBlock } from '../chapters/bookChapters';
import type { ThemeMode } from '../types/phascolar';

export interface CellOutputState {
  lines: { kind: 'text' | 'error'; text: string }[];
  status: 'idle' | 'preparing' | 'running' | 'done' | 'error';
  message?: string;
}

interface InlinePythonCellProps {
  cell: BookPythonCellBlock;
  code: string;
  output: CellOutputState;
  theme: ThemeMode;
  isActiveRun: boolean;
  onChange: (nextCode: string) => void;
  onRun: () => void;
  onStop: () => void;
  onReset: () => void;
  onLoadAnswer?: () => void;
}

const lightEditorTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#F8FAFC',
      color: '#0F172A',
    },
    '.cm-content': {
      caretColor: '#0369A1',
      padding: '12px 0',
    },
    '.cm-gutters': {
      backgroundColor: '#F1F5F9',
      color: '#64748B',
      borderRight: '1px solid #E2E8F0',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(226, 232, 240, 0.45)',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#E2E8F0',
      color: '#0F172A',
    },
    '&.cm-focused .cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(14, 165, 233, 0.2)',
    },
  },
  { dark: false },
);

export function InlinePythonCell({
  cell,
  code,
  output,
  theme,
  isActiveRun,
  onChange,
  onRun,
  onStop,
  onReset,
  onLoadAnswer,
}: InlinePythonCellProps) {
  const [showHint, setShowHint] = useState(false);
  const editorContainerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const themeCompartmentRef = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);

  onChangeRef.current = onChange;
  onRunRef.current = onRun;

  useEffect(() => {
    if (!editorContainerRef.current) return;

    const state = EditorState.create({
      doc: code,
      extensions: [
        basicSetup,
        keymap.of([
          indentWithTab,
          {
            key: 'Mod-Enter',
            run: () => {
              onRunRef.current();
              return true;
            },
          },
        ]),
        python(),
        themeCompartmentRef.current.of(theme === 'dark' ? oneDark : lightEditorTheme),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': cell.label }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: editorContainerRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Mount editor once per cell instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cell.id]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (code !== current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: code },
      });
    }
  }, [code]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartmentRef.current.reconfigure(
        theme === 'dark' ? oneDark : lightEditorTheme,
      ),
    });
  }, [theme]);

  const hasOutput = output.lines.length > 0 || Boolean(output.message);
  const statusText =
    isActiveRun && output.status === 'preparing'
      ? 'Preparing Python…'
      : isActiveRun && output.status === 'running'
        ? 'Running…'
        : null;

  return (
    <figure className="print-keep-together my-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
        <div className="min-w-0">
          <figcaption className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            {cell.label}
          </figcaption>
          {cell.prompt && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
              {cell.prompt}
            </p>
          )}
        </div>

        <div className="print-hide flex items-center gap-2 shrink-0">
          {statusText && (
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap mr-1">
              {statusText}
            </span>
          )}

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>

          {isActiveRun ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <Square className="w-3 h-3" aria-hidden="true" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={onRun}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              Run
            </button>
          )}
        </div>
      </div>

      <div ref={editorContainerRef} className="phascolar-cell-editor w-full" />

      {/* Inline Output panel */}
      {(hasOutput || isActiveRun) && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
            Output
          </div>
          {output.lines.length > 0 ? (
            <pre className="font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words m-0">
              {output.lines.map((line, index) => (
                <div
                  key={`${cell.id}-line-${index}`}
                  className={
                    line.kind === 'error'
                      ? 'text-rose-700 dark:text-rose-300'
                      : 'text-slate-800 dark:text-slate-100'
                  }
                >
                  {line.text}
                </div>
              ))}
            </pre>
          ) : output.message ? (
            <p
              className={`text-xs leading-relaxed ${
                output.status === 'error'
                  ? 'text-rose-700 dark:text-rose-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {output.message}
            </p>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {statusText ?? 'Waiting for output…'}
            </p>
          )}
        </div>
      )}

      {/* Optional exercise hint / answer links */}
      {cell.isExercise && (cell.hint || cell.solutionCode) && (
        <div className="print-hide px-4 py-2 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-4">
            {cell.hint && (
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-2 cursor-pointer"
              >
                {showHint ? 'Hide hint' : 'Show hint'}
              </button>
            )}
            {cell.solutionCode && onLoadAnswer && (
              <button
                type="button"
                onClick={onLoadAnswer}
                className="font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Show answer
              </button>
            )}
          </div>
          {showHint && cell.hint && (
            <p className="w-full pt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
              {cell.hint}
            </p>
          )}
        </div>
      )}
    </figure>
  );
}
