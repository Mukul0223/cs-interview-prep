import { apiFetch } from "./http";

export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string;
  questionCount: number;
};

export async function getCategories(): Promise<Category[]> {
  const data = await apiFetch<{ categories: Category[] }>("/categories");
  return data.categories;
}
