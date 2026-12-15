import type { AdminResource, ResourceKind } from "../api/adminResources";
import { Button } from "./Button";

export type ResourceTableProps = {
  resources: AdminResource[];
  busyId?: string | null;
  onEdit: (resource: AdminResource) => void;
  onTogglePublished: (resource: AdminResource) => void;
  onDelete: (resource: AdminResource) => void;
};

const RESOURCE_KIND_LABELS: Record<ResourceKind, string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

const headerCell = "px-4 py-3 font-semibold";

export function ResourceTable({
  resources,
  busyId = null,
  onEdit,
  onTogglePublished,
  onDelete,
}: ResourceTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full  text-left text-sm">
        <caption className="sr-only">Admin Resources</caption>
        <thead>
          <tr className="border-b border-ink/10 text-muted">
            <th scope="col" className={headerCell}>
              Title
            </th>
            <th scope="col" className={headerCell}>
              Kind
            </th>
            <th scope="col" className={headerCell}>
              Category
            </th>
            <th scope="col" className={headerCell}>
              Status
            </th>
            <th scope="col" className={headerCell}>
              Updated
            </th>
            <th scope="col" className={headerCell}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {resources.map((resource) => (
            <tr
              key={resource.id}
              className="border-b border-ink/10 last:border-b-0"
            >
              <td className="px-4 py-3">
                <div className="font-medium">{resource.title}</div>
                <div className="text-muted">{resource.slug}</div>
              </td>
              <td className="px-4 py-3">
                {RESOURCE_KIND_LABELS[resource.kind]}
              </td>
              <td className="px-4 py-3">{resource.categorySlug || "—"}</td>
              <td className="px-4 py-3">
                {resource.isPublished ? "Published" : "Draft"}
              </td>
              <td className="px-4 py-3">
                {new Date(resource.updatedAt).toLocaleDateString()}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    disabled={busyId === resource.id}
                    onClick={() => onEdit(resource)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    disabled={busyId === resource.id}
                    onClick={() => onTogglePublished(resource)}
                  >
                    {resource.isPublished ? "Unpublish" : "Publish"}
                  </Button>
                  <Button
                    size="sm"
                    disabled={busyId === resource.id}
                    onClick={() => onDelete(resource)}
                  >
                    Delete
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
