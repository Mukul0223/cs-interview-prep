import type { AdminCategory } from "../api/adminCategories";

type Props = {
  categories: AdminCategory[];
  busyId?: string | null;
  onEdit: (category: AdminCategory) => void;
  onToggleActive: (category: AdminCategory) => void;
};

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
          <tr className="border-b border-muted/20 text-muted">
            <th scope="col" className="px-4 py-3 font-semibold">
              Name
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Order
            </th>

            <th scope="col" className="px-4 py-3 font-semibold">
              Status
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Questions
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => {
            const isBusy = busyId === category.id;

            return (
              <tr
                key={category.id}
                className="border-b border-muted/20 last:border-b-0"
              >
                <td className="px-4 py-3 font-medium">{category.name}</td>
                <td className="px-4 py-3 font-medium">{category.sortOrder}</td>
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
                <td className="px-4 py-3 text-muted">
                  {category.questionCount}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(category)}
                      className="rounded-sm border border-muted/20 bg-bg px-2.5 py-1 text-sm text-ink hover:bg-bg/80"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onToggleActive(category)}
                      className="rounded-sm bg-accent px-2.5 py-1 text-sm text-bg hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50,"
                    >
                      {category.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
