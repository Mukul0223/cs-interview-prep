import { existsSync } from "node:fs";
import * as z from "zod";
import { prisma } from "../src/lib/prisma.js";
import { ensureAdmin } from "../src/services/authService.js";
import { logger, errorFields } from "../src/lib/logger.js";
import { starterQuestions, starterResources } from "./starterContent.js";
import { seedStarterContent } from "../src/services/seedService.js";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const seedEnvSchema = z.object({
  ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  ADMIN_PASSWORD: z.string().min(12).max(128),
});

const INITIAL_CATEGORIES = [
  {
    slug: "dsa",
    name: "Data Structures & Algorithms",
    description:
      "Arrays, trees, graphs, dynamic programming, and algorithmic complexity.",
    sortOrder: 1,
  },
  {
    slug: "system-design",
    name: "System Design",
    description:
      "Scalability, caching, load balancing, message queues, and distributed systems.",
    sortOrder: 2,
  },
  {
    slug: "databases-sql",
    name: "Databases & SQL",
    description:
      "Relational schema design, indexing, transactions, isolation levels, and queries.",
    sortOrder: 3,
  },
  {
    slug: "operating-systems",
    name: "Operating Systems",
    description:
      "Processes, threads, CPU scheduling, synchronization, and memory management.",
    sortOrder: 4,
  },
] as const;

async function seedCategories() {
  for (const category of INITIAL_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: {
        slug: category.slug,
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: true,
      },
    });
  }

  logger.info("Seeded default categories", {
    count: INITIAL_CATEGORIES.length,
    slugs: INITIAL_CATEGORIES.map((c) => c.slug),
  });
}

async function main() {
  const parsed = seedEnvSchema.safeParse({
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  });

  if (!parsed.success) {
    logger.error("Invalid seed environment variables", {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
    process.exitCode = 1;
    return;
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = parsed.data;

  const userExists = await prisma.user.findUnique({
    where: { email: ADMIN_EMAIL },
    select: { id: true, role: true },
  });

  const user = await ensureAdmin(ADMIN_EMAIL, ADMIN_PASSWORD);

  if (!userExists) {
    logger.info("Created admin user", { userId: user.id });
  } else if (userExists.role !== "ADMIN") {
    logger.info("Promoted existing user to ADMIN", {
      userId: user.id,
    });
  } else {
    logger.info("Admin user already exists", {
      userId: user.id,
    });
  }

  await seedCategories();
  await seedStarterContent(
    { questions: starterQuestions, resources: starterResources },
    user.id,
  );
}

main()
  .catch((err) => {
    logger.error("Seed failed", errorFields(err));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
