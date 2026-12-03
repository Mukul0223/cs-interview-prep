import { Prisma } from "../generated/prisma/client.js";

export const resourceSelect = {
  id: true,
  slug: true,
  title: true,
  kind: true,
  bodyMarkdown: true,
  isPublished: true,
  createdAt: true,
  updatedAt: true,
  category: {
    select: { slug: true },
  },
  createdById: true,
} satisfies Prisma.ResourceSelect;

export type ResourceRow = Prisma.ResourceGetPayload<{
  select: typeof resourceSelect;
}>;

export type PublicResourceSummary = {
  id: string;
  slug: string;
  title: string;
  kind: ResourceRow["kind"];
  categorySlug: string | null;
};

export type PublicResource = PublicResourceSummary & {
  bodyMarkdown: string;
  updatedAt: Date;
};

export type AdminResource = PublicResource & {
  isPublished: boolean;
  createdAt: Date;
  createdById: string;
};

export function toPublicResourceSummary(
  row: ResourceRow,
): PublicResourceSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    kind: row.kind,
    categorySlug: row.category?.slug ?? null,
  };
}

export function toPublicResource(row: ResourceRow): PublicResource {
  return {
    ...toPublicResourceSummary(row),
    bodyMarkdown: row.bodyMarkdown,
    updatedAt: row.updatedAt,
  };
}

export function toAdminResource(row: ResourceRow): AdminResource {
  return {
    ...toPublicResource(row),
    isPublished: row.isPublished,
    createdAt: row.createdAt,
    createdById: row.createdById,
  };
}
