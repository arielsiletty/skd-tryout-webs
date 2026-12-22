// Tipe bersama bank soal Flipflop (dipakai Task 01, 04, 06, 07, 08).

export const CATEGORIES = ["TWK", "TIU", "TKP"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CHOICES = ["A", "B", "C", "D", "E"] as const;
export type Choice = (typeof CHOICES)[number];

export type Options = Record<Choice, string>;

export type QuestionType = "multiple_choice" | "tkp";

/** Bentuk baris `questions_public` - aman dikirim ke client, tanpa kunci jawaban. */
export interface QuestionPublic {
  id: string;
  category: Category;
  theme_code: string;
  theme_name: string;
  type: QuestionType;
  stem: string;
  options: Options;
  source: string | null;
  images: string[];
  active?: boolean;
}

/** Bentuk privat - hanya diambil lewat RPC `get_question_detail` (bank soal) atau penilaian server. */
export interface QuestionPrivate extends QuestionPublic {
  answer: Choice;
  explanation: string;
  confidence: number | null;
  tkp_scores?: Partial<Record<Choice, number>> | null;
}

export type ThemeMode = "auto" | "review" | "figural";

export interface ThemeInfo {
  code: string;
  category: Category;
  name: string;
  mode: ThemeMode;
  questions_total: number;
  quiz_ready: number;
  review: number;
  pages_soal?: [number, number] | number[];
  pages_pembahasan?: [number, number] | number[];
}

export interface Taxonomy {
  generated_at: string;
  categories: Record<Category, { name: string; total_candidates: number; quiz_ready: number; review: number }>;
  themes: ThemeInfo[];
  note?: string;
}
