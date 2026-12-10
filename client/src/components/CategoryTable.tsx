import type { AdminCategory } from "../api/adminCategories";
import { Button } from "./Button";

type Props = {
  categories: AdminCategory[];
  busyId?: string | null;
  onEdit: (category: AdminCategory) => void;
  onToggleActive: (category: AdminCategory) => void;
};

const headerCell = "px-4 py-3 font-semibold";

export function CategoryTable({
  categories,
  busyId,
  onEdit,
  onToggleActive,
}: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Categories</caption>
        <thead>
          <tr className="border-b border-ink/10 text-muted">
            <th scope="col" className={headerCell}>
              Name
            </th>
            <th scope="col" className={headerCell}>
              Order
            </th>
            <th scope="col" className={headerCell}>
              Status
            </th>
            <th scope="col" className={headerCell}>
              Questions
            </th>
            <th scope="col" className={headerCell}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => (
            <tr
              key={category.id}
              className="border-b border-ink/10 last:border-b-0"
            >
              <td className="px-4 py-3">
                <div className="font-medium">{category.name}</div>
                <div className="text-muted">{category.slug}</div>
              </td>
              <td className="px-4 py-3">{category.sortOrder}</td>
              <td className="px-4 py-3">
                <span
                  className={
                    category.isActive
                      ? "font-medium text-success"
                      : "text-muted"
                  }
                >
                  {category.isActive ? "Active" : "Inactive"}
                </span>
              </td>
              <td className="px-4 py-3">{category.questionCount}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => onEdit(category)}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    disabled={busyId === category.id}
                    onClick={() => onToggleActive(category)}
                  >
                    {category.isActive ? "Deactivate" : "Activate"}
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
