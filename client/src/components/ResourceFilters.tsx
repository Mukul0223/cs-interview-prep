import { RESOURCE_KINDS } from "../api/adminResources";
import type { AdminCategory } from "../api/adminCategories";
import { SelectField } from "./SelectField";

export type ResourceFiltersProps = {
  categories: AdminCategory[];
  category: string;
  kind: string;
  status: string;
  onCategoryChange: (value: string) => void;
  onKindChange: (value: string) => void;
  onStatusChange: (value: string) => void;
};

export function ResourceFilters({
  categories,
  category,
  kind,
  status,
  onCategoryChange,
  onKindChange,
  onStatusChange,
}: ResourceFiltersProps) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <SelectField
        label="Filter by category"
        value={category}
        onChange={(e) => onCategoryChange(e.target.value)}
      >
        <option value="">All</option>
        <option value="__none__">No category</option>
        {categories.map((cat) => (
          <option key={cat.id} value={cat.slug}>
            {cat.name}
          </option>
        ))}
      </SelectField>

      <SelectField
        label="Filter by kind"
        value={kind}
        onChange={(e) => onKindChange(e.target.value)}
      >
        <option value="">All</option>
        {RESOURCE_KINDS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>

      <SelectField
        label="Filter by status"
        value={status}
        onChange={(e) => onStatusChange(e.target.value)}
      >
        <option value="all">All</option>
        <option value="published">Published</option>
        <option value="draft">Draft</option>
      </SelectField>
    </div>
  );
}
