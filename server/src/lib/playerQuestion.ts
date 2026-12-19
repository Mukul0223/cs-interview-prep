import type { Prisma, Difficulty } from "../generated/prisma/client.js";

export const playerQuestionSelect = {
  id: true,
  prompt: true,
  difficulty: true,
  options: {
    orderBy: {
      position: "asc",
    },
    select: {
      id: true,
      text: true,
    },
  },
} satisfies Prisma.QuestionSelect;

export interface QuestionOption {
  id: string;
  text: string;
}

export type PlayerQuestion = {
  id: string;
  prompt: string;
  difficulty: Difficulty;
  options: QuestionOption[];
};

export type PlayerQuestionRow = Prisma.QuestionGetPayload<{
  select: typeof playerQuestionSelect;
}>;

export function toPlayerQuestion(row: PlayerQuestionRow): PlayerQuestion {
  return {
    id: row.id,
    prompt: row.prompt,
    difficulty: row.difficulty,
    options: row.options,
  };
}
