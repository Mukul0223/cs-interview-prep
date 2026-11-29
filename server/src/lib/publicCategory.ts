import type { Prisma } from "../generated/prisma/client.js";

export const publicCategorySelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
} satisfies Prisma.CategorySelect;

export type PublicCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  questionCount: number;
};

type PublicCategoryWithActiveCount = Prisma.CategoryGetPayload<{
  select: typeof publicCategorySelect;
}> & {
  _count: {
    questions: number;
  };
};

export function toPublicCategory(
  row: PublicCategoryWithActiveCount,
): PublicCategory {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    questionCount: row._count.questions,
  };
}
