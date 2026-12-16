import { apiFetch } from "./http";

export type ResourceKind = "NOTE" | "TABLE" | "CHEATSHEET";

export const RESOURCE_KINDS: { value: ResourceKind; label: string }[] = [
  { value: "NOTE", label: "Note" },
  { value: "TABLE", label: "Table" },
  { value: "CHEATSHEET", label: "Cheat sheet" },
];

export type AdminResource = {
  id: string;
  slug: string;
  title: string;
  kind: ResourceKind;
  categorySlug: string | null;
  bodyMarkdown: string;
  updatedAt: string;
  isPublished: boolean;
  createdAt: string;
};

export type ResourceInput = {
  categoryId: string | null;
  slug: string;
  title: string;
  kind: ResourceKind;
  bodyMarkdown: string;
  isPublished: boolean;
};

export type UpdateResourceInput = Partial<Omit<ResourceInput, "slug">>;

export async function getAdminResources(): Promise<AdminResource[]> {
  const data = await apiFetch<{ resources: AdminResource[] }>(
    "/admin/resources",
  );
  return data.resources;
}

export async function createResource(
  input: ResourceInput,
): Promise<AdminResource> {
  const data = await apiFetch<{ resource: AdminResource }>("/admin/resources", {
    method: "POST",
    body: input,
  });
  return data.resource;
}

export async function updateResource(
  id: string,
  input: UpdateResourceInput,
): Promise<AdminResource> {
  const data = await apiFetch<{ resource: AdminResource }>(
    `admin/resources/${encodeURIComponent(id)}`,
    { method: "PATCH", body: input },
  );

  return data.resource;
}

export async function deleteResource(id: string): Promise<void> {
  await apiFetch(`/admin/resources/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
