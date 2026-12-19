import request from "supertest";
import app from "../app.js";
import { describe, it, beforeEach, afterAll, expect } from "vitest";
import {
  clearDatabase,
  createTestCategoryWithQuestions,
  loginTestUser,
  prisma,
} from "./helpers.js";

const PUBLIC_URL = "/api/v1/runs";

describe("Runs API Test", () => {
  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await clearDatabase();
    await prisma.$disconnect();
  });

  it("Starting a run returns 201 with run and player-safe question", async () => {
    const { category } = await createTestCategoryWithQuestions({ active: 2 });
    const { accessToken } = await loginTestUser();

    const res = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ categoryId: category.id });

    expect(res.status).toBe(201);

    expect(res.body.run).toMatchObject({
      status: "IN_PROGRESS",
      score: 0,
    });
    expect(typeof res.body.run.id).toBe("string");

    // Check question shape
    const { question } = res.body;
    expect(typeof question.id).toBe("string");
    expect(typeof question.prompt).toBe("string");
    expect(question.difficulty).toBeDefined();
    expect(question.options).toHaveLength(4);

    // Each option must have ONLY id and text
    for (const option of question.options) {
      expect(Object.keys(option).sort()).toEqual(["id", "text"]);
    }
  });

  it("Response has no secrets to expose", async () => {
    const { category } = await createTestCategoryWithQuestions({ active: 2 });
    const { accessToken } = await loginTestUser();

    const res = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ categoryId: category.id });

    expect(res.status).toBe(201);
    expect(JSON.stringify(res.body)).not.toMatch(/isCorrect|explanation/);
  });

  it("creates a QuizRun in the database matching the response", async () => {
    const { category } = await createTestCategoryWithQuestions({ active: 2 });
    const { userId, accessToken } = await loginTestUser();

    const res = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ categoryId: category.id });

    expect(res.status).toBe(201);

    const dbRun = await prisma.quizRun.findUnique({
      where: { id: res.body.run.id },
    });

    expect(dbRun).not.toBeNull();
    expect(dbRun?.userId).toBe(userId);
    expect(dbRun?.categoryId).toBe(category.id);
    expect(dbRun?.score).toBe(0);
    expect(dbRun?.currentQuestionId).toBe(res.body.question.id);
  });

  it("always picks an active question from the category", async () => {
    const { category, activeQuestions } = await createTestCategoryWithQuestions(
      { active: 1, inactive: 3 },
    );
    const { accessToken } = await loginTestUser();

    for (let i = 0; i < 10; i++) {
      const res = await request(app)
        .post(PUBLIC_URL)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ categoryId: category.id });

      expect(res.status).toBe(201);
      expect(res.body.question.id).toBe(activeQuestions[0].id);
    }
  });

  it("abandons only the previous in-progress run for the same user and category", async () => {
    const { category: catA } = await createTestCategoryWithQuestions({
      active: 2,
    });
    const { category: catB } = await createTestCategoryWithQuestions({
      active: 2,
    });

    const player1 = await loginTestUser();
    const player2 = await loginTestUser({
      email: "player2@example.com",
      password: "password12345",
    });
    // 1. Player 1 starts a run in Category A (will be abandoned)
    const oldRunRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${player1.accessToken}`)
      .send({ categoryId: catA.id });

    // 2. Player 1 starts a run in Category B (must stay untouched)
    const otherCatRunRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${player1.accessToken}`)
      .send({ categoryId: catB.id });

    // 3. Player 2 starts a run in Category A (must stay untouched)
    const otherPlayerRunRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${player2.accessToken}`)
      .send({ categoryId: catA.id });

    // 4. Player 1 starts a NEW run in Category A
    const newRunRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${player1.accessToken}`)
      .send({ categoryId: catA.id });

    expect(newRunRes.status).toBe(201);

    const [oldRun, otherCatRun, otherPlayerRun, newRun] = await Promise.all([
      prisma.quizRun.findUnique({ where: { id: oldRunRes.body.run.id } }),
      prisma.quizRun.findUnique({ where: { id: otherCatRunRes.body.run.id } }),
      prisma.quizRun.findUnique({
        where: { id: otherPlayerRunRes.body.run.id },
      }),
      prisma.quizRun.findUnique({ where: { id: newRunRes.body.run.id } }),
    ]);

    expect(oldRun?.status).toBe("ABANDONED");
    expect(oldRun?.endedAt).not.toBeNull();
    expect(newRun?.status).toBe("IN_PROGRESS");

    expect(otherCatRun?.status).toBe("IN_PROGRESS");
    expect(otherCatRun?.endedAt).toBeNull();
    expect(otherPlayerRun?.status).toBe("IN_PROGRESS");
    expect(otherPlayerRun?.endedAt).toBeNull();
  });

  it("returns 409 NO_ACTIVE_QUESTIONS and leaves an existing run untouched", async () => {
    const { category, activeQuestions } = await createTestCategoryWithQuestions(
      { active: 1 },
    );
    const { accessToken } = await loginTestUser();

    // Start a valid run first
    const firstRunRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ categoryId: category.id });

    // Deactivate the only question in the category
    await prisma.question.update({
      where: { id: activeQuestions[0].id },
      data: { isActive: false },
    });

    // Try starting again
    const res = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ categoryId: category.id });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("NO_ACTIVE_QUESTIONS");

    // Existing run must still be IN_PROGRESS
    const existingRun = await prisma.quizRun.findUnique({
      where: { id: firstRunRes.body.run.id },
    });
    expect(existingRun?.status).toBe("IN_PROGRESS");
    expect(existingRun?.endedAt).toBeNull();
  });

  it("returns 404 for an unknown or inactive category", async () => {
    const { accessToken } = await loginTestUser();
    const unknownId = "00000000-0000-4000-8000-000000000000";

    const unknownRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ categoryId: unknownId });
    expect(unknownRes.status).toBe(404);

    const { category } = await createTestCategoryWithQuestions({ active: 1 });
    await prisma.category.update({
      where: { id: category.id },
      data: { isActive: false },
    });

    const inactiveRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ categoryId: category.id });
    expect(inactiveRes.status).toBe(404);
  });

  it("returns 400 for missing, invalid, or extra fields", async () => {
    const { category } = await createTestCategoryWithQuestions({ active: 1 });
    const { accessToken } = await loginTestUser();

    // Missing categoryId
    const missingRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({});
    expect(missingRes.status).toBe(400);
    expect(
      missingRes.body.error.details.map((d: { field: string }) => d.field),
    ).toContain("categoryId");

    // Non-UUID categoryId
    const invalidRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ categoryId: "not-a-uuid" });
    expect(invalidRes.status).toBe(400);
    expect(
      invalidRes.body.error.details.map((d: { field: string }) => d.field),
    ).toContain("categoryId");

    // Extra field
    const extraRes = await request(app)
      .post(PUBLIC_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ categoryId: category.id, extra: true });
    expect(extraRes.status).toBe(400);
  });

  it("returns 401 when no token is provided", async () => {
    const { category } = await createTestCategoryWithQuestions({ active: 1 });

    const res = await request(app)
      .post(PUBLIC_URL)
      .send({ categoryId: category.id });

    expect(res.status).toBe(401);
  });
});
