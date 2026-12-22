# Project PHASCOLAR — Build & Verification Guide

This repository implements the MVP of **Project PHASCOLAR**, an interactive executable book supporting lazy-loaded **Python (Pyodide in a Web Worker)**, **Zig (`wasm32-freestanding` compiled to WebAssembly)**, and a **JavaScript worker bridge** alongside **CodeMirror 6** editing and **localForage / IndexedDB** autosave with **JSON Export / Import**.

## 1. Install Dependencies

```bash
npm install
```

## 2. Compile `zig/grader.zig` to WebAssembly

Option A — standalone `zig build-exe` (from repo root):

```bash
mkdir -p public/wasm
zig build-exe zig/grader.zig \
  -target wasm32-freestanding \
  -O ReleaseSmall \
  -fno-entry \
  --export=alloc \
  --export=reset_heap \
  --export=grade_sum \
  --export=grade_fibonacci \
  --export=grade_byte_checksum \
  --export=run_self_test \
  -femit-bin=public/wasm/phascolar_grader.wasm
```

Option B — using `zig/build.zig`:

```bash
zig build --build-file zig/build.zig -Doptimize=ReleaseSmall
```

When `public/wasm/phascolar_grader.wasm` is present, `src/workers/zigWasmWorker.ts` loads it first and reports `zig-artifact` in the console. When absent, it falls back transparently to the verified 462-byte ABI-compatible binary in `src/workers/graderWasmBytes.ts`.

## 3. (Optional) Bundle Pyodide Assets for 100% Offline Python

Download the Pyodide v0.26.4 release archive and extract its core files (`pyodide.mjs`, `pyodide.asm.wasm`, `pyodide.asm.js`, `python_stdlib.zip`, `pyodide-lock.json`) into `public/pyodide/`.

Measure the actual size on disk rather than relying on estimates:

```bash
du -sh public/pyodide
```

`src/workers/pythonWorker.ts` always tries `./pyodide/` first, then falls back to jsDelivr CDN (`https://cdn.jsdelivr.net/pyodide/v0.26.4/full/`). If neither is reachable, it surfaces a clear diagnostic error instead of simulating output.

## 4. Run Development Mode

```bash
npm run dev
```

Open `http://localhost:3000`.

## 5. Run Unit & WebAssembly ABI Smoke Tests

```bash
npm test
```

Tests verify:
- Per-chapter persistence autosave, reset, and round-trip JSON export/import (`src/storage/progress.ts`)
- Strict JSON import schema rejection for malformed payloads and mismatched keys
- Worker message routing, channel resolution, timeout clamping, and stale-request filtering (`src/workers/messageRouter.ts`)
- Live WebAssembly instantiation and exported ABI verification matching `zig/grader.zig`

## 6. Build the Single-File HTML Output

```bash
npm run build && ls -lh dist/index.html
```

This runs Vite with `vite-plugin-singlefile` to inline the reader shell into `dist/index.html`. Check the printed file size from your own environment rather than assuming a fixed number.

To disable single-file inlining during debugging:

```bash
DISABLE_SINGLEFILE=true npm run build
```

## 7. Smoke-Test Offline Loading

Serve `dist/` over a local HTTP server (recommended over double-clicking `file://`):

```bash
npm run preview -- --port 4173 --strictPort
```

Why `http://localhost` matters:
- Under `file://`, modern browsers frequently block `new Worker(..., { type: 'module' })`, `fetch('./wasm/...')`, and dynamic ES `import('./pyodide/pyodide.mjs')`.
- IndexedDB storage is origin-scoped and may be evicted by the OS or browser cache clears; students should use **Export Progress** to keep a portable JSON backup.
- Native desktop packaging (Approach B: Tauri v2 / Rust) is noted in the Architecture view as a Phase 2 option and requires per-OS builds plus code-signing/notarization to avoid SmartScreen or Gatekeeper prompts.
