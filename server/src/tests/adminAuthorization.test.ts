import request from "supertest";
import app from "../app.js";
import { describe, expect, it, beforeEach, afterAll } from "vitest";
import {
  clearDatabase,
  getAdminToken,
  loginTestUser,
  prisma,
} from "./helpers.js";

const someId = "00000000-0000-4000-8000-000000000000";

// Every admin route must appear here.
const adminRoutes = [
  { method: "get", path: "/api/v1/admin/categories" },
  { method: "post", path: "/api/v1/admin/categories" },
  { method: "patch", path: `/api/v1/admin/categories/${someId}` },
  { method: "get", path: "/api/v1/admin/questions" },
  { method: "post", path: "/api/v1/admin/questions" },
  { method: "patch", path: `/api/v1/admin/questions/${someId}` },
  { method: "delete", path: `/api/v1/admin/questions/${someId}` },
  { method: "get", path: "/api/v1/admin/resources" },
  { method: "post", path: "/api/v1/admin/resources" },
  { method: "patch", path: `/api/v1/admin/resources/${someId}` },
  { method: "delete", path: `/api/v1/admin/resources/${someId}` },
] as const;

function buildAdminRouteRequest(route: (typeof adminRoutes)[number]) {
  const req = request(app)[route.method](route.path);
  if (route.method === "post" || route.method === "patch") {
    return req.send({});
  }
  return req;
}

describe("Admin route auth and role guards", () => {
  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await clearDatabase();
    await prisma.$disconnect();
  });

  it.each(adminRoutes)(
    "returns 401 UNAUTHENTICATED for anonymous request on $method $path",
    async (route) => {
      const res = await buildAdminRouteRequest(route);

      expect(res.status).toBe(401);
      expect(res.body?.error?.code).toBe("UNAUTHENTICATED");
    },
  );

  it.each(adminRoutes)(
    "returns 403 FORBIDDEN for USER token on $method $path",
    async (route) => {
      const { accessToken: userToken } = await loginTestUser(
        { email: "regular-guard-user@example.com", password: "password12345" },
        "USER",
      );

      const res = await buildAdminRouteRequest(route).set(
        "Authorization",
        `Bearer ${userToken}`,
      );

      expect(res.status).toBe(403);
      expect(res.body?.error?.code).toBe("FORBIDDEN");
    },
  );

  it.each(adminRoutes)(
    "passes auth and role guards for ADMIN token on $method $path",
    async (route) => {
      const { accessToken: adminToken } = await getAdminToken();

      const res = await buildAdminRouteRequest(route).set(
        "Authorization",
        `Bearer ${adminToken}`,
      );

      expect(res.status).not.toBe(401);
      expect(res.status).not.toBe(403);
    },
  );

  it("returns 403 when an ADMIN user is demoted to USER after token issuance", async () => {
    const { accessToken, userId } = await loginTestUser(
      { email: "demoted-admin@example.com", password: "password12345" },
      "ADMIN",
    );

    const beforeRes = await request(app)
      .get("/api/v1/admin/categories")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(beforeRes.status).toBe(200);

    await prisma.user.update({
      where: { id: userId },
      data: { role: "USER" },
    });

    const afterRes = await request(app)
      .get("/api/v1/admin/categories")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(afterRes.status).toBe(403);
    expect(afterRes.body?.error?.code).toBe("FORBIDDEN");
  });
});
