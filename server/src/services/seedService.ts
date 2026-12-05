import * as z from "zod";
import { prisma } from "../lib/prisma.js";
import { logger } from "../lib/logger.js";
import ApiError from "../utils/ApiError.js";
import { optionSchema } from "../schemas/question.js";
import { Difficulty, ResourceKind } from "../generated/prisma/enums.js";

const starterOptionsSchema = z
  .array(optionSchema)
  .min(2)
  .refine(
    (opts) => opts.filter((opt) => opt.isCorrect).length === 1,
    "Exactly one option must be marked as correct",
  );

export interface StarterQuestionInput {
  categorySlug: string;
  prompt: string;
  explanation: string;
  difficulty: Difficulty;
  options: Array<{
    text: string;
    isCorrect: boolean;
  }>;
}

export interface StarterResourceInput {
  categorySlug: string | null;
  slug: string;
  title: string;
  kind: ResourceKind;
  bodyMarkdown: string;
}

export interface SeedStarterContentInput {
  questions: ReadonlyArray<StarterQuestionInput>;
  resources: ReadonlyArray<StarterResourceInput>;
}

export interface SeedStarterContentResult {
  questionsCreated: number;
  resourcesCreated: number;
}

async function buildCategoryMap() {
  const categories = await prisma.category.findMany({
    select: {
      id: true,
      slug: true,
    },
  });

  return new Map(categories.map((cat) => [cat.slug, cat.id]));
}

export async function seedStarterContent(
  data: SeedStarterContentInput,
  adminId: string,
): Promise<SeedStarterContentResult> {
  // Validate all question options before touching the database
  for (const question of data.questions) {
    starterOptionsSchema.parse(question.options);
  }

  const categoryMap = await buildCategoryMap();

  let questionsCreated = 0;
  let resourcesCreated = 0;

  for (const question of data.questions) {
    const categoryId = categoryMap.get(question.categorySlug);
    if (!categoryId) {
      throw new ApiError(
        404,
        "NOT_FOUND",
        `Category not found for slug "${question.categorySlug}"`,
      );
    }

    const existing = await prisma.question.findFirst({
      where: {
        categoryId,
        prompt: question.prompt,
      },
      select: { id: true },
    });

    if (!existing) {
      await prisma.question.create({
        data: {
          categoryId,
          prompt: question.prompt,
          explanation: question.explanation,
          difficulty: question.difficulty,
          options: {
            create: question.options.map((opt, index) => ({
              text: opt.text,
              isCorrect: opt.isCorrect,
              position: index + 1,
            })),
          },
        },
      });

      questionsCreated += 1;
    }
  }

  for (const resource of data.resources) {
    let categoryId: string | null = null;

    if (resource.categorySlug !== null) {
      const resolvedCategoryId = categoryMap.get(resource.categorySlug);
      if (!resolvedCategoryId) {
        throw new ApiError(
          404,
          "NOT_FOUND",
          `Category not found for slug "${resource.categorySlug}"`,
        );
      }
      categoryId = resolvedCategoryId;
    }

    const existing = await prisma.resource.findUnique({
      where: { slug: resource.slug },
      select: { id: true },
    });

    await prisma.resource.upsert({
      where: { slug: resource.slug },
      update: {},
      create: {
        categoryId,
        slug: resource.slug,
        title: resource.title,
        kind: resource.kind,
        bodyMarkdown: resource.bodyMarkdown,
        isPublished: true,
        createdById: adminId,
      },
    });

    if (!existing) {
      resourcesCreated += 1;
    }
  }

  logger.info("Starter content seed completed", {
    questionsCreated,
    resourcesCreated,
  });

  return {
    questionsCreated,
    resourcesCreated,
  };
}
