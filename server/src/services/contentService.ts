import { prisma } from "../lib/prisma.js";
import {
  toPublicCategory,
  publicCategorySelect,
} from "../lib/publicCategory.js";

export async function listActiveCategories() {
  const category = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      ...publicCategorySelect,
      _count: { select: { questions: { where: { isActive: true } } } },
    },
  });

  return category.map(toPublicCategory);
}
