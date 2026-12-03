export type View =
  | "dashboard"
  | "notes"
  | "graph"
  | "review"
  | "library"
  | "showcase";

export type ConceptType = "核心概念" | "方法" | "原理" | "工具" | "应用";

export interface Concept {
  id: string;
  name: string;
  type: ConceptType;
  definition: string;
  importance: number;
  source: string;
  noteIds?: string[];
}

export interface Relation {
  source: string;
  target: string;
  label: string;
  confidence: number;
}

export interface Analysis {
  summary: string;
  keywords: string[];
  concepts: Concept[];
  relations: Relation[];
  updatedAt: string;
}

export interface Note {
  id: string;
  courseId: string;
  title: string;
  content: string;
  excerpt: string;
  tags: string[];
  updatedAt: string;
  createdAt: string;
  analysis: Analysis | null;
  favorite: boolean;
}

export interface Course {
  id: string;
  name: string;
  shortName: string;
  color: string;
  softColor: string;
  icon: string;
}

export type ReviewStatus = "learning" | "mastered";

export interface ReviewRecord {
  status: ReviewStatus;
  confidence?: number;
  reviewCount: number;
  lastReviewedAt: string;
}

export interface AppData {
  courses: Course[];
  notes: Note[];
  reviewRecords: Record<string, ReviewRecord>;
}
