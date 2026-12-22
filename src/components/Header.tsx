interface HeaderProps {
  tocOpen: boolean;
  onToggleToc: () => void;
  onExportProgress: () => void;
  onImportProgress: () => void;
  onSavePdf: () => void;
}

export function Header({
  tocOpen,
  onToggleToc,
  onExportProgress,
  onImportProgress,
  onSavePdf,
}: HeaderProps) {
  return (
    <header className="print-hide sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
      <button
        type="button"
        onClick={onToggleToc}
        className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
      >
        PHASCOLAR
      </button>

      <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
        <button
          type="button"
          onClick={onToggleToc}
          className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-sm ${
            tocOpen
              ? 'border-sky-700 text-slate-900 dark:border-sky-400 dark:text-slate-50'
              : 'border-transparent hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Contents
        </button>
        <button
          type="button"
          onClick={onExportProgress}
          className="hidden sm:inline-block whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-sm"
        >
          Export progress
        </button>
        <button
          type="button"
          onClick={onImportProgress}
          className="hidden sm:inline-block whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-sm"
        >
          Import progress
        </button>
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onSavePdf}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          Save PDF
        </button>
      </div>
    </header>
  );
}
