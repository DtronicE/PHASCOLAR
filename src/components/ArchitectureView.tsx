import { ExternalLink } from 'lucide-react';

const PDF_PATH =
  '/assets/aistudio/PHASCOLAR_Project_Handover_-_Executable_Interactive_Book_Architecture_b92fd05c.pdf';

const LANGUAGES_TABLE = [
  {
    language: 'Python (3.11+ via Pyodide)',
    role: 'Primary student runtime for interactive chapters and notebooks.',
    execution: 'Lazy-loaded inside src/workers/pythonWorker.ts (Web Worker).',
    notes: 'Requires local ./pyodide/ assets for offline execution; CDN fallback works online.',
  },
  {
    language: 'Zig (wasm32-freestanding)',
    role: 'Compact, dependency-free grader and linear-memory exercises.',
    execution: 'Compiled from zig/grader.zig to .wasm and run in src/workers/zigWasmWorker.ts.',
    notes: 'Ships with a verified 462-byte ABI-compatible fallback until you run zig build.',
  },
  {
    language: 'WebAssembly (binary ABI)',
    role: 'Portable sandboxed execution target for both Pyodide and Zig.',
    execution: 'Instantiated via WebAssembly.instantiate() off the main UI thread.',
    notes: 'Direct linear memory exports (alloc, reset_heap, grade_byte_checksum).',
  },
  {
    language: 'TypeScript & JavaScript',
    role: 'Reader shell, CodeMirror 6 editor, worker message router, and persistence.',
    execution: 'Bundled by Vite; Chapter 4 runs inside src/workers/jsSandboxWorker.ts.',
    notes: 'Strict schema validation protects JSON imports and worker packets.',
  },
  {
    language: 'HTML & CSS (Tailwind v4)',
    role: 'Single-file reader shell layout and typography.',
    execution: 'Inlined by vite-plugin-singlefile into dist/index.html.',
    notes: 'Light/dark themes synced via Tailwind v4 @custom-variant dark.',
  },
  {
    language: 'Rust (Tauri v2 — Phase 2)',
    role: 'Optional native desktop shell described in handover Approach B.',
    execution: 'Not bundled in this web MVP; future packaging option only.',
    notes: 'Requires per-OS builds, signing/notarization to avoid SmartScreen or Gatekeeper prompts.',
  },
];

export function ArchitectureView() {
  return (
    <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950">
      <div className="max-w-5xl mx-auto px-6 py-10 space-y-12">
        <section className="space-y-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Architecture &amp; Runtime Notes · Grounded in the Handover PDF
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            Honest Trade-Offs for Offline Executable Books
          </h1>
          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-3xl">
            The handover PDF specifies two delivery paths and several size/storage figures. This MVP
            implements the lazy-loaded multi-runtime web reader while treating every bundle-size and
            persistence claim as a target to measure in your own build—never a guarantee.
          </p>
          <a
            href={PDF_PATH}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300 underline underline-offset-4"
          >
            Open attached handover PDF specification
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </section>

        <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-8">
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Approach A vs. Approach B (Verified Reality Check)
          </h2>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Criterion</th>
                  <th className="py-3 px-4 font-semibold">Approach A: Single-File HTML</th>
                  <th className="py-3 px-4 font-semibold">Approach B: Tauri v2 (Rust)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    Distribution &amp; Size
                  </td>
                  <td className="py-3 px-4">
                    Handover estimates ~12–18 MB. Actual size depends heavily on which Pyodide
                    packages and assets are bundled—measure your own <code className="font-mono text-xs">dist/</code> output.
                  </td>
                  <td className="py-3 px-4">
                    Handover estimates ~15–25 MB. Actual binary size varies per OS target and
                    whether Pyodide or a sidecar Python binary is embedded.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    Offline Runtime Behavior
                  </td>
                  <td className="py-3 px-4">
                    Browser security policies restrict <code className="font-mono text-xs">fetch()</code>,
                    module workers, and ES imports from <code className="font-mono text-xs">file://</code>.
                    Prefer a local HTTP server for full multi-runtime testing.
                  </td>
                  <td className="py-3 px-4">
                    Serves bundled assets via a custom protocol inside the OS WebView, avoiding
                    local <code className="font-mono text-xs">file://</code> CORS restrictions.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    Storage Persistence
                  </td>
                  <td className="py-3 px-4">
                    IndexedDB (<code className="font-mono text-xs">localForage</code>) is convenient
                    but NOT permanent—browsers can evict it under storage pressure or cache clears.
                    Always pair with JSON Export / Import.
                  </td>
                  <td className="py-3 px-4">
                    Can write directly to user OS directories (e.g. app data folder), reducing
                    browser-eviction risk. Still recommend JSON backup files.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    OS Trust &amp; Signing
                  </td>
                  <td className="py-3 px-4">
                    No native installer signing step required to open in a browser.
                  </td>
                  <td className="py-3 px-4">
                    Unsigned binaries trigger Windows SmartScreen or macOS Gatekeeper warnings.
                    Distribution requires paid code-signing certificates and notarization setup.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    Editor Engine Choice
                  </td>
                  <td className="py-3 px-4">
                    Uses <strong>CodeMirror 6</strong> instead of Monaco for markedly lighter
                    single-file bundles and straightforward keyboard accessibility.
                  </td>
                  <td className="py-3 px-4">
                    Reuses the same CodeMirror 6 reader shell unchanged if adopted in Phase 2.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-8">
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Behavior Under <code className="font-mono text-xl">file://</code> vs. Local HTTP Server
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Double-clicking dist/index.html (file://)
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                The UI shell renders and embedded JavaScript / inlined Wasm fallback can inspect
                inputs, but modern Chromium and Firefox versions frequently restrict{' '}
                <code className="font-mono text-xs">new Worker(..., &#123; type: 'module' &#125;)</code>,
                relative <code className="font-mono text-xs">fetch('./wasm/...')</code> calls, and
                dynamic <code className="font-mono text-xs">import('./pyodide/pyodide.mjs')</code>{' '}
                from <code className="font-mono text-xs">file://</code> origins. IndexedDB storage
                may also behave inconsistently across browsers for local files.
              </p>
            </div>

            <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Serving dist/ over http://localhost (Recommended)
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Running <code className="font-mono text-xs">npm run preview</code> or any static
                server gives the book a stable origin so IndexedDB autosaves cleanly, Web Workers
                instantiate reliably, <code className="font-mono text-xs">./wasm/phascolar_grader.wasm</code>{' '}
                loads via standard HTTP MIME types, and offline{' '}
                <code className="font-mono text-xs">./pyodide/</code> assets execute without
                internet access.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-8">
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Languages &amp; Runtimes in the PHASCOLAR Stack
          </h2>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Language</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Execution Path</th>
                  <th className="py-3 px-4 font-semibold">Key Caveat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                {LANGUAGES_TABLE.map((row) => (
                  <tr key={row.language}>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {row.language}
                    </td>
                    <td className="py-3 px-4">{row.role}</td>
                    <td className="py-3 px-4">{row.execution}</td>
                    <td className="py-3 px-4">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
