import type { BookChapter, BookPart } from './bookTypes';
import { PART_FOUNDATIONS } from './partFoundations';
import { PART_STRUCTURES } from './partStructures';
import { PART_CLEAN_PYTHON } from './partCleanPython';
import { PART_MASTERY } from './partMastery';

export type {
  BookPartId,
  BookPart,
  BookProseBlock,
  BookPythonCellBlock,
  BookContentBlock,
  BookChapter,
} from './bookTypes';

export const BOOK_PARTS: BookPart[] = [
  { id: 'foundations', roman: 'Part I', title: 'Foundations' },
  { id: 'structures', roman: 'Part II', title: 'Core Data Structures' },
  { id: 'clean-python', roman: 'Part III', title: 'Writing Clean Python' },
  { id: 'mastery', roman: 'Part IV', title: 'Mastery & Projects' },
];

export const BOOK_CHAPTERS: BookChapter[] = [
  ...PART_FOUNDATIONS,
  ...PART_STRUCTURES,
  ...PART_CLEAN_PYTHON,
  ...PART_MASTERY,
];

export function getBookChapterById(id: string): BookChapter | undefined {
  return BOOK_CHAPTERS.find((chapter) => chapter.id === id);
}

export function getChaptersByPart(partId: BookPart['id']): BookChapter[] {
  return BOOK_CHAPTERS.filter((chapter) => chapter.partId === partId);
}

export function getCellStorageKey(chapterId: string, cellId: string): string {
  return `${chapterId}::${cellId}`;
}

export function getAllExerciseCells(): { chapterId: string; cellId: string }[] {
  const cells: { chapterId: string; cellId: string }[] = [];
  for (const chapter of BOOK_CHAPTERS) {
    for (const block of chapter.blocks) {
      if (block.type === 'code' && block.isExercise) {
        cells.push({ chapterId: chapter.id, cellId: block.id });
      }
    }
  }
  return cells;
}
