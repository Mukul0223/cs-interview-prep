import type { Prisma } from "../generated/prisma/client.js";
import {
  playerQuestionSelect,
  toPlayerQuestion,
} from "../lib/playerQuestion.js";
import { prisma } from "../lib/prisma.js";
import { entityNotFound, noActiveQuestions } from "../utils/errors.js";

export async function pickRandomQuestionId(
  tx: Prisma.TransactionClient,
  categoryId: string,
  excludeIds: string[],
) {
  const questionsIds = await tx.question.findMany({
    where: {
      categoryId: categoryId,
      isActive: true,
      id: {
        notIn: excludeIds,
      },
    },
    select: {
      id: true,
    },
  });

  if (questionsIds.length === 0) {
    return null;
  }
  let id = questionsIds[Math.floor(Math.random() * questionsIds.length)].id;
  return id;
}

export async function startRun(userId: string, categoryId: string) {
  return prisma.$transaction(async (tx) => {
    const category = await tx.category.findFirst({
      where: {
        id: categoryId,
        isActive: true,
      },
    });

    if (!category) {
      throw entityNotFound();
    }

    const questionId = await pickRandomQuestionId(tx, categoryId, []);
    if (!questionId) {
      throw noActiveQuestions();
    }

    await tx.quizRun.updateMany({
      where: {
        userId,
        categoryId,
        status: "IN_PROGRESS",
      },
      data: {
        status: "ABANDONED",
        endedAt: new Date(),
      },
    });

    const run = await tx.quizRun.create({
      data: {
        userId,
        categoryId,
        currentQuestionId: questionId,
        status: "IN_PROGRESS",
        score: 0,
      },
      select: {
        id: true,
        status: true,
        score: true,
      },
    });

    const row = await tx.question.findUniqueOrThrow({
      where: { id: questionId },
      select: playerQuestionSelect,
    });

    return { run, question: toPlayerQuestion(row) };
  });
}
