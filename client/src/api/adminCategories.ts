import { apiFetch } from "./http";

export type AdminCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  questionCount: number;
};

export type CreateCategoryInput = {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
};

export type UpdateCategoryInput = {
  name?: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
};

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const data = await apiFetch<{ categories: AdminCategory[] }>(
    "/admin/categories",
  );
  return data.categories;
}

export async function createCategory(
  input: CreateCategoryInput,
): Promise<AdminCategory> {
  const data = await apiFetch<{ category: AdminCategory }>(
    "/admin/categories",
    { method: "POST", body: input },
  );
  return data.category;
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
): Promise<AdminCategory> {
  const data = await apiFetch<{ category: AdminCategory }>(
    `/admin/categories/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: input,
    },
  );

  return data.category;
}
