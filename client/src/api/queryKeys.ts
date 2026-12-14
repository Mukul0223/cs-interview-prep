import type { QuestionFilters } from "./adminQuestions";

export const queryKeys = {
  categories: ["categories"] as const,
  admin: {
    categories: ["admin", "categories"] as const,
    questions: ["admin", "questions"] as const,
    questionList(filters: QuestionFilters) {
      return ["admin", "questions", filters] as const;
    },
  },
};
