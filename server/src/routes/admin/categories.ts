import { Router } from "express";
import { validate, validateParams } from "../../middleware/validate.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "../../schemas/category.js";
import { prisma } from "../../lib/prisma.js";
import { publicCategorySelect } from "../../lib/publicCategory.js";
import { Prisma } from "../../generated/prisma/client.js";
import { notFound, slugTaken } from "../../utils/errors.js";
import { idParamSchema } from "../../schemas/common.js";

const router = Router();

router.get("/", async (req, res) => {
  const rows = await prisma.category.findMany({
    orderBy: {
      sortOrder: "asc",
    },
    select: {
      ...publicCategorySelect,
      _count: {
        select: {
          questions: {
            where: {
              isActive: true,
            },
          },
        },
      },
      sortOrder: true,
      isActive: true,
    },
  });

  const category = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    questionCount: row._count.questions,
  }));

  return res.status(200).json({ category });
});

router.post("/", validate(createCategorySchema), async (req, res) => {
  try {
    const { slug, name, description, sortOrder } = req.body;
    const newCategory = await prisma.category.create({
      data: {
        slug,
        name,
        description,
        sortOrder,
      },
      select: {
        ...publicCategorySelect,
        sortOrder: true,
        isActive: true,
      },
    });

    const category = {
      ...newCategory,
      questionCount: 0,
    };

    return res.status(201).json({ category });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw slugTaken();
    }
    throw err;
  }
});

router.patch(
  "/:id",
  validateParams(idParamSchema),
  validate(updateCategorySchema),
  async (req, res) => {
    try {
      const { id } = req.params as { id: string };
      const { name, description, sortOrder, isActive } = req.body;

      const updatedCategory = await prisma.category.update({
        where: { id },
        data: {
          name,
          description,
          sortOrder,
          isActive,
        },
        select: {
          ...publicCategorySelect,
          isActive: true,
          sortOrder: true,
          _count: {
            select: {
              questions: {
                where: { isActive: true },
              },
            },
          },
        },
      });

      return res.status(200).json({ updatedCategory });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2025"
      ) {
        throw notFound();
      }
      throw err;
    }
  },
);

export default router;
