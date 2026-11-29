import { prisma } from "../lib/prisma.js";
import {
  toPublicCategory,
  publicCategorySelect,
} from "../lib/publicCategory.js";
import { toAdminCategory, adminCategorySelect } from "../lib/adminCategory.js";
import { Prisma } from "../generated/prisma/client.js";
import { slugTaken, entityNotFound } from "../utils/errors.js";

const activeQuestionCountSelect = {
  questions: {
    where: {
      isActive: true,
    },
  },
} as const;

export async function listActiveCategories() {
  const category = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      ...publicCategorySelect,
      _count: { select: activeQuestionCountSelect },
    },
  });

  return category.map(toPublicCategory);
}

export async function listAllCategories() {
  const category = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      ...adminCategorySelect,
      _count: { select: activeQuestionCountSelect },
    },
  });

  return category.map(toAdminCategory);
}

export type CreateCategoryInput = {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  isActive?: boolean;
};

export async function createCategory(input: CreateCategoryInput) {
  try {
    const newCategory = await prisma.category.create({
      data: {
        slug: input.slug,
        name: input.name,
        description: input.description,
        sortOrder: input.sortOrder,
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      select: {
        ...adminCategorySelect,
        _count: { select: activeQuestionCountSelect },
      },
    });
    return toAdminCategory(newCategory);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw slugTaken();
    }
    throw err;
  }
}

export type UpdateCategoryInput = Partial<CreateCategoryInput>;
export async function updateCategory(id: string, input: UpdateCategoryInput) {
  try {
    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.sortOrder !== undefined
          ? { sortOrder: input.sortOrder }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      select: {
        ...adminCategorySelect,
        _count: { select: activeQuestionCountSelect },
      },
    });

    return toAdminCategory(updatedCategory);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2025") {
        throw entityNotFound();
      }
      if (err.code === "P2002") {
        throw slugTaken();
      }
    }
    throw err;
  }
}
