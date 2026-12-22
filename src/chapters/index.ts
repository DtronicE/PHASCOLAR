import type { ChapterDefinition } from '../types/phascolar';

export const CHAPTERS: ChapterDefinition[] = [
  {
    id: 'ch01-python-intro',
    number: '01',
    title: 'First Execution Inside the Book',
    shortTitle: 'Python First Steps',
    subtitle: 'Variables, pure functions, and asynchronous Pyodide execution',
    runtime: 'python',
    runtimeLabel: 'Python 3.11 (Pyodide Worker)',
    fileName: 'chapter_01.py',
    estimatedMinutes: 8,
    markdown: `
Static books separate reading from practice. You read an explanation, switch windows, configure a local interpreter, and run a script somewhere else. **Project PHASCOLAR** collapses those two steps into one workspace: every Python example executes inside a dedicated Web Worker running **Pyodide** (CPython compiled to WebAssembly).

### Why a Web Worker matters

If student code contains an infinite loop such as \`while True: pass\`, running it on the browser's main thread freezes scrolling, typing, and buttons. Dispatching execution to \`src/workers/pythonWorker.ts\` lets the interface stay responsive and lets **Cancel** terminate the runaway worker cleanly.

### Exercise

Implement \`format_reading_plan(minutes, chapters)\` so that it returns:

- \`total_minutes\`: \`minutes * chapters\`
- \`summary\`: a readable sentence in the form \`"{chapters} chapters, {total_minutes} min total"\`

When you click **Run**, stdout streams straight into the console below. When you click **Check Solution**, the worker executes automated assertions against your function inside the same isolated namespace.
`.trim(),
    starterCode: `def format_reading_plan(minutes: int, chapters: int) -> dict:
    # Replace the placeholder values below
    total_minutes = 0
    return {
        "total_minutes": total_minutes,
        "summary": "",
    }


plan = format_reading_plan(15, 4)
print("Plan:", plan)
`,
    solutionCode: `def format_reading_plan(minutes: int, chapters: int) -> dict:
    total_minutes = minutes * chapters
    return {
        "total_minutes": total_minutes,
        "summary": f"{chapters} chapters, {total_minutes} min total",
    }


plan = format_reading_plan(15, 4)
print("Plan:", plan)
`,
    hint: 'Compute total_minutes = minutes * chapters, then build the summary string using an f-string: f"{chapters} chapters, {total_minutes} min total".',
    solutionCheckCode: `
__fn = __phascolar_ns.get("format_reading_plan")
if not callable(__fn):
    __p_results.append({"passed": False, "label": "Function exists", "detail": "format_reading_plan was not defined."})
else:
    __r1 = __fn(15, 4)
    __p_results.append({
        "passed": isinstance(__r1, dict) and __r1.get("total_minutes") == 60,
        "label": "Computes total minutes (15 x 4)",
        "detail": f"Got {__r1!r}, expected total_minutes=60."
    })
    __p_results.append({
        "passed": isinstance(__r1, dict) and __r1.get("summary") == "4 chapters, 60 min total",
        "label": "Formats summary text",
        "detail": f"Got summary={__r1.get('summary') if isinstance(__r1, dict) else None!r}."
    })
    __r2 = __fn(10, 2)
    __p_results.append({
        "passed": isinstance(__r2, dict) and __r2.get("total_minutes") == 20 and __r2.get("summary") == "2 chapters, 20 min total",
        "label": "Handles additional input (10 x 2)",
        "detail": f"Got {__r2!r}."
    })
`,
    rubric: [
      'Defines format_reading_plan(minutes, chapters)',
      'Returns total_minutes equal to minutes * chapters',
      'Returns exact summary string format',
    ],
  },
  {
    id: 'ch02-python-checksum',
    number: '02',
    title: 'Rolling Checksums Across Runtimes',
    shortTitle: 'Python Checksums',
    subtitle: 'Matching byte-level arithmetic between Python and Zig/Wasm',
    runtime: 'python',
    runtimeLabel: 'Python 3.11 (Pyodide Worker)',
    fileName: 'checksum.py',
    estimatedMinutes: 10,
    markdown: `
In Chapter 3 you will call a **Zig** module compiled to \`wasm32-freestanding\`. Before crossing into linear memory, let us express the exact same deterministic rolling checksum in Python so you can compare the two runtimes directly.

### The PHASCOLAR checksum contract

Given a UTF-8 string \`text\`:

1. Start with \`h = 7\`.
2. Encode \`text\` to raw bytes via \`text.encode("utf-8")\`.
3. For each byte \`b\`, update:

\`\`\`python
h = (h * 31 + b) & 0xFFFFFFFF
\`\`\`

Masking with \`0xFFFFFFFF\` forces **32-bit unsigned wrapping arithmetic**, matching Zig's \`*%\` and \`+%\` operators inside WebAssembly.

### Exercise

Complete \`rolling_checksum(text)\` so that \`rolling_checksum("PHASCOLAR")\` equals \`983950208\`—the exact number emitted by \`zig/grader.zig\`.
`.trim(),
    starterCode: `def rolling_checksum(text: str) -> int:
    # Start at seed 7 and wrap to 32 bits after each byte
    h = 7
    for byte in text.encode("utf-8"):
        pass  # Update h using h = (h * 31 + byte) & 0xFFFFFFFF
    return h


sample = "PHASCOLAR"
result = rolling_checksum(sample)
print(f'rolling_checksum("{sample}") = {result}')
`,
    solutionCode: `def rolling_checksum(text: str) -> int:
    h = 7
    for byte in text.encode("utf-8"):
        h = (h * 31 + byte) & 0xFFFFFFFF
    return h


sample = "PHASCOLAR"
result = rolling_checksum(sample)
print(f'rolling_checksum("{sample}") = {result}')
`,
    hint: 'Replace pass with: h = (h * 31 + byte) & 0xFFFFFFFF so Python matches 32-bit unsigned Wasm wrapping.',
    solutionCheckCode: `
__fn = __phascolar_ns.get("rolling_checksum")
if not callable(__fn):
    __p_results.append({"passed": False, "label": "Function exists", "detail": "rolling_checksum was not defined."})
else:
    __p_results.append({
        "passed": __fn("PHASCOLAR") == 983950208,
        "label": "Matches Zig/Wasm hash for PHASCOLAR",
        "detail": f"Got {__fn('PHASCOLAR')}, expected 983950208."
    })
    __p_results.append({
        "passed": __fn("") == 7,
        "label": "Empty string returns seed (7)",
        "detail": f"Got {__fn('')}, expected 7."
    })
    __p_results.append({
        "passed": __fn("ZIG") == (((((7 * 31 + ord('Z')) & 0xFFFFFFFF) * 31 + ord('I')) & 0xFFFFFFFF) * 31 + ord('G')) & 0xFFFFFFFF,
        "label": "Matches multi-byte test vector (ZIG)",
        "detail": f"Got {__fn('ZIG')}."
    })
`,
    rubric: [
      'Encodes input string as UTF-8 bytes',
      'Applies 32-bit wrapping mask (& 0xFFFFFFFF)',
      'Produces 983950208 for "PHASCOLAR"',
    ],
  },
  {
    id: 'ch03-zig-wasm',
    number: '03',
    title: 'Zig to WebAssembly Linear Memory',
    shortTitle: 'Zig & Wasm Grader',
    subtitle: 'Running a compiled wasm32-freestanding module inside a Web Worker',
    runtime: 'zig-wasm',
    runtimeLabel: 'Zig / WebAssembly Worker',
    fileName: 'grader_harness.zig',
    estimatedMinutes: 12,
    markdown: `
Pyodide brings the full Python ecosystem, which is ideal for general lessons—but loading CPython in WebAssembly takes significant disk/download size and startup time. **Zig** compiled to \`wasm32-freestanding\` solves the opposite problem: tiny, near-instant native-speed checks with zero standard-library bloat.

### How this chapter executes

Because there is no lightweight official Zig compiler running inside the browser, the editor below configures a **live grader harness** executed against the real WebAssembly binary inside \`src/workers/zigWasmWorker.ts\`:

- **First choice:** \`./wasm/phascolar_grader.wasm\` (compiled directly from \`zig/grader.zig\` using \`zig build\`)
- **Built-in fallback:** A verified 462-byte ABI-compatible binary embedded in \`src/workers/graderWasmBytes.ts\` so the exercise runs immediately offline before installing Zig. The console always reports which binary ran.

### Exported ABI (\`zig/grader.zig\`)

- \`alloc(len: u32) -> u32\`: bump-allocates UTF-8 input inside linear memory
- \`reset_heap() -> void\`: resets heap pointer between grading runs
- \`grade_sum(a: i32, b: i32) -> i32\`: wrapping signed addition
- \`grade_fibonacci(n: u32) -> u32\`: iterative Fibonacci
- \`grade_byte_checksum(ptr: u32, len: u32) -> u32\`: rolling byte checksum
- \`run_self_test() -> u32\`: returns \`1\` when built-in assertions pass

### Exercise

Edit the test harness constants below so that **expected_sum** and **expected_fib** accurately predict the WebAssembly module's return values for \`grade_sum(sum_a, sum_b)\` and \`grade_fibonacci(fib_n)\`, then click **Check Solution**. Try changing \`sample_text\` to inspect live hex bytes allocated in Wasm linear memory.
`.trim(),
    starterCode: `// Test harness executed against the compiled zig/grader.zig Wasm exports.
// Update expected_sum and expected_fib to match the real Wasm return values.

const sum_a = 19;
const sum_b = 23;
const expected_sum = 0;

const fib_n = 10;
const expected_fib = 0;

const sample_text = "PHASCOLAR";
`,
    solutionCode: `// Verified predictions matching zig/grader.zig exports.

const sum_a = 19;
const sum_b = 23;
const expected_sum = 42;

const fib_n = 10;
const expected_fib = 55;

const sample_text = "PHASCOLAR";
`,
    hint: 'Set expected_sum = 42 (19 + 23) and expected_fib = 55 (the 10th Fibonacci number: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55).',
    rubric: [
      'Module self-test returns 1 inside WebAssembly',
      'expected_sum matches grade_sum(sum_a, sum_b)',
      'expected_fib matches grade_fibonacci(fib_n)',
      'Linear-memory byte checksum matches host reference',
    ],
  },
  {
    id: 'ch04-js-worker-bridge',
    number: '04',
    title: 'JavaScript Worker Bridge & Stale Messages',
    shortTitle: 'JS Worker Bridge',
    subtitle: 'Safe message routing between the reader UI and background runtimes',
    runtime: 'javascript',
    runtimeLabel: 'JavaScript Worker Sandbox',
    fileName: 'message_bridge.js',
    estimatedMinutes: 8,
    markdown: `
Alongside **Python**, **Zig**, **WebAssembly**, and **Rust** (used optionally if you wrap the book with Tauri v2), **TypeScript / JavaScript** coordinates the reader shell, **CodeMirror 6**, **localForage**, and every background worker.

### Why stale message filtering matters

When a student clicks **Run**, cancels midway, and immediately clicks **Run** again, late stdout packets from the previous run must never corrupt the new console output. Every request carries a unique \`requestId\`.

### Exercise

Complete \`acceptPacket(activeRequestId, packet)\` so it returns \`true\` only when:

1. \`packet\` is an object with a non-empty string \`requestId\`
2. \`packet.type\` is one of \`"stdout"\`, \`"stderr"\`, \`"status"\`, \`"result"\`, or \`"error"\`
3. \`packet.requestId === activeRequestId\`
`.trim(),
    starterCode: `const ALLOWED_TYPES = new Set(["stdout", "stderr", "status", "result", "error"]);

function acceptPacket(activeRequestId, packet) {
  // Replace with strict validation matching src/workers/messageRouter.ts
  return false;
}

console.log("matching stdout:", acceptPacket("run-2", { requestId: "run-2", type: "stdout" }));
console.log("stale stdout:", acceptPacket("run-2", { requestId: "run-1", type: "stdout" }));
console.log("unknown type:", acceptPacket("run-2", { requestId: "run-2", type: "debug" }));
`,
    solutionCode: `const ALLOWED_TYPES = new Set(["stdout", "stderr", "status", "result", "error"]);

function acceptPacket(activeRequestId, packet) {
  if (!packet || typeof packet !== "object") return false;
  if (typeof packet.requestId !== "string" || packet.requestId.length === 0) return false;
  if (!ALLOWED_TYPES.has(packet.type)) return false;
  return packet.requestId === activeRequestId;
}

console.log("matching stdout:", acceptPacket("run-2", { requestId: "run-2", type: "stdout" }));
console.log("stale stdout:", acceptPacket("run-2", { requestId: "run-1", type: "stdout" }));
console.log("unknown type:", acceptPacket("run-2", { requestId: "run-2", type: "debug" }));
`,
    hint: 'Check packet is a non-null object, packet.requestId is a non-empty string equal to activeRequestId, and ALLOWED_TYPES.has(packet.type).',
    solutionCheckCode: `
if (typeof acceptPacket !== "function") {
  __results.push({ passed: false, label: "Function exists", detail: "acceptPacket is not defined." });
} else {
  __results.push({
    passed: acceptPacket("run-2", { requestId: "run-2", type: "stdout" }) === true,
    label: "Accepts matching active request",
    detail: "Expected true for activeRequestId === packet.requestId and valid type."
  });
  __results.push({
    passed: acceptPacket("run-2", { requestId: "run-1", type: "stdout" }) === false,
    label: "Rejects stale requestId",
    detail: "Expected false when packet.requestId does not match activeRequestId."
  });
  __results.push({
    passed: acceptPacket("run-2", { requestId: "run-2", type: "unknown" }) === false && acceptPacket("run-2", null) === false,
    label: "Rejects invalid type or null packet",
    detail: "Expected false for unsupported message types and null inputs."
  });
}
`,
    rubric: [
      'Guards against null and non-object packets',
      'Checks ALLOWED_TYPES membership',
      'Drops packets from stale request IDs',
    ],
  },
];

export function getChapterById(id: string): ChapterDefinition | undefined {
  return CHAPTERS.find((chapter) => chapter.id === id);
}
