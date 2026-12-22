export type BookPartId =
  | 'foundations'
  | 'structures'
  | 'clean-python'
  | 'mastery';

export interface BookPart {
  id: BookPartId;
  roman: string;
  title: string;
}

export interface BookProseBlock {
  type: 'prose';
  id: string;
  heading?: string;
  markdown: string;
}

export interface BookPythonCellBlock {
  type: 'code';
  id: string;
  label: string;
  prompt?: string;
  starterCode: string;
  solutionCode?: string;
  hint?: string;
  isExercise?: boolean;
}

export type BookContentBlock = BookProseBlock | BookPythonCellBlock;

export interface BookChapter {
  id: string;
  partId: BookPartId;
  number: number;
  title: string;
  subtitle: string;
  startPage: number;
  endPage: number;
  readingMinutes: number;
  topics: string[];
  blocks: BookContentBlock[];
}
