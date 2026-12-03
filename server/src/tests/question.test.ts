import crypto from "node:crypto";
import { expect, it, describe, beforeEach, afterAll } from "vitest";
import {
  clearDatabase,
  prisma,
  createTestCategory,
  createTestQuestion,
  loginTestUser,
  getAdminToken,
} from "./helpers.js";
import request from "supertest";
import app from "../app.js";

const ADMIN_QUESTIONS_URL = "/api/v1/admin/questions";
const CATEGORIES_URL = "/api/v1/categories";

function buildValidQuestionPayload(
  categoryId: string,
  overrides: Record<string, unknown> = {},
) {
  return {
    categoryId,
    prompt: "What is the capital of France?",
    explanation: "Paris is the capital and most populous city of France.",
    options: [
      { text: "Paris", isCorrect: true },
      { text: "Lyon", isCorrect: false },
      { text: "Marseille", isCorrect: false },
      { text: "Nice", isCorrect: false },
    ],
    ...overrides,
  };
}

describe("Admin Questions API", () => {
  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await clearDatabase();
    await prisma.$disconnect();
  });

  describe("POST /admin/questions (Create)", () => {
    it("returns 201 with options ordered position 0..n-1, exactly one isCorrect, and difficulty defaulting to MEDIUM", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();
      const payload = buildValidQuestionPayload(category.id);
      delete (payload as { difficulty?: unknown }).difficulty;

      const res = await request(app)
        .post(ADMIN_QUESTIONS_URL)
        .set("Authorization", `Bearer ${accessToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      const createdQuestion = res.body.question;
      expect(createdQuestion.difficulty).toBe("MEDIUM");
      expect(createdQuestion.options).toHaveLength(payload.options.length);

      createdQuestion.options.forEach(
        (opt: { position: number; isCorrect: boolean }, idx: number) => {
          expect(opt.position).toBe(idx);
        },
      );

      const correctCount = createdQuestion.options.filter(
        (opt: { isCorrect: boolean }) => opt.isCorrect,
      ).length;
      expect(correctCount).toBe(1);

      const dbQuestion = await prisma.question.findUnique({
        where: { id: createdQuestion.id },
        include: { options: { orderBy: { position: "asc" } } },
      });

      expect(dbQuestion).not.toBeNull();
      expect(dbQuestion!.options).toHaveLength(payload.options.length);
      expect(
        dbQuestion!.options.map((o) => ({
          text: o.text,
          isCorrect: o.isCorrect,
          position: o.position,
        })),
      ).toEqual(
        payload.options.map((o, idx) => ({
          text: o.text,
          isCorrect: o.isCorrect,
          position: idx,
        })),
      );
    });

    it.each([
      {
        name: "1 option",
        mutate: (body: Record<string, unknown>) => {
          body.options = [{ text: "Only one", isCorrect: true }];
        },
        expectedField: "options",
      },
      {
        name: "7 options",
        mutate: (body: Record<string, unknown>) => {
          body.options = Array.from({ length: 7 }, (_, i) => ({
            text: `Opt ${i + 1}`,
            isCorrect: i === 0,
          }));
        },
        expectedField: "options",
      },
      {
        name: "zero correct options",
        mutate: (body: Record<string, unknown>) => {
          body.options = [
            { text: "A", isCorrect: false },
            { text: "B", isCorrect: false },
          ];
        },
        expectedField: "options",
      },
      {
        name: "two correct options",
        mutate: (body: Record<string, unknown>) => {
          body.options = [
            { text: "A", isCorrect: true },
            { text: "B", isCorrect: true },
          ];
        },
        expectedField: "options",
      },
      {
        name: "empty option text",
        mutate: (body: Record<string, unknown>) => {
          body.options = [
            { text: "   ", isCorrect: true },
            { text: "Valid", isCorrect: false },
          ];
        },
        expectedField: "options.0.text",
      },
      {
        name: "duplicate option texts",
        mutate: (body: Record<string, unknown>) => {
          body.options = [
            { text: "Same", isCorrect: true },
            { text: "Same", isCorrect: false },
          ];
        },
        expectedField: "options",
      },
      {
        name: "missing explanation",
        mutate: (body: Record<string, unknown>) => {
          delete body.explanation;
        },
        expectedField: "explanation",
      },
      {
        name: "unknown extra field role",
        mutate: (body: Record<string, unknown>) => {
          body.role = "x";
        },
        expectedField: "role",
      },
      {
        name: "categoryId that is not a UUID",
        mutate: (body: Record<string, unknown>) => {
          body.categoryId = "not-a-uuid";
        },
        expectedField: "categoryId",
      },
      {
        name: "valid UUID categoryId that does not exist",
        mutate: (body: Record<string, unknown>) => {
          body.categoryId = crypto.randomUUID();
        },
        expectedField: "categoryId",
      },
    ])(
      "returns 400 with field '$expectedField' for $name",
      async ({ mutate, expectedField }) => {
        const { accessToken } = await getAdminToken();
        const category = await createTestCategory();
        const payload = buildValidQuestionPayload(category.id);
        mutate(payload);

        const res = await request(app)
          .post(ADMIN_QUESTIONS_URL)
          .set("Authorization", `Bearer ${accessToken}`)
          .send(payload);

        expect(res.status).toBe(400);
        const details: Array<{ field?: string; message?: string }> =
          res.body?.error?.details ?? [];

        expect(details.map((d) => d.field)).toContain(expectedField);
      },
    );
  });

  describe("GET /admin/questions (List)", () => {
    it("returns 20 on page 1 and 1 on page 2 when there are 21 questions, with total: 21", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();

      for (let i = 0; i < 21; i++) {
        await createTestQuestion(category.id, { prompt: `Question ${i + 1}?` });
      }

      const page1 = await request(app)
        .get(`${ADMIN_QUESTIONS_URL}?page=1`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(page1.status).toBe(200);
      expect(page1.body.total).toBe(21);
      expect(
        page1.body.items ?? page1.body.questions ?? page1.body.data,
      ).toHaveLength(20);

      const page2 = await request(app)
        .get(`${ADMIN_QUESTIONS_URL}?page=2`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(page2.status).toBe(200);
      expect(page2.body.total).toBe(21);
      expect(
        page2.body.items ?? page2.body.questions ?? page2.body.data,
      ).toHaveLength(1);
    });

    it("filters questions by category slug", async () => {
      const { accessToken } = await getAdminToken();
      const catA = await createTestCategory({
        name: "Science",
        slug: "science",
      });
      const catB = await createTestCategory({
        name: "History",
        slug: "history",
      });

      await createTestQuestion(catA.id, { prompt: "Science Q1?" });
      await createTestQuestion(catB.id, { prompt: "History Q1?" });

      const res = await request(app)
        .get(`${ADMIN_QUESTIONS_URL}?category=science`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      const items: Array<{ prompt: string }> =
        res.body.items ?? res.body.questions ?? res.body.data;
      expect(items).toHaveLength(1);
      expect(items[0].prompt).toBe("Science Q1?");
    });

    it("returns only inactive questions when isActive=false", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();

      await createTestQuestion(category.id, {
        isActive: true,
        prompt: "Active Q",
      });
      await createTestQuestion(category.id, {
        isActive: false,
        prompt: "Inactive Q",
      });

      const res = await request(app)
        .get(`${ADMIN_QUESTIONS_URL}?isActive=false`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      const items: Array<{ prompt: string; isActive: boolean }> =
        res.body.items ?? res.body.questions ?? res.body.data;
      expect(items).toHaveLength(1);
      expect(items[0].prompt).toBe("Inactive Q");
      expect(items[0].isActive).toBe(false);
    });

    it("returns 400 for isActive=maybe", async () => {
      const { accessToken } = await getAdminToken();

      const res = await request(app)
        .get(`${ADMIN_QUESTIONS_URL}?isActive=maybe`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(400);
    });

    it("includes isCorrect on returned options", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();
      await createTestQuestion(category.id);

      const res = await request(app)
        .get(ADMIN_QUESTIONS_URL)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      const items: Array<{ options: Array<{ isCorrect?: boolean }> }> =
        res.body.items ?? res.body.questions ?? res.body.data;
      expect(items.length).toBeGreaterThan(0);
      for (const opt of items[0].options) {
        expect(typeof opt.isCorrect).toBe("boolean");
      }
    });
  });

  describe("PATCH /admin/questions/:id (Update)", () => {
    it("keeps the same option ids when changing only prompt", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();
      const question = await createTestQuestion(category.id, {
        optionCount: 3,
      });
      const originalIds = question.options.map((o) => o.id);

      const res = await request(app)
        .patch(`${ADMIN_QUESTIONS_URL}/${question.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ prompt: "Updated prompt only?" });

      expect(res.status).toBe(200);
      const updated = res.body.question;
      expect(updated.prompt).toBe("Updated prompt only?");
      expect(updated.options.map((o: { id: string }) => o.id)).toEqual(
        originalIds,
      );
    });

    it("keeps the first three option ids and deletes the last when going from 4 to 3 options", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();
      const question = await createTestQuestion(category.id, {
        optionCount: 4,
      });
      const firstThreeIds = question.options.slice(0, 3).map((o) => o.id);
      const fourthId = question.options[3].id;

      const res = await request(app)
        .patch(`${ADMIN_QUESTIONS_URL}/${question.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          options: [
            { text: "One", isCorrect: true },
            { text: "Two", isCorrect: false },
            { text: "Three", isCorrect: false },
          ],
        });

      expect(res.status).toBe(200);
      const updated = res.body.question;
      expect(updated.options).toHaveLength(3);
      expect(updated.options.map((o: { id: string }) => o.id)).toEqual(
        firstThreeIds,
      );

      const deletedOption = await prisma.option.findUnique({
        where: { id: fourthId },
      });
      expect(deletedOption).toBeNull();
    });

    it("keeps the first three option ids and adds two when going from 3 to 5 options", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();
      const question = await createTestQuestion(category.id, {
        optionCount: 3,
      });
      const firstThreeIds = question.options.map((o) => o.id);

      const res = await request(app)
        .patch(`${ADMIN_QUESTIONS_URL}/${question.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          options: [
            { text: "Opt 1", isCorrect: true },
            { text: "Opt 2", isCorrect: false },
            { text: "Opt 3", isCorrect: false },
            { text: "Opt 4", isCorrect: false },
            { text: "Opt 5", isCorrect: false },
          ],
        });

      expect(res.status).toBe(200);
      const updated = res.body.question;
      expect(updated.options).toHaveLength(5);
      expect(
        updated.options.slice(0, 3).map((o: { id: string }) => o.id),
      ).toEqual(firstThreeIds);
    });

    it("allows flipping which option is correct", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();
      const question = await createTestQuestion(category.id, {
        options: [
          { text: "First", isCorrect: true, position: 0 },
          { text: "Second", isCorrect: false, position: 1 },
        ],
      });

      const res = await request(app)
        .patch(`${ADMIN_QUESTIONS_URL}/${question.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          options: [
            { text: "First", isCorrect: false },
            { text: "Second", isCorrect: true },
          ],
        });

      expect(res.status).toBe(200);
      const updated = res.body.question;
      expect(updated.options[0].isCorrect).toBe(false);
      expect(updated.options[1].isCorrect).toBe(true);
    });

    it("returns 400 when two options are marked correct", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();
      const question = await createTestQuestion(category.id, {
        optionCount: 3,
      });

      const res = await request(app)
        .patch(`${ADMIN_QUESTIONS_URL}/${question.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          options: [
            { text: "A", isCorrect: true },
            { text: "B", isCorrect: true },
            { text: "C", isCorrect: false },
          ],
        });

      expect(res.status).toBe(400);
    });

    it("returns 400 for an empty body", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();
      const question = await createTestQuestion(category.id);

      const res = await request(app)
        .patch(`${ADMIN_QUESTIONS_URL}/${question.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({});

      expect(res.status).toBe(400);
    });

    it("returns 404 for an unknown UUID id", async () => {
      const { accessToken } = await getAdminToken();

      const res = await request(app)
        .patch(`${ADMIN_QUESTIONS_URL}/${crypto.randomUUID()}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ prompt: "New prompt" });

      expect(res.status).toBe(404);
    });

    it("returns 400 for a non-UUID id", async () => {
      const { accessToken } = await getAdminToken();

      const res = await request(app)
        .patch(`${ADMIN_QUESTIONS_URL}/not-a-uuid`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ prompt: "New prompt" });

      expect(res.status).toBe(400);
    });
  });

  describe("Data Integrity", () => {
    it("returns 409 QUESTION_HAS_ANSWERS and leaves options unchanged when shrinking options referenced by a RunAnswer", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory();
      const question = await createTestQuestion(category.id, {
        optionCount: 3,
      });
      const lastOption = question.options[question.options.length - 1];
      const beforeOptions = question.options.map((o) => ({
        id: o.id,
        text: o.text,
        isCorrect: o.isCorrect,
        position: o.position,
      }));

      const { userId } = await loginTestUser(
        { email: "player@example.com", password: "password12345" },
        "USER",
      );

      const quizRun = await prisma.quizRun.create({
        data: {
          userId,
          categoryId: category.id,
        },
      });

      await prisma.runAnswer.create({
        data: {
          runId: quizRun.id,
          questionId: question.id,
          optionId: lastOption.id,
          isCorrect: lastOption.isCorrect,
        },
      });

      const res = await request(app)
        .patch(`${ADMIN_QUESTIONS_URL}/${question.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          options: [
            { text: "Option 1", isCorrect: true },
            { text: "Option 2", isCorrect: false },
          ],
        });

      expect(res.status).toBe(409);
      expect(res.body?.error?.code ?? res.body?.code).toBe(
        "QUESTION_HAS_ANSWERS",
      );

      const afterQuestion = await prisma.question.findUnique({
        where: { id: question.id },
        include: { options: { orderBy: { position: "asc" } } },
      });

      expect(
        afterQuestion!.options.map((o) => ({
          id: o.id,
          text: o.text,
          isCorrect: o.isCorrect,
          position: o.position,
        })),
      ).toEqual(beforeOptions);
    });
  });

  describe("DELETE /admin/questions/:id (Soft Delete)", () => {
    it("returns 204, keeps row with isActive: false, drops active question count for the category, returns 404 for unknown id, and returns 204 on second delete", async () => {
      const { accessToken } = await getAdminToken();
      const category = await createTestCategory({ slug: "science" });
      const question = await createTestQuestion(category.id, {
        isActive: true,
      });

      const beforeCategoriesRes = await request(app).get(CATEGORIES_URL);
      expect(beforeCategoriesRes.status).toBe(200);
      const beforeCategories: Array<{ id: string; questionCount: number }> =
        beforeCategoriesRes.body.categories ??
        beforeCategoriesRes.body.items ??
        beforeCategoriesRes.body;
      const beforeCategory = beforeCategories.find((c) => c.id === category.id);
      expect(beforeCategory?.questionCount).toBe(1);

      const del1 = await request(app)
        .delete(`${ADMIN_QUESTIONS_URL}/${question.id}`)
        .set("Authorization", `Bearer ${accessToken}`);
      expect(del1.status).toBe(204);

      const dbRow = await prisma.question.findUnique({
        where: { id: question.id },
      });
      expect(dbRow).not.toBeNull();
      expect(dbRow!.isActive).toBe(false);

      const afterCategoriesRes = await request(app).get(CATEGORIES_URL);
      expect(afterCategoriesRes.status).toBe(200);
      const afterCategories: Array<{ id: string; questionCount: number }> =
        afterCategoriesRes.body.categories ??
        afterCategoriesRes.body.items ??
        afterCategoriesRes.body;
      const afterCategory = afterCategories.find((c) => c.id === category.id);
      expect(afterCategory?.questionCount).toBe(0);

      const unknownRes = await request(app)
        .delete(`${ADMIN_QUESTIONS_URL}/${crypto.randomUUID()}`)
        .set("Authorization", `Bearer ${accessToken}`);
      expect(unknownRes.status).toBe(404);

      const del2 = await request(app)
        .delete(`${ADMIN_QUESTIONS_URL}/${question.id}`)
        .set("Authorization", `Bearer ${accessToken}`);
      expect(del2.status).toBe(204);
    });
  });

  describe("Authorization", () => {
    it.each(["GET", "POST"] as const)(
      "returns 401 for anonymous caller and 403 for USER role on %s /admin/questions",
      async (method) => {
        const category = await createTestCategory();
        const { accessToken: userToken } = await loginTestUser(
          { email: "standard-user@example.com", password: "password12345" },
          "USER",
        );

        const anonReq =
          method === "GET"
            ? request(app).get(ADMIN_QUESTIONS_URL)
            : request(app)
                .post(ADMIN_QUESTIONS_URL)
                .send(buildValidQuestionPayload(category.id));

        const anonRes = await anonReq;
        expect(anonRes.status).toBe(401);

        const userReq =
          method === "GET"
            ? request(app)
                .get(ADMIN_QUESTIONS_URL)
                .set("Authorization", `Bearer ${userToken}`)
            : request(app)
                .post(ADMIN_QUESTIONS_URL)
                .set("Authorization", `Bearer ${userToken}`)
                .send(buildValidQuestionPayload(category.id));

        const userRes = await userReq;
        expect(userRes.status).toBe(403);
      },
    );
  });
});
