import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Download,
  Upload,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import {
  BOOK_PARTS,
  BOOK_CHAPTERS,
  getBookChapterById,
  getCellStorageKey,
  getAllExerciseCells,
  type BookChapter,
  type BookPythonCellBlock,
} from './chapters/bookChapters';
import { progressStore } from './storage/progress';
import { RuntimeController } from './workers/runtimeController';
import { Header } from './components/Header';
import { MarkdownPane } from './components/MarkdownPane';
import {
  InlinePythonCell,
  type CellOutputState,
} from './components/InlinePythonCell';
import type { ChapterProgressRecord, ThemeMode } from './types/phascolar';

const THEME_STORAGE_KEY = 'phascolar-theme';
const CELL_TIMEOUT_MS = 15_000;

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return 'light';
}

function buildDefaultCodes(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const chapter of BOOK_CHAPTERS) {
    for (const block of chapter.blocks) {
      if (block.type === 'code') {
        map[getCellStorageKey(chapter.id, block.id)] = block.starterCode;
      }
    }
  }
  return map;
}

const EMPTY_OUTPUT: CellOutputState = { lines: [], status: 'idle' };

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [tocOpen, setTocOpen] = useState(true);
  const [tocQuery, setTocQuery] = useState('');
  const [activeChapterId, setActiveChapterId] = useState<string>(BOOK_CHAPTERS[0].id);
  const [cellCodes, setCellCodes] = useState<Record<string, string>>(buildDefaultCodes);
  const [cellCompleted, setCellCompleted] = useState<Record<string, boolean>>({});
  const [cellOutputs, setCellOutputs] = useState<Record<string, CellOutputState>>({});
  const [runningCellKey, setRunningCellKey] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'loading' | 'saved' | 'saving' | 'error'>('loading');
  const [notice, setNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  const controllerRef = useRef<RuntimeController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimersRef = useRef<Record<string, number>>({});
  const pageContainerRef = useRef<HTMLDivElement | null>(null);

  const activeChapter = useMemo<BookChapter>(
    () => getBookChapterById(activeChapterId) ?? BOOK_CHAPTERS[0],
    [activeChapterId],
  );

  const activeIndex = useMemo(
    () => BOOK_CHAPTERS.findIndex((c) => c.id === activeChapter.id),
    [activeChapter.id],
  );

  const totalExercises = useMemo(() => getAllExerciseCells().length, []);
  const completedExercises = useMemo(
    () =>
      getAllExerciseCells().filter(
        ({ chapterId, cellId }) => cellCompleted[getCellStorageKey(chapterId, cellId)],
      ).length,
    [cellCompleted],
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors.
    }
  }, [theme]);

  useEffect(() => {
    controllerRef.current = new RuntimeController();
    return () => {
      Object.values(saveTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
      controllerRef.current?.disposeAll();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [stored, savedActiveChapter] = await Promise.all([
          progressStore.loadAllChapters(),
          progressStore.getActiveChapterId(),
        ]);
        if (cancelled) return;

        setCellCodes((prev) => {
          const next = { ...prev };
          for (const [key, record] of Object.entries(stored)) {
            if (key in next) {
              next[key] = record.code;
            }
          }
          return next;
        });

        setCellCompleted(() => {
          const next: Record<string, boolean> = {};
          for (const [key, record] of Object.entries(stored)) {
            if (record.completed) {
              next[key] = true;
            }
          }
          return next;
        });

        if (savedActiveChapter && getBookChapterById(savedActiveChapter)) {
          setActiveChapterId(savedActiveChapter);
        }
        setSaveState('saved');
      } catch {
        if (!cancelled) {
          setSaveState('error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const persistCell = useCallback(
    (cellKey: string, code: string, completed: boolean) => {
      setSaveState('saving');
      const existingTimer = saveTimersRef.current[cellKey];
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
      }

      saveTimersRef.current[cellKey] = window.setTimeout(() => {
        const record: ChapterProgressRecord = {
          chapterId: cellKey,
          code,
          notes: '',
          completed,
          lastSavedAt: new Date().toISOString(),
          lastRunAt: completed ? new Date().toISOString() : null,
          lastRunPassed: completed ? true : null,
        };
        void progressStore
          .saveChapter(record)
          .then(() => {
            setSaveState('saved');
          })
          .catch(() => {
            setSaveState('error');
          });
      }, 260);
    },
    [],
  );

  const handleSelectChapter = useCallback((chapterId: string) => {
    setActiveChapterId(chapterId);
    void progressStore.setActiveChapterId(chapterId).catch(() => {});
    if (window.innerWidth < 1024) {
      setTocOpen(false);
    }
    pageContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCellCodeChange = useCallback(
    (cellKey: string, nextCode: string) => {
      setCellCodes((prev) => ({ ...prev, [cellKey]: nextCode }));
      const isDone = Boolean(cellCompleted[cellKey]);
      persistCell(cellKey, nextCode, isDone);
    },
    [cellCompleted, persistCell],
  );

  const handleRunCell = useCallback(
    (chapterId: string, cell: BookPythonCellBlock) => {
      const controller = controllerRef.current;
      if (!controller) return;

      const cellKey = getCellStorageKey(chapterId, cell.id);
      const code = cellCodes[cellKey] ?? cell.starterCode;

      setRunningCellKey(cellKey);
      setNotice(null);
      setCellOutputs((prev) => ({
        ...prev,
        [cellKey]: {
          lines: [],
          status: 'preparing',
          message: 'Preparing Python…',
        },
      }));

      controller.run(
        {
          chapterId: cellKey,
          runtime: 'python',
          mode: 'run',
          code,
          timeoutMs: CELL_TIMEOUT_MS,
        },
        {
          onStatus: (status, detail) => {
            setCellOutputs((prev) => {
              const current = prev[cellKey] ?? EMPTY_OUTPUT;
              if (status === 'loading') {
                return {
                  ...prev,
                  [cellKey]: {
                    ...current,
                    status: 'preparing',
                    message: 'Preparing Python…',
                  },
                };
              }
              if (status === 'running') {
                return {
                  ...prev,
                  [cellKey]: {
                    ...current,
                    status: 'running',
                    message: 'Running…',
                  },
                };
              }
              if (status === 'error' || status === 'cancelled') {
                return {
                  ...prev,
                  [cellKey]: {
                    ...current,
                    status: 'error',
                    message: detail,
                  },
                };
              }
              return prev;
            });
          },
          onStdout: (text) => {
            setCellOutputs((prev) => {
              const current = prev[cellKey] ?? EMPTY_OUTPUT;
              return {
                ...prev,
                [cellKey]: {
                  ...current,
                  status: 'running',
                  lines: [...current.lines, { kind: 'text', text }],
                },
              };
            });
          },
          onStderr: (text) => {
            setCellOutputs((prev) => {
              const current = prev[cellKey] ?? EMPTY_OUTPUT;
              return {
                ...prev,
                [cellKey]: {
                  ...current,
                  status: 'error',
                  lines: [...current.lines, { kind: 'error', text }],
                },
              };
            });
          },
          onResult: (msg) => {
            setRunningCellKey((current) => (current === cellKey ? null : current));
            setCellOutputs((prev) => {
              const current = prev[cellKey] ?? EMPTY_OUTPUT;
              return {
                ...prev,
                [cellKey]: {
                  lines: current.lines,
                  status: msg.ok ? 'done' : 'error',
                  message:
                    current.lines.length === 0
                      ? 'Finished with no printed output.'
                      : undefined,
                },
              };
            });

            if (msg.ok) {
              setCellCompleted((prev) => ({ ...prev, [cellKey]: true }));
              persistCell(cellKey, code, true);
            }
          },
          onError: (message) => {
            setRunningCellKey((current) => (current === cellKey ? null : current));
            setCellOutputs((prev) => {
              const current = prev[cellKey] ?? EMPTY_OUTPUT;
              return {
                ...prev,
                [cellKey]: {
                  lines: current.lines,
                  status: 'error',
                  message: current.lines.length === 0 ? message : undefined,
                },
              };
            });
          },
        },
      );
    },
    [cellCodes, persistCell],
  );

  const handleStopCell = useCallback((cellKey: string) => {
    controllerRef.current?.cancel();
    setRunningCellKey((current) => (current === cellKey ? null : current));
    setCellOutputs((prev) => {
      const current = prev[cellKey] ?? EMPTY_OUTPUT;
      return {
        ...prev,
        [cellKey]: {
          ...current,
          status: 'idle',
          message: 'Stopped.',
        },
      };
    });
  }, []);

  const handleResetCell = useCallback(
    (chapterId: string, cell: BookPythonCellBlock) => {
      const cellKey = getCellStorageKey(chapterId, cell.id);
      if (runningCellKey === cellKey) {
        controllerRef.current?.cancel();
        setRunningCellKey(null);
      }
      setCellCodes((prev) => ({ ...prev, [cellKey]: cell.starterCode }));
      setCellOutputs((prev) => ({ ...prev, [cellKey]: EMPTY_OUTPUT }));
      persistCell(cellKey, cell.starterCode, false);
      setCellCompleted((prev) => {
        const next = { ...prev };
        delete next[cellKey];
        return next;
      });
    },
    [persistCell, runningCellKey],
  );

  const handleLoadAnswer = useCallback(
    (chapterId: string, cell: BookPythonCellBlock) => {
      if (!cell.solutionCode) return;
      const cellKey = getCellStorageKey(chapterId, cell.id);
      setCellCodes((prev) => ({ ...prev, [cellKey]: cell.solutionCode! }));
      persistCell(cellKey, cell.solutionCode, Boolean(cellCompleted[cellKey]));
    },
    [cellCompleted, persistCell],
  );

  const handleExportProgress = useCallback(async () => {
    try {
      // Flush all current cells so the downloaded backup matches what is visible on screen.
      for (const chapter of BOOK_CHAPTERS) {
        for (const block of chapter.blocks) {
          if (block.type !== 'code') continue;
          const cellKey = getCellStorageKey(chapter.id, block.id);
          await progressStore.saveChapter({
            chapterId: cellKey,
            code: cellCodes[cellKey] ?? block.starterCode,
            notes: '',
            completed: Boolean(cellCompleted[cellKey]),
            lastSavedAt: new Date().toISOString(),
            lastRunAt: cellCompleted[cellKey] ? new Date().toISOString() : null,
            lastRunPassed: cellCompleted[cellKey] ? true : null,
          });
        }
      }

      const json = await progressStore.exportJson(activeChapter.id);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `phascolar-progress-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setNotice({ kind: 'info', text: 'Saved a backup copy of your progress.' });
    } catch {
      setNotice({ kind: 'error', text: 'Could not export your progress right now.' });
    }
  }, [activeChapter.id, cellCodes, cellCompleted]);

  const handleImportFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      try {
        const raw = await file.text();
        const result = await progressStore.importJson(raw, 'merge');
        if (!result.ok) {
          setNotice({
            kind: 'error',
            text: 'That file does not look like a valid PHASCOLAR progress backup.',
          });
          return;
        }

        const knownKeys = new Set(Object.keys(buildDefaultCodes()));
        setCellCodes((prev) => {
          const next = { ...prev };
          for (const [key, record] of Object.entries(result.data.chapters)) {
            if (knownKeys.has(key)) {
              next[key] = record.code;
            }
          }
          return next;
        });

        setCellCompleted((prev) => {
          const next = { ...prev };
          for (const [key, record] of Object.entries(result.data.chapters)) {
            if (knownKeys.has(key)) {
              next[key] = record.completed;
            }
          }
          return next;
        });

        if (getBookChapterById(result.data.activeChapterId)) {
          setActiveChapterId(result.data.activeChapterId);
        }

        setSaveState('saved');
        setNotice({ kind: 'info', text: 'Progress restored from backup file.' });
      } catch {
        setNotice({ kind: 'error', text: 'Could not read that backup file.' });
      }
    },
    [],
  );

  const handleSavePdf = useCallback(() => {
    window.print();
  }, []);

  const totalBookPages = BOOK_CHAPTERS[BOOK_CHAPTERS.length - 1].endPage;

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        tocOpen={tocOpen}
        onToggleToc={() => setTocOpen((v) => !v)}
        onExportProgress={() => void handleExportProgress()}
        onImportProgress={() => fileInputRef.current?.click()}
        onSavePdf={handleSavePdf}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => void handleImportFile(e)}
      />

      {notice && (
        <div
          className={`print-hide flex items-center justify-between gap-4 px-6 py-2.5 text-xs border-b ${
            notice.kind === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="print-book-shell flex flex-1 min-h-0">
        {/* Collapsible Table of Contents sidebar */}
        {tocOpen && (
          <aside className="print-hide w-80 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between overflow-y-auto">
            <div className="p-6 space-y-5">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Complete Python Path
                </div>
                <div className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  Table of contents
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {BOOK_CHAPTERS.length} chapters · {completedExercises}/{totalExercises} exercises · {totalBookPages} pages
                </div>
              </div>

              <div>
                <label htmlFor="toc-search" className="sr-only">
                  Search chapters and topics
                </label>
                <input
                  id="toc-search"
                  type="search"
                  value={tocQuery}
                  onChange={(e) => setTocQuery(e.target.value)}
                  placeholder="Find a chapter or topic…"
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                />
              </div>

              <nav aria-label="Chapters" className="space-y-5">
                {(() => {
                  const normalized = tocQuery.trim().toLowerCase();
                  const renderedParts = BOOK_PARTS.map((part) => {
                    const chapters = BOOK_CHAPTERS.filter((chapter) => {
                      if (chapter.partId !== part.id) return false;
                      if (!normalized) return true;
                      return (
                        chapter.title.toLowerCase().includes(normalized) ||
                        chapter.subtitle.toLowerCase().includes(normalized) ||
                        chapter.topics.some((t) => t.toLowerCase().includes(normalized))
                      );
                    });
                    if (chapters.length === 0) return null;

                    return (
                      <div key={part.id} className="space-y-1.5">
                        <div className="px-2 pb-1 text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                          {part.roman} · {part.title}
                        </div>
                        <div className="space-y-0.5 pt-0.5">
                          {chapters.map((chapter) => {
                            const isActive = chapter.id === activeChapter.id;
                            const exerciseIds = chapter.blocks
                              .filter(
                                (b): b is BookPythonCellBlock =>
                                  b.type === 'code' && Boolean(b.isExercise),
                              )
                              .map((b) => getCellStorageKey(chapter.id, b.id));
                            const chapterDone =
                              exerciseIds.length > 0 &&
                              exerciseIds.every((k) => cellCompleted[k]);

                            return (
                              <button
                                key={chapter.id}
                                type="button"
                                onClick={() => handleSelectChapter(chapter.id)}
                                className={`w-full text-left px-2.5 py-2 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                                  isActive
                                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-50'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                }`}
                              >
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="text-sm font-medium truncate">
                                    {chapter.number}. {chapter.title}
                                  </span>
                                  <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums shrink-0 flex items-center gap-1">
                                    {chapterDone && (
                                      <Check
                                        className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                                        aria-label="Completed"
                                      />
                                    )}
                                    p. {chapter.startPage}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                  {chapter.topics.slice(0, 3).join(' · ')}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }).filter(Boolean);

                  if (renderedParts.length === 0) {
                    return (
                      <p className="px-2 py-4 text-xs text-slate-500 dark:text-slate-400">
                        No chapters match &ldquo;{tocQuery}&rdquo;.
                      </p>
                    );
                  }

                  return renderedParts;
                })()}
              </nav>

              {/* Progress backup note inside TOC */}
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Saving progress
                  </span>
                  <span
                    className={
                      saveState === 'error'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }
                  >
                    {saveState === 'loading'
                      ? 'Loading…'
                      : saveState === 'saving'
                        ? 'Saving…'
                        : saveState === 'error'
                          ? 'Unavailable'
                          : 'Saved in browser'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Your edits save automatically in this browser, though clearing browser data can
                  remove them. Keep a backup anytime with Export progress.
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => void handleExportProgress()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Export
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Import
                  </button>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Appearance</span>
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    Dark
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    Light
                  </>
                )}
              </button>
            </div>
          </aside>
        )}

        {/* Centered PDF-like reading surface */}
        <main
          ref={pageContainerRef}
          className="print-book-shell flex-1 overflow-y-auto px-4 sm:px-8 py-8 sm:py-10"
        >
          <article className="print-page-sheet max-w-[780px] mx-auto bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm rounded-sm px-6 sm:px-14 py-10 sm:py-14">
            {/* Running book header inside page */}
            <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 pb-5 mb-8 border-b border-slate-200 dark:border-slate-800">
              <span>PHASCOLAR</span>
              <span className="tabular-nums">
                Chapter {activeChapter.number} · Pages {activeChapter.startPage}–{activeChapter.endPage}
              </span>
            </div>

            <header className="mb-8 space-y-2.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Chapter {activeChapter.number} · {activeChapter.readingMinutes} min read
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
                {activeChapter.title}
              </h1>
              <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
                {activeChapter.subtitle}
              </p>
            </header>

            <div className="space-y-4">
              {activeChapter.blocks.map((block) => {
                if (block.type === 'prose') {
                  return (
                    <section key={block.id}>
                      {block.heading && (
                        <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-8 mb-3">
                          {block.heading}
                        </h2>
                      )}
                      <MarkdownPane markdown={block.markdown} />
                    </section>
                  );
                }

                const cellKey = getCellStorageKey(activeChapter.id, block.id);
                const code = cellCodes[cellKey] ?? block.starterCode;
                const output = cellOutputs[cellKey] ?? EMPTY_OUTPUT;

                return (
                  <InlinePythonCell
                    key={cellKey}
                    cell={block}
                    code={code}
                    output={output}
                    theme={theme}
                    isActiveRun={runningCellKey === cellKey}
                    onChange={(nextCode) => handleCellCodeChange(cellKey, nextCode)}
                    onRun={() => handleRunCell(activeChapter.id, block)}
                    onStop={() => handleStopCell(cellKey)}
                    onReset={() => handleResetCell(activeChapter.id, block)}
                    onLoadAnswer={
                      block.solutionCode
                        ? () => handleLoadAnswer(activeChapter.id, block)
                        : undefined
                    }
                  />
                );
              })}
            </div>

            {/* Quiet page footer & chapter navigation */}
            <footer className="mt-14 pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() => {
                  if (activeIndex > 0) {
                    handleSelectChapter(BOOK_CHAPTERS[activeIndex - 1].id);
                  }
                }}
                className="print-hide inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                {activeIndex > 0
                  ? `Ch. ${BOOK_CHAPTERS[activeIndex - 1].number}: ${BOOK_CHAPTERS[activeIndex - 1].title}`
                  : 'Previous'}
              </button>

              <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums mx-auto sm:mx-0">
                Page {activeChapter.startPage} of {totalBookPages}
              </span>

              <button
                type="button"
                disabled={activeIndex >= BOOK_CHAPTERS.length - 1}
                onClick={() => {
                  if (activeIndex < BOOK_CHAPTERS.length - 1) {
                    handleSelectChapter(BOOK_CHAPTERS[activeIndex + 1].id);
                  }
                }}
                className="print-hide inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {activeIndex < BOOK_CHAPTERS.length - 1
                  ? `Ch. ${BOOK_CHAPTERS[activeIndex + 1].number}: ${BOOK_CHAPTERS[activeIndex + 1].title}`
                  : 'Next'}
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </footer>
          </article>
        </main>
      </div>
    </div>
  );
}
