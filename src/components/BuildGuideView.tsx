import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface CommandBlock {
  title: string;
  description: string;
  command: string;
}

const COMMANDS: CommandBlock[] = [
  {
    title: '1. Install dependencies',
    description: 'Installs React, Vite, vite-plugin-singlefile, CodeMirror 6, localForage, and Markdown packages.',
    command: 'npm install',
  },
  {
    title: '2. Compile zig/grader.zig to WebAssembly (Option A: zig build-exe)',
    description: 'Produces public/wasm/phascolar_grader.wasm targeting wasm32-freestanding with no entry point.',
    command: `mkdir -p public/wasm
zig build-exe zig/grader.zig \\
  -target wasm32-freestanding \\
  -O ReleaseSmall \\
  -fno-entry \\
  --export=alloc \\
  --export=reset_heap \\
  --export=grade_sum \\
  --export=grade_fibonacci \\
  --export=grade_byte_checksum \\
  --export=run_self_test \\
  -femit-bin=public/wasm/phascolar_grader.wasm`,
  },
  {
    title: '2b. Compile zig/grader.zig to WebAssembly (Option B: zig build)',
    description: 'Uses zig/build.zig to install the ReleaseSmall binary straight into public/wasm/.',
    command: 'zig build --build-file zig/build.zig -Doptimize=ReleaseSmall',
  },
  {
    title: '3. (Optional) Bundle Pyodide core assets for 100% offline Python',
    description: 'Place pyodide.mjs, pyodide.asm.wasm, pyodide.asm.js, python_stdlib.zip, and pyodide-lock.json in public/pyodide/.',
    command: `mkdir -p public/pyodide
# Download the Pyodide v0.26.4 release archive from:
# https://github.com/pyodide/pyodide/releases/tag/0.26.4
# Then extract core runtime files into public/pyodide/ and measure actual folder size:
du -sh public/pyodide`,
  },
  {
    title: '4. Run local development server',
    description: 'Starts Vite on port 3000 with module workers and hot reload enabled.',
    command: 'npm run dev',
  },
  {
    title: '5. Run unit and WebAssembly ABI smoke tests',
    description: 'Verifies localForage persistence logic, JSON import/export schema validation, message routing, and Wasm binary exports.',
    command: 'npm test',
  },
  {
    title: '6. Build standalone single-file HTML reader',
    description: 'Runs vite-plugin-singlefile to emit dist/index.html and prints the measured output size (no guessed numbers).',
    command: 'npm run build && ls -lh dist/index.html',
  },
  {
    title: '7. Smoke-test offline loading over local HTTP server',
    description: 'Serves dist/ locally. Disconnect network or block CDN requests in DevTools to verify offline behavior.',
    command: 'npm run preview -- --port 4173 --strictPort',
  },
];

export function BuildGuideView() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (title: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(title);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === title ? null : current));
      }, 1800);
    } catch {
      // Clipboard may be unavailable inside restricted iframes.
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        <div className="space-y-3">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Reproducible Verification Steps · Also saved in BUILD_GUIDE.md
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            Build, Compile, and Offline Smoke-Test Guide
          </h1>
          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Run these commands from the repository root to verify Zig compilation, unit tests,
            single-file reader output, and offline execution behavior.
          </p>
        </div>

        <div className="space-y-5">
          {COMMANDS.map((item) => {
            const isCopied = copiedKey === item.title;
            return (
              <section
                key={item.title}
                className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.title, item.command)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-md bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto">
                  <code>{item.command}</code>
                </pre>
              </section>
            );
          })}
        </div>

        <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Folder Layout Reference
          </h2>
          <pre className="p-3.5 rounded-md bg-slate-950 text-slate-200 font-mono text-xs leading-relaxed overflow-x-auto">
            <code>{`zig/
  build.zig                Zig 0.13+ build script targeting wasm32-freestanding
  grader.zig               Minimal linear-memory module & self-tests
src/
  chapters/index.ts        Sample chapters (Python, Zig/Wasm, JS worker bridge)
  storage/progress.ts      localForage (IndexedDB) + JSON export/import validation
  workers/
    pythonWorker.ts        Lazy Pyodide Web Worker with streaming stdout/stderr
    zigWasmWorker.ts       Zig artifact loader + verified embedded ABI fallback
    jsSandboxWorker.ts     Sandboxed JS worker for Chapter 4
    graderWasmBytes.ts     462-byte ABI-compatible WebAssembly fallback binary
    messageRouter.ts       Protocol validation and stale-request filtering
    runtimeController.ts   Timeout enforcement and worker termination/restart
  components/              Header, CodeEditor (CodeMirror 6), MarkdownPane, ConsolePane
tests/
  phascolar.test.ts        Node test suite for persistence, routing, and Wasm ABI`}</code>
          </pre>
        </section>
      </div>
    </main>
  );
}
