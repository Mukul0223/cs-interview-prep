import { Prisma } from "../generated/prisma/client.js";
import { adminQuestionSelect, toAdminQuestion } from "../lib/adminQuestion.js";
import { prisma } from "../lib/prisma.js";
import type {
  CreateQuestionInput,
  ListQuestionsQuery,
  UpdateQuestionInput,
} from "../schemas/question.js";
import {
  entityNotFound,
  questionHasAnswers,
  validationFailed,
} from "../utils/errors.js";

const PAGE_SIZE = 20;

export async function listQuestions({
  category,
  isActive,
  page = 1,
}: ListQuestionsQuery) {
  const where: Prisma.QuestionWhereInput = {};

  if (category) {
    where.category = { slug: category };
  }

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  const [rows, total] = await Promise.all([
    prisma.question.findMany({
      where,
      select: adminQuestionSelect,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.question.count({ where }),
  ]);

  return {
    questions: rows.map(toAdminQuestion),
    page,
    pageSize: PAGE_SIZE,
    total,
  };
}

export async function createQuestion(input: CreateQuestionInput) {
  const category = await prisma.category.findUnique({
    where: { id: input.categoryId },
    select: { id: true },
  });

  if (!category) {
    throw validationFailed([
      { field: "categoryId", message: "Category does not exist" },
    ]);
  }

  const row = await prisma.question.create({
    data: {
      categoryId: input.categoryId,
      prompt: input.prompt,
      explanation: input.explanation,
      difficulty: input.difficulty,
      options: {
        create: input.options.map((o, i) => ({
          text: o.text,
          isCorrect: o.isCorrect,
          position: i,
        })),
      },
    },
    select: adminQuestionSelect,
  });

  return toAdminQuestion(row);
}

export async function updateQuestion(id: string, input: UpdateQuestionInput) {
  try {
    const row = await prisma.$transaction(async (tx) => {
      const currentQuestion = await tx.question.findUnique({
        where: { id },
        select: {
          id: true,
          options: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              position: true,
            },
          },
        },
      });

      if (!currentQuestion) {
        throw entityNotFound();
      }

      if (input.categoryId !== undefined) {
        const category = await tx.category.findUnique({
          where: { id: input.categoryId },
          select: { id: true },
        });

        if (!category) {
          throw validationFailed([
            { field: "categoryId", message: "Category does not exist" },
          ]);
        }
      }

      if (input.options !== undefined) {
        const existing = currentQuestion.options;
        const next = input.options;

        for (let i = 0; i < next.length; i++) {
          const item = next[i];

          if (i < existing.length) {
            await tx.option.update({
              where: { id: existing[i].id },
              data: {
                text: item.text,
                isCorrect: item.isCorrect,
                position: i,
              },
            });
          } else {
            await tx.option.create({
              data: {
                questionId: id,
                text: item.text,
                isCorrect: item.isCorrect,
                position: i,
              },
            });
          }
        }

        const extraIds = existing.slice(next.length).map((o) => o.id);
        if (extraIds.length > 0) {
          await tx.option.deleteMany({
            where: { id: { in: extraIds } },
          });
        }
      }

      const data: Prisma.QuestionUpdateInput = {};

      if (input.prompt !== undefined) data.prompt = input.prompt;
      if (input.explanation !== undefined) data.explanation = input.explanation;
      if (input.difficulty !== undefined) data.difficulty = input.difficulty;
      if (input.isActive !== undefined) data.isActive = input.isActive;
      if (input.categoryId !== undefined) {
        data.category = { connect: { id: input.categoryId } };
      }

      await tx.question.update({
        where: { id },
        data,
      });

      return tx.question.findUniqueOrThrow({
        where: { id },
        select: adminQuestionSelect,
      });
    });

    return toAdminQuestion(row);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2003"
    ) {
      throw questionHasAnswers();
    }
    throw err;
  }
}

export async function deactivateQuestion(id: string) {
  try {
    await prisma.question.update({
      where: { id },
      data: { isActive: false },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      throw entityNotFound();
    }
    throw err;
  }
}
