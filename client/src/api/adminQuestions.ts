import { apiFetch } from "./http";

export type AdminQuestionOption = {
  id: string;
  text: string;
  isCorrect: boolean;
  position: number;
};

export type AdminQuestion = {
  id: string;
  categoryId: string;
  categorySlug: string;
  prompt: string;
  explanation: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  isActive: boolean;
  createdAt: string;
  options: AdminQuestionOption[];
};

export type QuestionListResponse = {
  questions: AdminQuestion[];
  page: number;
  pageSize: number;
  total: number;
};

export type QuestionFilters = {
  category?: string;
  isActive?: boolean;
  page: number;
};

export type QuestionOptionInput = {
  text: string;
  isCorrect: boolean;
};

export type QuestionInput = {
  categoryId: string;
  prompt: string;
  explanation: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  options: QuestionOptionInput[];
};

export type UpdateQuestionInput = Partial<QuestionInput> & {
  isActive?: boolean;
};

export async function getAdminQuestions(
  filters: QuestionFilters,
): Promise<QuestionListResponse> {
  const params = new URLSearchParams();

  params.set("page", String(filters.page));

  if (filters.category !== undefined && filters.category !== "") {
    params.set("category", filters.category);
  }

  if (filters.isActive !== undefined) {
    params.set("isActive", filters.isActive ? "true" : "false");
  }

  const queryString = params.toString();

  const data = await apiFetch<{ questions: QuestionListResponse }>(
    `/admin/questions/${queryString}`,
  );
  return data.questions;
}

export async function createQuestion(
  input: QuestionInput,
): Promise<AdminQuestion> {
  const data = await apiFetch<{ question: AdminQuestion }>("/admin/questions", {
    method: "POST",
    body: input,
  });
  return data.question;
}

export async function updateQuestion(
  id: string,
  input: UpdateQuestionInput,
): Promise<AdminQuestion> {
  const data = await apiFetch<{ question: AdminQuestion }>(
    `/admin/questions/${encodeURIComponent(id)}`,
    { method: "PATCH", body: input },
  );

  return data.question;
}

export async function deactivateQuestion(id: string): Promise<void> {
  await apiFetch(`/admin/questions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
