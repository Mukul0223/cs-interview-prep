import type { Difficulty, Prisma } from "../generated/prisma/client.js";

export const adminQuestionSelect = {
  id: true,
  categoryId: true,
  prompt: true,
  explanation: true,
  difficulty: true,
  isActive: true,
  createdAt: true,
  category: {
    select: {
      slug: true,
    },
  },
  options: {
    orderBy: {
      position: "asc",
    },
    select: {
      id: true,
      text: true,
      isCorrect: true,
      position: true,
    },
  },
} satisfies Prisma.QuestionSelect;

export interface AdminQuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
  position: number;
}

export type AdminQuestion = {
  id: string;
  categoryId: string;
  categorySlug: string;
  prompt: string;
  explanation: string;
  difficulty: Difficulty;
  isActive: boolean;
  createdAt: Date;
  options: AdminQuestionOption[];
};

export type AdminQuestionRow = Prisma.QuestionGetPayload<{
  select: typeof adminQuestionSelect;
}>;

export function toAdminQuestion(row: AdminQuestionRow): AdminQuestion {
  return {
    id: row.id,
    categoryId: row.categoryId,
    categorySlug: row.category.slug,
    prompt: row.prompt,
    explanation: row.explanation,
    difficulty: row.difficulty,
    isActive: row.isActive,
    createdAt: row.createdAt,
    options: row.options,
  };
}
