import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ProgressStore,
  createMemoryStorageAdapter,
  parseProgressImportJson,
  PROGRESS_FORMAT,
  PROGRESS_SCHEMA_VERSION,
} from '../src/storage/progress.ts';
import {
  buildRunRequest,
  clampTimeoutMs,
  isValidInboundMessage,
  resolveWorkerChannel,
  routeOutboundMessage,
} from '../src/workers/messageRouter.ts';
import {
  computeExpectedChecksum,
  decodeGraderWasmBytes,
  type PhascolarGraderExports,
} from '../src/workers/graderWasmBytes.ts';
import { CHAPTERS } from '../src/chapters/index.ts';
import {
  BOOK_CHAPTERS,
  getCellStorageKey,
  getAllExerciseCells,
} from '../src/chapters/bookChapters.ts';

describe('Progress persistence & JSON export/import', () => {
  it('saves, loads, resets, and exports per-chapter records cleanly', async () => {
    const store = new ProgressStore(createMemoryStorageAdapter());

    const saved = await store.saveChapter({
      chapterId: 'ch01-python-intro',
      code: 'print("hello phascolar")',
      notes: 'Tried editing chapter 1.',
      completed: true,
      lastSavedAt: '2026-01-01T00:00:00.000Z',
      lastRunAt: '2026-01-01T00:00:01.000Z',
      lastRunPassed: true,
    });

    assert.equal(saved.chapterId, 'ch01-python-intro');
    await store.setActiveChapterId('ch01-python-intro');

    const loaded = await store.loadChapter('ch01-python-intro');
    assert.ok(loaded);
    assert.equal(loaded.code, 'print("hello phascolar")');
    assert.equal(loaded.completed, true);

    const exportedJson = await store.exportJson('ch01-python-intro');
    const targetStore = new ProgressStore(createMemoryStorageAdapter());
    const importResult = await targetStore.importJson(exportedJson, 'replace');

    assert.equal(importResult.ok, true);
    const importedChapter = await targetStore.loadChapter('ch01-python-intro');
    assert.ok(importedChapter);
    assert.equal(importedChapter.notes, 'Tried editing chapter 1.');
    assert.equal(await targetStore.getActiveChapterId(), 'ch01-python-intro');

    await targetStore.resetChapter('ch01-python-intro');
    assert.equal(await targetStore.loadChapter('ch01-python-intro'), null);
  });

  it('rejects malformed or mismatched import payloads', () => {
    const badJson = parseProgressImportJson('{ not json');
    assert.equal(badJson.ok, false);

    const wrongFormat = parseProgressImportJson(
      JSON.stringify({
        format: 'other-app',
        schemaVersion: PROGRESS_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        activeChapterId: 'ch01-python-intro',
        chapters: {},
      }),
    );
    assert.equal(wrongFormat.ok, false);

    const wrongVersion = parseProgressImportJson(
      JSON.stringify({
        format: PROGRESS_FORMAT,
        schemaVersion: 99,
        exportedAt: new Date().toISOString(),
        activeChapterId: 'ch01-python-intro',
        chapters: {},
      }),
    );
    assert.equal(wrongVersion.ok, false);

    const keyMismatch = parseProgressImportJson(
      JSON.stringify({
        format: PROGRESS_FORMAT,
        schemaVersion: PROGRESS_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        activeChapterId: 'ch01-python-intro',
        chapters: {
          'ch01-python-intro': {
            chapterId: 'different-id',
            code: '',
            notes: '',
            completed: false,
            lastSavedAt: new Date().toISOString(),
            lastRunAt: null,
            lastRunPassed: null,
          },
        },
      }),
    );
    assert.equal(keyMismatch.ok, false);
  });
});

describe('Worker message routing & protocol safety', () => {
  it('routes requests to the expected runtime channel and clamps timeouts', () => {
    assert.equal(resolveWorkerChannel('python'), 'python');
    assert.equal(resolveWorkerChannel('zig-wasm'), 'zig-wasm');
    assert.equal(resolveWorkerChannel('javascript'), 'javascript');

    assert.equal(clampTimeoutMs(100), 1_000);
    assert.equal(clampTimeoutMs(120_000), 60_000);
    assert.equal(clampTimeoutMs(15_000), 15_000);

    const req = buildRunRequest({
      chapterId: 'ch03-zig-wasm',
      runtime: 'zig-wasm',
      mode: 'check',
      code: 'const sum_a = 1;',
      timeoutMs: 10_000,
    });
    assert.equal(isValidInboundMessage(req), true);
  });

  it('drops stale outbound messages from superseded runs', () => {
    const received: string[] = [];
    const ignored: string[] = [];

    const acceptedActive = routeOutboundMessage(
      'run-2',
      { type: 'stdout', requestId: 'run-2', text: 'fresh output' },
      {
        onStdout: (msg) => received.push(msg.text),
        onIgnoredStale: (id) => ignored.push(id),
      },
    );

    const acceptedStale = routeOutboundMessage(
      'run-2',
      { type: 'stdout', requestId: 'run-1', text: 'stale output' },
      {
        onStdout: (msg) => received.push(msg.text),
        onIgnoredStale: (id) => ignored.push(id),
      },
    );

    const acceptedInvalid = routeOutboundMessage(
      'run-2',
      { type: 'unknown', requestId: 'run-2' },
      {
        onStdout: (msg) => received.push(msg.text),
      },
    );

    assert.equal(acceptedActive, true);
    assert.equal(acceptedStale, false);
    assert.equal(acceptedInvalid, false);
    assert.deepEqual(received, ['fresh output']);
    assert.deepEqual(ignored, ['run-1']);
  });
});

describe('Zig/Wasm grader binary ABI smoke tests', () => {
  it('instantiates cleanly and matches the zig/grader.zig contract', async () => {
    const bytes = decodeGraderWasmBytes();
    const { instance } = await WebAssembly.instantiate(bytes);
    const exports = instance.exports as unknown as PhascolarGraderExports;

    assert.equal(exports.run_self_test() >>> 0, 1);
    assert.equal(exports.grade_sum(19, 23) | 0, 42);
    assert.equal(exports.grade_sum(-5, 5) | 0, 0);
    assert.equal(exports.grade_fibonacci(0) >>> 0, 0);
    assert.equal(exports.grade_fibonacci(1) >>> 0, 1);
    assert.equal(exports.grade_fibonacci(10) >>> 0, 55);

    exports.reset_heap();
    const sample = 'PHASCOLAR';
    const encoded = new TextEncoder().encode(sample);
    const ptr = exports.alloc(encoded.length);
    assert.ok(ptr > 0);
    new Uint8Array(exports.memory.buffer, ptr, encoded.length).set(encoded);

    const checksum = exports.grade_byte_checksum(ptr, encoded.length) >>> 0;
    assert.equal(checksum, computeExpectedChecksum(sample));
    assert.equal(checksum, 983950208);

    // Alignment check (9-byte alloc aligned to 4-byte boundary -> +12)
    const nextPtr = exports.alloc(4);
    assert.equal(nextPtr - ptr, 12);

    exports.reset_heap();
    assert.equal(exports.alloc(4), ptr);
  });

  it('includes at least one Python and one Zig/Wasm sample chapter', () => {
    assert.ok(CHAPTERS.some((ch) => ch.runtime === 'python'));
    assert.ok(CHAPTERS.some((ch) => ch.runtime === 'zig-wasm'));
    assert.ok(CHAPTERS.some((ch) => ch.runtime === 'javascript'));
  });
});

describe('Student-facing Python book chapters', () => {
  it('provides a complete 12-chapter beginner-to-mastery Python path with jargon-free copy', () => {
    assert.equal(BOOK_CHAPTERS.length, 12);
    assert.ok(getAllExerciseCells().length >= 12);

    const forbiddenTerms = /\b(rust|zig|webassembly|wasm|pyodide|compiler|tauri|indexeddb|localforage|worker|cdn)\b/i;

    for (const chapter of BOOK_CHAPTERS) {
      assert.doesNotMatch(chapter.title, forbiddenTerms);
      assert.doesNotMatch(chapter.subtitle, forbiddenTerms);
      assert.ok(chapter.topics.length >= 2);
      for (const topic of chapter.topics) {
        assert.doesNotMatch(topic, forbiddenTerms);
      }
      for (const block of chapter.blocks) {
        if (block.type === 'prose') {
          if (block.heading) assert.doesNotMatch(block.heading, forbiddenTerms);
          assert.doesNotMatch(block.markdown, forbiddenTerms);
        } else {
          assert.doesNotMatch(block.label, forbiddenTerms);
          if (block.prompt) assert.doesNotMatch(block.prompt, forbiddenTerms);
          if (block.hint) assert.doesNotMatch(block.hint, forbiddenTerms);
          assert.ok(getCellStorageKey(chapter.id, block.id).includes('::'));
        }
      }
    }
  });
});
