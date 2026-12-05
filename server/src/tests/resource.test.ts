import request from "supertest";
import app from "../app.js";
import { expect, it, beforeEach, afterAll, describe } from "vitest";
import {
  clearDatabase,
  loginTestUser,
  getAdminToken,
  createTestCategory,
  createTestResource,
  prisma,
} from "./helpers.js";

const ADMIN_URL = "/api/v1/admin/resources";
const PUBLIC_URL = "/api/v1/resources";

describe("Resource API Test", () => {
  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await clearDatabase();
    await prisma.$disconnect();
  });

  it("Hides unpublished resources in public url", async () => {
    const { userId } = await getAdminToken();
    const category = await createTestCategory();

    const publishedResource = await createTestResource(userId, {
      categoryId: category.id,
      isPublished: true,
    });
    const draftResource = await createTestResource(userId, {
      categoryId: category.id,
      isPublished: false,
    });

    const res = await request(app).get(PUBLIC_URL);
    expect(res.status).toBe(200);

    const ids = res.body.resources.map((r: { id: string }) => r.id);
    expect(ids).toContain(publishedResource.id);
    expect(ids).not.toContain(draftResource.id);
  });

  it("filters published resources by kind", async () => {
    const { userId } = await getAdminToken();
    const category = await createTestCategory();

    const noteResource = await createTestResource(userId, {
      categoryId: category.id,
      kind: "NOTE",
      isPublished: true,
    });
    const cheatsheetResource = await createTestResource(userId, {
      categoryId: category.id,
      kind: "CHEATSHEET",
      isPublished: true,
    });
    await createTestResource(userId, {
      categoryId: category.id,
      kind: "CHEATSHEET",
      isPublished: false,
    });

    const res = await request(app)
      .get(PUBLIC_URL)
      .query({ kind: "CHEATSHEET" });

    expect(res.status).toBe(200);

    const ids = res.body.resources.map((r: { id: string }) => r.id);
    expect(ids).toContain(cheatsheetResource.id);
    expect(ids).not.toContain(noteResource.id);

    for (const item of res.body.resources as Array<{ kind: string }>) {
      expect(item.kind).toBe("CHEATSHEET");
    }
  });

  it("filters published resources by category slug", async () => {
    const { userId } = await getAdminToken();
    const sqlCategory = await createTestCategory({
      name: "SQL",
      slug: "sql-test",
    });
    const gitCategory = await createTestCategory({
      name: "Git",
      slug: "git-test",
    });

    const sqlResource = await createTestResource(userId, {
      categoryId: sqlCategory.id,
      isPublished: true,
    });
    const gitResource = await createTestResource(userId, {
      categoryId: gitCategory.id,
      isPublished: true,
    });
    await createTestResource(userId, {
      categoryId: sqlCategory.id,
      isPublished: false,
    });

    const res = await request(app)
      .get(PUBLIC_URL)
      .query({ category: sqlCategory.slug });

    expect(res.status).toBe(200);

    const ids = res.body.resources.map((r: { id: string }) => r.id);
    expect(ids).toContain(sqlResource.id);
    expect(ids).not.toContain(gitResource.id);

    for (const item of res.body.resources as Array<{
      categorySlug: string | null;
    }>) {
      expect(item.categorySlug).toBe(sqlCategory.slug);
    }
  });

  it("returns categorySlug: null for an uncategorized resource", async () => {
    const { userId } = await getAdminToken();

    const uncategorized = await createTestResource(userId, {
      categoryId: null,
      isPublished: true,
    });

    const res = await request(app).get(PUBLIC_URL);
    expect(res.status).toBe(200);

    const found = (
      res.body.resources as Array<{ id: string; categorySlug: string | null }>
    ).find((r) => r.id === uncategorized.id);

    expect(found).toBeDefined();
    expect(found?.categorySlug).toBeNull();
  });

  it("returns summary objects without bodyMarkdown", async () => {
    const { userId } = await getAdminToken();
    const category = await createTestCategory();

    await createTestResource(userId, {
      categoryId: category.id,
      isPublished: true,
      bodyMarkdown: "# Full markdown content that should not be in list",
    });

    const res = await request(app).get(PUBLIC_URL);
    expect(res.status).toBe(200);
    expect(res.body.resources.length).toBeGreaterThan(0);

    for (const item of res.body.resources as Array<Record<string, unknown>>) {
      expect(item).not.toHaveProperty("bodyMarkdown");
    }
  });

  it("creates a resource with a 30,000-character bodyMarkdown and returns 201", async () => {
    const { accessToken, userId } = await getAdminToken();
    const category = await createTestCategory();
    const bodyMarkdown = "a".repeat(30000);

    const helperResource = await createTestResource(userId, {
      categoryId: category.id,
      slug: "helper-large-body-resource",
      bodyMarkdown,
    });
    expect(helperResource.bodyMarkdown).toHaveLength(30000);

    const res = await request(app)
      .post(ADMIN_URL)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        slug: "posted-large-body-resource",
        title: "Posted Large Body Resource",
        kind: "CHEATSHEET",
        categoryId: category.id,
        bodyMarkdown,
      });

    expect(res.status).toBe(201);
    expect(res.body.resource.bodyMarkdown).toHaveLength(30000);

    const stored = await prisma.resource.findUnique({
      where: { slug: "posted-large-body-resource" },
    });

    expect(stored).not.toBeNull();
    expect(stored?.bodyMarkdown).toHaveLength(30000);
  });

  describe("GET /api/v1/resources/:slug (Public Read)", () => {
    it("returns 200 with bodyMarkdown for a published resource", async () => {
      const { userId } = await getAdminToken();
      const category = await createTestCategory({
        name: "Prisma",
        slug: "prisma-read",
      });

      const published = await createTestResource(userId, {
        categoryId: category.id,
        slug: "published-prisma-guide",
        title: "Prisma Guide",
        kind: "CHEATSHEET",
        bodyMarkdown: "# Prisma Relations\n\nUse `include` or `select`.",
        isPublished: true,
      });

      const res = await request(app).get(`${PUBLIC_URL}/${published.slug}`);

      expect(res.status).toBe(200);
      expect(res.body.resource).toBeDefined();
      expect(res.body.resource.id).toBe(published.id);
      expect(res.body.resource.slug).toBe(published.slug);
      expect(res.body.resource.bodyMarkdown).toBe(
        "# Prisma Relations\n\nUse `include` or `select`.",
      );
      expect(res.body.resource.categorySlug).toBe(category.slug);
    });

    it("returns identical 404 responses for an unpublished slug and a non-existent slug", async () => {
      const { userId } = await getAdminToken();
      const category = await createTestCategory();

      const draft = await createTestResource(userId, {
        categoryId: category.id,
        slug: "hidden-draft-resource",
        isPublished: false,
      });

      const draftRes = await request(app).get(`${PUBLIC_URL}/${draft.slug}`);
      const missingRes = await request(app).get(
        `${PUBLIC_URL}/slug-that-does-not-exist`,
      );

      expect(draftRes.status).toBe(404);
      expect(missingRes.status).toBe(404);
      expect(draftRes.body).toEqual(missingRes.body);
    });
  });

  describe("GET /api/v1/admin/resources (Admin List)", () => {
    it("includes unpublished resources and bodyMarkdown", async () => {
      const { accessToken, userId } = await getAdminToken();
      const category = await createTestCategory({
        name: "Admin List Cat",
        slug: "admin-list-cat",
      });

      const published = await createTestResource(userId, {
        categoryId: category.id,
        slug: "admin-published-res",
        isPublished: true,
        bodyMarkdown: "# Published Markdown",
      });

      const draft = await createTestResource(userId, {
        categoryId: category.id,
        slug: "admin-draft-res",
        isPublished: false,
        bodyMarkdown: "# Draft Markdown",
      });

      const res = await request(app)
        .get(ADMIN_URL)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.resources)).toBe(true);

      const resources: Array<{
        id: string;
        isPublished: boolean;
        bodyMarkdown?: string;
        categorySlug: string | null;
      }> = res.body.resources;

      const ids = resources.map((r) => r.id);
      expect(ids).toContain(published.id);
      expect(ids).toContain(draft.id);

      const foundDraft = resources.find((r) => r.id === draft.id);
      expect(foundDraft).toBeDefined();
      expect(foundDraft?.isPublished).toBe(false);
      expect(foundDraft?.bodyMarkdown).toBe("# Draft Markdown");
      expect(foundDraft?.categorySlug).toBe(category.slug);
    });
  });

  describe("POST /api/v1/admin/resources (Create)", () => {
    it("returns 201 with expected shape, defaults isPublished to false, and sets createdById to admin userId", async () => {
      const { accessToken, userId } = await getAdminToken();
      const category = await createTestCategory({
        name: "Create Cat",
        slug: "create-cat",
      });

      const payload = {
        slug: "new-admin-resource",
        title: "New Admin Resource",
        kind: "NOTE",
        categoryId: category.id,
        bodyMarkdown: "## Notes\n\nContent here.",
      };

      const res = await request(app)
        .post(ADMIN_URL)
        .set("Authorization", `Bearer ${accessToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.resource).toBeDefined();

      const created = res.body.resource;
      expect(created.id).toEqual(expect.any(String));
      expect(created.slug).toBe(payload.slug);
      expect(created.title).toBe(payload.title);
      expect(created.kind).toBe(payload.kind);
      expect(created.isPublished).toBe(false);
      expect(created.createdById).toBe(userId);
      expect(created.categorySlug).toBe(category.slug);
      expect(created.bodyMarkdown).toBe(payload.bodyMarkdown);
    });

    it("returns 400 when body contains createdById", async () => {
      const { accessToken, userId } = await getAdminToken();

      const res = await request(app)
        .post(ADMIN_URL)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          slug: "forbidden-created-by",
          title: "Bad Payload",
          kind: "NOTE",
          categoryId: null,
          bodyMarkdown: "Body",
          createdById: userId,
        });

      expect(res.status).toBe(400);
    });

    it("returns 409 on duplicate slug", async () => {
      const { accessToken, userId } = await getAdminToken();
      const existing = await createTestResource(userId, {
        slug: "duplicate-slug-test",
        isPublished: false,
      });

      const res = await request(app)
        .post(ADMIN_URL)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          slug: existing.slug,
          title: "Another Title",
          kind: "NOTE",
          categoryId: null,
          bodyMarkdown: "Body",
        });

      expect(res.status).toBe(409);
    });

    it.each([
      {
        name: "bad slug (uppercase & spaces)",
        mutate: (body: Record<string, unknown>) => {
          body.slug = "Bad Slug!";
        },
        expectedField: "slug",
      },
      {
        name: "bad kind",
        mutate: (body: Record<string, unknown>) => {
          body.kind = "INVALID_KIND";
        },
        expectedField: "kind",
      },
      {
        name: "nonexistent categoryId",
        mutate: (body: Record<string, unknown>) => {
          body.categoryId = crypto.randomUUID();
        },
        expectedField: "categoryId",
      },
    ])(
      "returns 400 with field '$expectedField' for $name",
      async ({ mutate, expectedField }) => {
        const { accessToken } = await getAdminToken();

        const body: Record<string, unknown> = {
          slug: "valid-base-slug",
          title: "Valid Title",
          kind: "NOTE",
          categoryId: null,
          bodyMarkdown: "Valid body",
        };
        mutate(body);

        const res = await request(app)
          .post(ADMIN_URL)
          .set("Authorization", `Bearer ${accessToken}`)
          .send(body);

        expect(res.status).toBe(400);
        const details: Array<{ field?: string }> =
          res.body?.error?.details ?? [];
        expect(details.map((d) => d.field)).toContain(expectedField);
      },
    );
  });

  describe("Markdown Handling", () => {
    it("stores markdown untouched so script tags come back byte-for-byte equal", async () => {
      const { accessToken, userId } = await getAdminToken();
      const rawMarkdown = "<script>alert(1)</script>\n\n**Bold** and `code`";

      const createRes = await request(app)
        .post(ADMIN_URL)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          slug: "raw-markdown-script-test",
          title: "Raw Markdown Test",
          kind: "NOTE",
          categoryId: null,
          bodyMarkdown: rawMarkdown,
          isPublished: true,
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.resource.bodyMarkdown).toBe(rawMarkdown);

      const publicDetailRes = await request(app).get(
        `${PUBLIC_URL}/raw-markdown-script-test`,
      );

      expect(publicDetailRes.status).toBe(200);
      expect(publicDetailRes.body.resource.bodyMarkdown).toBe(rawMarkdown);

      const adminListRes = await request(app)
        .get(ADMIN_URL)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(adminListRes.status).toBe(200);
      const listed = adminListRes.body.resources.find(
        (r: { id: string }) => r.id === createRes.body.resource.id,
      );
      expect(listed).toBeDefined();
      expect(listed.bodyMarkdown).toBe(rawMarkdown);

      const dbRow = await prisma.resource.findUnique({
        where: { id: createRes.body.resource.id },
      });
      expect(dbRow).not.toBeNull();
      expect(dbRow!.bodyMarkdown).toBe(rawMarkdown);
      expect(userId).toEqual(expect.any(String));
    });
  });

  describe("PATCH /api/v1/admin/resources/:id (Update)", () => {
    it("updates title while keeping the existing slug unchanged", async () => {
      const { accessToken, userId } = await getAdminToken();
      const resource = await createTestResource(userId, {
        slug: "original-unchanged-slug",
        title: "Original Title",
        isPublished: false,
      });

      const res = await request(app)
        .patch(`${ADMIN_URL}/${resource.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ title: "Updated Title" });

      expect(res.status).toBe(200);
      expect(res.body.resource.id).toBe(resource.id);
      expect(res.body.resource.title).toBe("Updated Title");
      expect(res.body.resource.slug).toBe("original-unchanged-slug");
    });

    it("makes an unpublished resource appear in public list and public slug read when isPublished is set to true", async () => {
      const { accessToken, userId } = await getAdminToken();
      const draft = await createTestResource(userId, {
        slug: "draft-to-publish",
        title: "Draft Title",
        kind: "CHEATSHEET",
        bodyMarkdown: "# Published Now",
        isPublished: false,
      });

      const beforeList = await request(app).get(PUBLIC_URL);
      expect(beforeList.status).toBe(200);
      expect(
        beforeList.body.resources.map((r: { id: string }) => r.id),
      ).not.toContain(draft.id);

      const beforeDetail = await request(app).get(
        `${PUBLIC_URL}/${draft.slug}`,
      );
      expect(beforeDetail.status).toBe(404);

      const patchRes = await request(app)
        .patch(`${ADMIN_URL}/${draft.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ isPublished: true });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.resource.id).toBe(draft.id);
      expect(patchRes.body.resource.isPublished).toBe(true);

      const afterList = await request(app).get(PUBLIC_URL);
      expect(afterList.status).toBe(200);
      expect(
        afterList.body.resources.map((r: { id: string }) => r.id),
      ).toContain(draft.id);

      const afterDetail = await request(app).get(`${PUBLIC_URL}/${draft.slug}`);
      expect(afterDetail.status).toBe(200);
      expect(afterDetail.body.resource.id).toBe(draft.id);
      expect(afterDetail.body.resource.slug).toBe(draft.slug);
      expect(afterDetail.body.resource.bodyMarkdown).toBe("# Published Now");
    });

    it("detaches category when categoryId is set to null", async () => {
      const { accessToken, userId } = await getAdminToken();
      const category = await createTestCategory({
        name: "Detachable Cat",
        slug: "detachable-cat",
      });
      const resource = await createTestResource(userId, {
        categoryId: category.id,
        slug: "detach-category-resource",
        isPublished: true,
      });

      const res = await request(app)
        .patch(`${ADMIN_URL}/${resource.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ categoryId: null });

      expect(res.status).toBe(200);
      expect(res.body.resource.id).toBe(resource.id);
      expect(res.body.resource.categorySlug).toBeNull();

      const dbRow = await prisma.resource.findUnique({
        where: { id: resource.id },
      });
      expect(dbRow).not.toBeNull();
      expect(dbRow!.categoryId).toBeNull();
    });

    it("returns 400 when body contains slug", async () => {
      const { accessToken, userId } = await getAdminToken();
      const resource = await createTestResource(userId, {
        slug: "no-slug-patch",
      });

      const res = await request(app)
        .patch(`${ADMIN_URL}/${resource.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ slug: "attempted-new-slug" });

      expect(res.status).toBe(400);
    });

    it("returns 400 for an empty body", async () => {
      const { accessToken, userId } = await getAdminToken();
      const resource = await createTestResource(userId, {
        slug: "empty-patch-body",
      });

      const res = await request(app)
        .patch(`${ADMIN_URL}/${resource.id}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({});

      expect(res.status).toBe(400);
    });

    it("returns 404 for an unknown UUID id", async () => {
      const { accessToken } = await getAdminToken();

      const res = await request(app)
        .patch(`${ADMIN_URL}/${crypto.randomUUID()}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ title: "Updated Title" });

      expect(res.status).toBe(404);
    });

    it("returns 400 for a non-UUID id", async () => {
      const { accessToken } = await getAdminToken();

      const res = await request(app)
        .patch(`${ADMIN_URL}/not-a-uuid`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ title: "Updated Title" });

      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/v1/admin/resources/:id (Delete)", () => {
    it("returns 204 and hard-deletes the row from the database", async () => {
      const { accessToken, userId } = await getAdminToken();
      const resource = await createTestResource(userId, {
        slug: "resource-to-delete",
      });

      const res = await request(app)
        .delete(`${ADMIN_URL}/${resource.id}`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(204);
      expect(res.body).toEqual({});

      const dbRow = await prisma.resource.findUnique({
        where: { id: resource.id },
      });
      expect(dbRow).toBeNull();
    });

    it("returns 404 for an unknown UUID id", async () => {
      const { accessToken } = await getAdminToken();

      const res = await request(app)
        .delete(`${ADMIN_URL}/${crypto.randomUUID()}`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(404);
    });
  });

  describe("Authorization", () => {
    it.each(["GET", "POST"] as const)(
      "returns 401 for anonymous caller and 403 for USER role on %s /api/v1/admin/resources",
      async (method) => {
        const { accessToken: userToken } = await loginTestUser(
          { email: "resource-user@example.com", password: "password12345" },
          "USER",
        );

        const validPayload = {
          slug: "auth-check-resource",
          title: "Auth Check",
          kind: "NOTE",
          categoryId: null,
          bodyMarkdown: "Body",
        };

        const anonRes =
          method === "GET"
            ? await request(app).get(ADMIN_URL)
            : await request(app).post(ADMIN_URL).send(validPayload);

        expect(anonRes.status).toBe(401);

        const userRes =
          method === "GET"
            ? await request(app)
                .get(ADMIN_URL)
                .set("Authorization", `Bearer ${userToken}`)
            : await request(app)
                .post(ADMIN_URL)
                .set("Authorization", `Bearer ${userToken}`)
                .send(validPayload);

        expect(userRes.status).toBe(403);
      },
    );
  });
});
