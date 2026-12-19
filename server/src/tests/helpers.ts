import request, { type Response } from "supertest";
import { Role, Difficulty, ResourceKind } from "../generated/prisma/enums.js";
import { hashPassword } from "../lib/password.js";
import { prisma } from "../lib/prisma.js";
import app from "../app.js";
import { env } from "../config/env.js";

export async function clearDatabase() {
  await prisma.runAnswer.deleteMany();
  await prisma.quizRun.deleteMany();
  await prisma.option.deleteMany();
  await prisma.question.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.category.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
}

export async function createTestUser(
  overrides: {
    email?: string;
    password?: string;
    displayName?: string;
    role?: Role;
  } = {},
) {
  const plainPassword = overrides.password || "secure_Pass123";
  const passwordHash = await hashPassword(plainPassword);

  return prisma.user.create({
    data: {
      email: (overrides.email || "test@example.com").toLowerCase(),
      passwordHash,
      displayName: overrides.displayName || "Test User",
      role: overrides.role || "USER",
    },
  });
}

export function extractRefreshCookie(res: Response): string {
  const header = res.headers["set-cookie"];
  const list = Array.isArray(header) ? header : header ? [header] : [];
  const line = list.find((c: string) => c.startsWith("refresh_token="));
  const match = line?.match(/refresh_token=([^;]+)/);
  if (!match?.[1]) throw new Error("refresh_token cookie not found");
  return match[1];
}

export async function loginTestUser(
  credentials = {
    email: "test1@example.com",
    password: "password12345",
  },
  role?: Role,
) {
  const user = await createTestUser({
    email: credentials.email,
    password: credentials.password,
    displayName: "Test1",
    role,
  });

  const response = await request(app)
    .post("/api/v1/auth/login")
    .send(credentials)
    .set("Origin", env.CORS_ORIGIN);

  return {
    rawToken: extractRefreshCookie(response),
    userId: user.id,
    accessToken: response.body.accessToken,
  };
}

let adminTestCounter = 0;
export async function getAdminToken() {
  adminTestCounter += 1;

  const { accessToken, userId } = await loginTestUser(
    {
      email: `admin-test-${adminTestCounter}@example.com`,
      password: "password12345",
    },
    "ADMIN",
  );

  return { accessToken, userId };
}

export function postRefresh(
  rawToken?: string,
  origin: string | null = env.CORS_ORIGIN,
) {
  const req = request(app).post("/api/v1/auth/refresh");
  if (rawToken !== undefined) req.set("Cookie", `refresh_token=${rawToken}`);
  if (origin !== null) req.set("Origin", origin);
  return req;
}

export function postLogout(
  rawToken?: string,
  origin: string | null = env.CORS_ORIGIN,
) {
  const req = request(app).post("/api/v1/auth/logout");
  if (rawToken !== undefined) req.set("Cookie", `refresh_token=${rawToken}`);
  if (origin !== null) req.set("Origin", origin);
  return req;
}

let categoryCounter = 0;
export async function createTestCategory(
  overrides: {
    slug?: string;
    name?: string;
    description?: string;
    sortOrder?: number;
    isActive?: boolean;
  } = {},
) {
  categoryCounter += 1;
  return prisma.category.create({
    data: {
      slug: overrides.slug ?? `test-category-${categoryCounter}`,
      name: overrides.name ?? `Test category ${categoryCounter}`,
      description: overrides.description ?? `Test category description`,
      sortOrder: overrides.sortOrder ?? 0,
      isActive: overrides.isActive ?? true,
    },
  });
}

let questionCounter = 0;

export async function createTestQuestion(
  categoryId: string,
  overrides: {
    prompt?: string;
    explanation?: string;
    difficulty?: Difficulty;
    isActive?: boolean;
    optionCount?: number;
    options?: Array<{ text: string; isCorrect: boolean; position?: number }>;
  } = {},
) {
  questionCounter += 1;

  const rawOptions =
    overrides.options ??
    (overrides.optionCount !== undefined
      ? Array.from(
          { length: Math.max(0, Math.floor(overrides.optionCount)) },
          (_, index) => ({
            text: `Option ${index + 1}`,
            isCorrect: index === 0,
            position: index,
          }),
        )
      : [
          { text: "Option A", isCorrect: true, position: 0 },
          { text: "Option B", isCorrect: false, position: 1 },
        ]);

  const optionsData = rawOptions.map((opt, index) => ({
    text: opt.text,
    isCorrect: opt.isCorrect,
    position: opt.position ?? index,
  }));

  return prisma.question.create({
    data: {
      categoryId,
      prompt: overrides.prompt ?? `Test question ${questionCounter}?`,
      explanation: overrides.explanation ?? `Explanation ${questionCounter}`,
      difficulty: overrides.difficulty ?? "MEDIUM",
      isActive: overrides.isActive ?? true,
      options: {
        create: optionsData,
      },
    },
    include: {
      options: {
        orderBy: { position: "asc" },
      },
    },
  });
}

let resourceCount = 0;
export async function createTestResource(
  authorId: string,
  overrides: {
    categoryId?: string | null;
    slug?: string;
    title?: string;
    kind?: ResourceKind;
    isPublished?: boolean;
    bodyMarkdown?: string;
  } = {},
) {
  resourceCount += 1;
  return prisma.resource.create({
    data: {
      categoryId: overrides.categoryId,
      slug: overrides.slug ?? `test-slug-${resourceCount}`,
      title: overrides.title ?? `test-title-${resourceCount}`,
      kind: overrides.kind ?? "NOTE",
      isPublished: overrides.isPublished ?? true,
      bodyMarkdown:
        overrides.bodyMarkdown ?? `test-bodyMarkdown-${resourceCount}`,
      createdById: authorId,
    },
  });
}

export async function createTestCategoryWithQuestions({
  active = 0,
  inactive = 0,
}: {
  active?: number;
  inactive?: number;
} = {}) {
  const category = await createTestCategory();

  const makeOptions = () => [
    { text: "Option A", isCorrect: true, position: 0 },
    { text: "Option B", isCorrect: false, position: 1 },
    { text: "Option C", isCorrect: false, position: 2 },
    { text: "Option D", isCorrect: false, position: 3 },
  ];

  const activeQuestions = [];
  for (let i = 0; i < active; i++) {
    const q = await createTestQuestion(category.id, {
      isActive: true,
      options: makeOptions(),
    });
    activeQuestions.push(q);
  }

  const inactiveQuestions = [];
  for (let i = 0; i < inactive; i++) {
    const q = await createTestQuestion(category.id, {
      isActive: false,
      options: makeOptions(),
    });
    inactiveQuestions.push(q);
  }

  return { category, activeQuestions, inactiveQuestions };
}

export { prisma };
