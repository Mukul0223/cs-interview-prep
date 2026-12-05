import { expect, it, describe, beforeEach, afterAll } from "vitest";
import {
  getAdminToken,
  clearDatabase,
  createTestCategory,
  prisma,
} from "./helpers.js";
import { seedStarterContent } from "../services/seedService.js";
import type { SeedStarterContentInput } from "../services/seedService.js";

export const tinyData: SeedStarterContentInput = {
  questions: [
    {
      categorySlug: "dsa",
      prompt:
        "What is the average time complexity of binary search on a sorted array?",
      explanation:
        "Binary search halves the search space on each step, taking O(log n) time.",
      difficulty: "EASY",
      options: [
        { text: "O(log n)", isCorrect: true },
        { text: "O(n)", isCorrect: false },
        { text: "O(n log n)", isCorrect: false },
        { text: "O(1)", isCorrect: false },
      ],
    },
    {
      categorySlug: "system-design",
      prompt:
        "Which component distributes incoming traffic across multiple backend servers?",
      explanation:
        "A load balancer routes client requests across healthy instances to improve availability and throughput.",
      difficulty: "MEDIUM",
      options: [
        { text: "Load balancer", isCorrect: true },
        { text: "Write-ahead log", isCorrect: false },
        { text: "Bloom filter", isCorrect: false },
        { text: "Cron daemon", isCorrect: false },
      ],
    },
  ],
  resources: [
    {
      categorySlug: "dsa",
      slug: "big-o-cheatsheet-tiny",
      title: "Big-O Complexity Cheatsheet",
      kind: "CHEATSHEET",
      bodyMarkdown:
        "# Big-O Cheatsheet\n\nCommon time and space complexities for core data structures.",
    },
  ],
};

function cloneTinyData(): SeedStarterContentInput {
  return {
    questions: tinyData.questions.map((q) => ({
      ...q,
      options: q.options.map((opt) => ({ ...opt })),
    })),
    resources: tinyData.resources.map((r) => ({ ...r })),
  };
}

describe("Seeded content test", () => {
  beforeEach(async () => {
    await clearDatabase();
    await createTestCategory({ slug: "dsa" });
    await createTestCategory({ slug: "system-design" });
  });

  afterAll(async () => {
    await clearDatabase();
    await prisma.$disconnect();
  });

  it("first run works as expected", async () => {
    const { userId } = await getAdminToken();
    const result = await seedStarterContent(tinyData, userId);

    expect(result).toEqual({
      questionsCreated: 2,
      resourcesCreated: 1,
    });

    const seededQuestions = await prisma.question.findMany({
      where: {
        prompt: { in: tinyData.questions.map((q) => q.prompt) },
      },
      include: {
        options: { orderBy: { position: "asc" } },
      },
    });

    expect(seededQuestions).toHaveLength(2);
    expect(seededQuestions[0]?.options).toHaveLength(4);
    expect(seededQuestions[1]?.options).toHaveLength(4);

    // 3. Resource exists with expected flags & owner
    const seededResource = await prisma.resource.findUnique({
      where: { slug: "big-o-cheatsheet-tiny" },
    });

    expect(seededResource).not.toBeNull();
    expect(seededResource?.isPublished).toBe(true);
    expect(seededResource?.createdById).toBe(userId);
  });

  it("creates nothing on a second run and leaves row counts unchanged", async () => {
    const { userId } = await getAdminToken();
    await seedStarterContent(tinyData, userId);

    const questionCountBefore = await prisma.question.count();
    const optionCountBefore = await prisma.option.count();
    const resourceCountBefore = await prisma.resource.count();

    const secondResult = await seedStarterContent(tinyData, userId);

    expect(secondResult).toEqual({
      questionsCreated: 0,
      resourcesCreated: 0,
    });

    expect(await prisma.question.count()).toBe(questionCountBefore);
    expect(await prisma.option.count()).toBe(optionCountBefore);
    expect(await prisma.resource.count()).toBe(resourceCountBefore);
  });

  it("leaves an edited question explanation intact when re-seeding", async () => {
    const { userId } = await getAdminToken();
    const targetPrompt = tinyData.questions[0].prompt;

    await seedStarterContent(tinyData, userId);

    const editedExplanation =
      "Manually edited explanation kept across re-seed.";

    await prisma.question.updateMany({
      where: {
        prompt: targetPrompt,
      },
      data: {
        explanation: editedExplanation,
      },
    });

    const reseedResult = await seedStarterContent(tinyData, userId);
    expect(reseedResult).toEqual({
      questionsCreated: 0,
      resourcesCreated: 0,
    });

    const updatedQuestion = await prisma.question.findFirst({
      where: {
        prompt: targetPrompt,
      },
    });

    expect(updatedQuestion?.explanation).toBe(editedExplanation);
  });

  it("throws when a question references an unknown categorySlug", async () => {
    const { userId } = await getAdminToken();
    const badData = cloneTinyData();
    badData.questions[1].categorySlug = "non-existent-category";

    await expect(seedStarterContent(badData, userId)).rejects.toThrow();
  });

  it("rejects a question with two correct options before anything is written", async () => {
    const { userId } = await getAdminToken();
    const questionCountBefore = await prisma.question.count();
    const optionCountBefore = await prisma.option.count();
    const resourceCountBefore = await prisma.resource.count();

    const invalidData = cloneTinyData();
    invalidData.questions[1].options[0].isCorrect = true;
    invalidData.questions[1].options[1].isCorrect = true;

    await expect(seedStarterContent(invalidData, userId)).rejects.toThrow();

    expect(await prisma.question.count()).toBe(questionCountBefore);
    expect(await prisma.option.count()).toBe(optionCountBefore);
    expect(await prisma.resource.count()).toBe(resourceCountBefore);
  });
});
