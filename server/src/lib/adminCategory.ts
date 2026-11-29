import type { Prisma } from "../generated/prisma/client.js";

export const adminCategorySelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  isActive: true,
  sortOrder: true,
} satisfies Prisma.CategorySelect;

export type AdminCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
  questionCount: number;
};

type AdminCategoryWithActiveCount = Prisma.CategoryGetPayload<{
  select: typeof adminCategorySelect;
}> & {
  _count: {
    questions: number;
  };
};

export function toAdminCategory(
  row: AdminCategoryWithActiveCount,
): AdminCategory {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    questionCount: row._count.questions,
  };
}
