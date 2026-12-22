import localforage from 'localforage';
import type {
  ChapterProgressRecord,
  ProgressExportEnvelope,
} from '../types/phascolar';

export const PROGRESS_FORMAT = 'phascolar-progress' as const;
export const PROGRESS_SCHEMA_VERSION = 1 as const;
const ACTIVE_CHAPTER_KEY = '__phascolar_active_chapter__';
const CHAPTER_KEY_PREFIX = 'chapter:';

export interface KeyValueStorageAdapter {
  getItem<T>(key: string): Promise<T | null>;
  setItem<T>(key: string, value: T): Promise<T>;
  removeItem(key: string): Promise<void>;
  keys(): Promise<string[]>;
  clear(): Promise<void>;
}

let defaultStore: KeyValueStorageAdapter | null = null;

function getDefaultStore(): KeyValueStorageAdapter {
  if (!defaultStore) {
    defaultStore = localforage.createInstance({
      name: 'phascolar-book',
      storeName: 'phascolar_progress_v1',
      description: 'Per-chapter code, notes, and completion state for Project PHASCOLAR.',
    });
  }
  return defaultStore;
}

export function createMemoryStorageAdapter(): KeyValueStorageAdapter {
  const map = new Map<string, unknown>();
  return {
    async getItem<T>(key: string): Promise<T | null> {
      return map.has(key) ? (structuredClone(map.get(key)) as T) : null;
    },
    async setItem<T>(key: string, value: T): Promise<T> {
      map.set(key, structuredClone(value));
      return value;
    },
    async removeItem(key: string): Promise<void> {
      map.delete(key);
    },
    async keys(): Promise<string[]> {
      return Array.from(map.keys());
    },
    async clear(): Promise<void> {
      map.clear();
    },
  };
}

function chapterKey(chapterId: string): string {
  return `${CHAPTER_KEY_PREFIX}${chapterId}`;
}

export function isValidChapterRecord(value: unknown): value is ChapterProgressRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const rec = value as Record<string, unknown>;
  return (
    typeof rec.chapterId === 'string' &&
    rec.chapterId.length > 0 &&
    typeof rec.code === 'string' &&
    typeof rec.notes === 'string' &&
    typeof rec.completed === 'boolean' &&
    typeof rec.lastSavedAt === 'string' &&
    (rec.lastRunAt === null || typeof rec.lastRunAt === 'string') &&
    (rec.lastRunPassed === null || typeof rec.lastRunPassed === 'boolean')
  );
}

export interface ValidationResult<T> {
  ok: true;
  data: T;
}

export interface ValidationFailure {
  ok: false;
  error: string;
}

export function validateProgressEnvelope(
  value: unknown,
): ValidationResult<ProgressExportEnvelope> | ValidationFailure {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, error: 'Import payload must be a JSON object.' };
  }

  const obj = value as Record<string, unknown>;

  if (obj.format !== PROGRESS_FORMAT) {
    return {
      ok: false,
      error: `Invalid format field. Expected "${PROGRESS_FORMAT}".`,
    };
  }

  if (obj.schemaVersion !== PROGRESS_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported schemaVersion (${String(obj.schemaVersion)}). Expected ${PROGRESS_SCHEMA_VERSION}.`,
    };
  }

  if (typeof obj.exportedAt !== 'string' || obj.exportedAt.length === 0) {
    return { ok: false, error: 'Missing or invalid exportedAt timestamp.' };
  }

  if (typeof obj.activeChapterId !== 'string' || obj.activeChapterId.length === 0) {
    return { ok: false, error: 'Missing or invalid activeChapterId.' };
  }

  if (!obj.chapters || typeof obj.chapters !== 'object' || Array.isArray(obj.chapters)) {
    return { ok: false, error: 'Field "chapters" must be a key-value map.' };
  }

  const chaptersObj = obj.chapters as Record<string, unknown>;
  const validatedChapters: Record<string, ChapterProgressRecord> = {};

  for (const [key, entry] of Object.entries(chaptersObj)) {
    if (!isValidChapterRecord(entry)) {
      return {
        ok: false,
        error: `Chapter entry "${key}" failed schema validation.`,
      };
    }
    if (entry.chapterId !== key) {
      return {
        ok: false,
        error: `Chapter key "${key}" does not match entry.chapterId "${entry.chapterId}".`,
      };
    }
    validatedChapters[key] = entry;
  }

  return {
    ok: true,
    data: {
      format: PROGRESS_FORMAT,
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      exportedAt: obj.exportedAt,
      activeChapterId: obj.activeChapterId,
      chapters: validatedChapters,
    },
  };
}

export function parseProgressImportJson(
  rawJson: string,
): ValidationResult<ProgressExportEnvelope> | ValidationFailure {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Syntax error';
    return { ok: false, error: `Could not parse JSON: ${detail}` };
  }
  return validateProgressEnvelope(parsed);
}

export class ProgressStore {
  private adapter: KeyValueStorageAdapter;

  constructor(adapter?: KeyValueStorageAdapter) {
    this.adapter = adapter ?? getDefaultStore();
  }

  async loadChapter(chapterId: string): Promise<ChapterProgressRecord | null> {
    const raw = await this.adapter.getItem<unknown>(chapterKey(chapterId));
    return isValidChapterRecord(raw) ? raw : null;
  }

  async saveChapter(record: ChapterProgressRecord): Promise<ChapterProgressRecord> {
    const stamped: ChapterProgressRecord = {
      ...record,
      lastSavedAt: new Date().toISOString(),
    };
    await this.adapter.setItem(chapterKey(record.chapterId), stamped);
    return stamped;
  }

  async loadAllChapters(): Promise<Record<string, ChapterProgressRecord>> {
    const allKeys = await this.adapter.keys();
    const out: Record<string, ChapterProgressRecord> = {};
    for (const key of allKeys) {
      if (!key.startsWith(CHAPTER_KEY_PREFIX)) continue;
      const raw = await this.adapter.getItem<unknown>(key);
      if (isValidChapterRecord(raw)) {
        out[raw.chapterId] = raw;
      }
    }
    return out;
  }

  async getActiveChapterId(): Promise<string | null> {
    const value = await this.adapter.getItem<unknown>(ACTIVE_CHAPTER_KEY);
    return typeof value === 'string' && value.length > 0 ? value : null;
  }

  async setActiveChapterId(chapterId: string): Promise<void> {
    await this.adapter.setItem(ACTIVE_CHAPTER_KEY, chapterId);
  }

  async exportEnvelope(activeChapterId: string): Promise<ProgressExportEnvelope> {
    const chapters = await this.loadAllChapters();
    return {
      format: PROGRESS_FORMAT,
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      activeChapterId,
      chapters,
    };
  }

  async exportJson(activeChapterId: string): Promise<string> {
    const envelope = await this.exportEnvelope(activeChapterId);
    return JSON.stringify(envelope, null, 2);
  }

  async importJson(
    rawJson: string,
    mode: 'merge' | 'replace' = 'merge',
  ): Promise<ValidationResult<ProgressExportEnvelope> | ValidationFailure> {
    const validated = parseProgressImportJson(rawJson);
    if (!validated.ok) {
      return validated;
    }

    if (mode === 'replace') {
      await this.adapter.clear();
    }

    for (const record of Object.values(validated.data.chapters)) {
      await this.adapter.setItem(chapterKey(record.chapterId), record);
    }
    await this.adapter.setItem(ACTIVE_CHAPTER_KEY, validated.data.activeChapterId);
    return validated;
  }

  async resetChapter(chapterId: string): Promise<void> {
    await this.adapter.removeItem(chapterKey(chapterId));
  }

  async clearAll(): Promise<void> {
    await this.adapter.clear();
  }
}

export const progressStore = new ProgressStore();
