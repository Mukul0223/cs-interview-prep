import { expect, it, describe, beforeEach, afterAll } from "vitest";
import {
  clearDatabase,
  prisma,
  createTestCategory,
  createTestQuestion,
  loginTestUser,
} from "./helpers.js";
import request from "supertest";
import app from "../app.js";

describe("GET /category", () => {
  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("hides the inactive categories, orders by sortOrder, and counts only the active questions", async () => {
    const catTwo = await createTestCategory({
      slug: "cat-two",
      name: "Category Two",
      sortOrder: 2,
      isActive: true,
    });

    const catOne = await createTestCategory({
      slug: "cat-one",
      name: "Category One",
      sortOrder: 1,
      isActive: true,
    });

    const inactiveCat = await createTestCategory({
      slug: "inactive-cat",
      name: "Inactive Category",
      sortOrder: 0,
      isActive: false,
    });

    await createTestQuestion(catTwo.id, { isActive: true });
    await createTestQuestion(catTwo.id, { isActive: true });
    await createTestQuestion(catTwo.id, { isActive: false });

    await createTestQuestion(catOne.id, { isActive: true });
    await createTestQuestion(catOne.id, { isActive: false });

    await createTestQuestion(inactiveCat.id, { isActive: true });

    const res = await request(app).get("/api/v1/categories");

    expect(res.status).toBe(200);
    expect(res.body.categories).toHaveLength(2);

    expect(res.body.categories[0]).toMatchObject({
      id: catOne.id,
      slug: "cat-one",
      questionCount: 1,
    });

    expect(res.body.categories[1]).toMatchObject({
      id: catTwo.id,
      slug: "cat-two",
      questionCount: 2,
    });
  });

  it("admin view includes inactive categories (GET /admin/categories)", async () => {
    const activeCat = await createTestCategory({
      slug: "active-cat",
      name: "Active Category",
      sortOrder: 1,
      isActive: true,
    });

    const inactiveCat = await createTestCategory({
      slug: "inactive-cat",
      name: "Inactive Category",
      sortOrder: 2,
      isActive: false,
    });

    const { accessToken } = await loginTestUser(undefined, "ADMIN");
    const res = await request(app)
      .get("/api/v1/admin/categories/")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    const ids = res.body.category.map((c: { id: string }) => c.id);
    expect(ids).toContain(activeCat.id);
    expect(ids).toContain(inactiveCat.id);
  });

  it("returns 201 and the expected response shape", async () => {
    const { accessToken } = await loginTestUser(undefined, "ADMIN");
    const res = await request(app)
      .post("/api/v1/admin/categories")
      .send({
        slug: "operating-systems",
        name: "Operating Systems",
        description: "Processes, threads, scheduling, and memory",
        sortOrder: 3,
      })
      .set("Authorization", `Bearer ${accessToken}`);

    expect(res.status).toBe(201);
    const created = res.body.category;
    expect(created).toMatchObject({
      id: expect.any(String),
      slug: "operating-systems",
      name: "Operating Systems",
      description: "Processes, threads, scheduling, and memory",
      sortOrder: 3,
      isActive: true,
    });
  });

  it("returns 409 when slug already exists", async () => {
    await createTestCategory({ slug: "duplicate-slug" });

    const { accessToken } = await loginTestUser(undefined, "ADMIN");
    const res = await request(app)
      .post("/api/v1/admin/categories")
      .send({
        slug: "duplicate-slug",
        name: "Another Name",
        description: "Some description",
        sortOrder: 1,
      })
      .set("Authorization", `Bearer ${accessToken}`);

    expect(res.status).toBe(409);
  });

  it("returns 400 with field details for a bad slug or missing field", async () => {
    const { accessToken } = await loginTestUser(undefined, "ADMIN");
    const res = await request(app)
      .post("/api/v1/admin/categories")
      .send({
        slug: "Bad Slug With Spaces!",
        // missing `name` or `description` depending on your schema
      })
      .set("Authorization", `Bearer ${accessToken}`);

    expect(res.status).toBe(400);
    const payloadText = JSON.stringify(res.body);
    expect(payloadText).toMatch(/slug/i);
  });

  it("removes the category from the public list when isActive is set to false", async () => {
    const category = await createTestCategory({
      slug: "toggle-active",
      isActive: true,
    });

    const { accessToken } = await loginTestUser(undefined, "ADMIN");

    const patchRes = await request(app)
      .patch(`/api/v1/admin/categories/${category.id}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ isActive: false });

    expect(patchRes.status).toBe(200);

    const publicRes = await request(app).get("/api/v1/categories");
    const list = publicRes.body.category ?? publicRes.body.categories ?? [];
    expect(list.some((c: { id: string }) => c.id === category.id)).toBe(false);
  });

  it("returns 400 when body includes slug", async () => {
    const category = await createTestCategory({ slug: "locked-slug" });
    const { accessToken } = await loginTestUser(undefined, "ADMIN");

    const res = await request(app)
      .patch(`/api/v1/admin/categories/${category.id}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ slug: "changed-slug" });

    expect(res.status).toBe(400);
  });

  it("returns 400 when body is empty", async () => {
    const category = await createTestCategory();
    const { accessToken } = await loginTestUser(undefined, "ADMIN");

    const res = await request(app)
      .patch(`/api/v1/admin/categories/${category.id}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it("returns 404 for an unknown UUID", async () => {
    const unknownId = "00000000-0000-4000-8000-000000000000";
    const { accessToken } = await loginTestUser(undefined, "ADMIN");

    const res = await request(app)
      .patch(`/api/v1/admin/categories/${unknownId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ name: "Updated Name" });

    expect(res.status).toBe(404);
  });

  it("returns 400 for a non-UUID id", async () => {
    const { accessToken } = await loginTestUser(undefined, "ADMIN");

    const res = await request(app)
      .patch("/api/v1/admin/categories/not-a-uuid")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ name: "Updated Name" });

    expect(res.status).toBe(400);
  });
});
