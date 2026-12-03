import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import {
  resourceSelect,
  toAdminResource,
  toPublicResource,
  toPublicResourceSummary,
} from "../lib/resourceMappers.js";
import {
  CreateResourceInput,
  ListResourcesQuery,
  UpdateResourceInput,
} from "../schemas/resource.js";
import {
  entityNotFound,
  slugTaken,
  validationFailed,
} from "../utils/errors.js";

export async function listPublishedResources({
  category,
  kind,
}: ListResourcesQuery = {}) {
  const where: Prisma.ResourceWhereInput = {
    isPublished: true,
  };

  if (category) {
    where.category = { slug: category };
  }

  if (kind) {
    where.kind = kind;
  }

  const rows = await prisma.resource.findMany({
    select: resourceSelect,
    where,
    orderBy: { title: "asc" },
  });

  return rows.map(toPublicResourceSummary);
}

export async function getPublishedResourceBySlug(slug: string) {
  const row = await prisma.resource.findFirst({
    select: resourceSelect,
    where: {
      slug,
      isPublished: true,
    },
  });

  if (!row) {
    throw entityNotFound();
  }

  return toPublicResource(row);
}

export async function listAllResources() {
  const rows = await prisma.resource.findMany({
    select: resourceSelect,
    orderBy: {
      createdAt: "desc",
    },
  });

  return rows.map(toAdminResource);
}

export async function createResource(
  input: CreateResourceInput,
  authorId: string,
) {
  if (input.categoryId) {
    const category = await prisma.category.findUnique({
      where: {
        id: input.categoryId,
      },
    });

    if (!category) {
      throw validationFailed([
        { field: "categoryId", message: "Category does not exist" },
      ]);
    }
  }
  try {
    const row = await prisma.resource.create({
      select: resourceSelect,
      data: {
        categoryId: input.categoryId,
        slug: input.slug,
        title: input.title,
        kind: input.kind,
        isPublished: input.isPublished,
        bodyMarkdown: input.bodyMarkdown,
        createdById: authorId,
      },
    });
    return toAdminResource(row);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw slugTaken();
    }
    throw err;
  }
}

export async function updateResource(id: string, input: UpdateResourceInput) {
  if (input.categoryId !== undefined && input.categoryId !== null) {
    const category = await prisma.category.findUnique({
      where: {
        id: input.categoryId,
      },
    });
    if (!category) {
      throw validationFailed([
        { field: "categoryId", message: "Category does not exist" },
      ]);
    }
  }
  const data: Prisma.ResourceUpdateInput = {};
  if (input.title !== undefined) {
    data.title = input.title;
  }

  if (input.kind !== undefined) {
    data.kind = input.kind;
  }

  if (input.bodyMarkdown !== undefined) {
    data.bodyMarkdown = input.bodyMarkdown;
  }

  if (input.isPublished !== undefined) {
    data.isPublished = input.isPublished;
  }

  if (input.categoryId !== undefined) {
    data.category =
      input.categoryId === null
        ? { disconnect: true }
        : { connect: { id: input.categoryId } };
  }

  try {
    const row = await prisma.resource.update({
      where: { id },
      data,
      select: resourceSelect,
    });

    return toAdminResource(row);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      throw entityNotFound();
    }
    throw err;
  }
}

export async function deleteResource(id: string) {
  try {
    await prisma.resource.delete({
      where: { id },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      throw entityNotFound();
    }
    throw err;
  }
}
