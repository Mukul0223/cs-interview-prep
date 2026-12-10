import { useState, type SubmitEvent } from "react";
import type { AdminCategory } from "../api/adminCategories";
import { Button } from "./Button";
import { TextField } from "./TextField";

export type CategoryFormValues = {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
};

export type CategoryFormErrors = {
  slug?: string;
  name?: string;
  description?: string;
  sortOrder?: string;
  form?: string;
};

export type CategoryFormProps = {
  mode: "create" | "edit";
  initial?: Pick<AdminCategory, "slug" | "name" | "description" | "sortOrder">;
  isPending: boolean;
  errors: CategoryFormErrors;
  onSubmit: (values: CategoryFormValues) => void;
  onCancel: () => void;
};

export function CategoryForm({
  mode,
  initial,
  isPending,
  errors,
  onSubmit,
  onCancel,
}: CategoryFormProps) {
  const isEdit = mode === "edit";

  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 0));
  const [orderError, setOrderError] = useState<string | undefined>();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = sortOrder.trim();
    const parsed = Number(trimmed);
    if (trimmed === "" || !Number.isInteger(parsed)) {
      setOrderError("Order must be a whole number.");
      return;
    }

    setOrderError(undefined);
    onSubmit({ slug, name, description, sortOrder: parsed });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-sm border border-ink/15 bg-surface p-4"
    >
      <h2 className="mb-3 text-base font-semibold">
        {isEdit ? `Edit ${initial?.name ?? "category"}` : "New category"}
      </h2>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <TextField
            label="Name"
            value={name}
            error={errors.name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <TextField
          label="Order"
          inputMode="numeric"
          value={sortOrder}
          error={orderError ?? errors.sortOrder}
          onChange={(e) => {
            setSortOrder(e.target.value);
            setOrderError(undefined);
          }}
        />
        <div className="sm:col-span-3">
          <TextField
            label="Description"
            value={description}
            error={errors.description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <TextField
            label={isEdit ? "Slug (can't change)" : "Slug"}
            hint={
              isEdit
                ? undefined
                : "Lowercase letters, digits and hyphens. It can't be changed later."
            }
            value={slug}
            readOnly={isEdit}
            error={errors.slug}
            onChange={(e) => setSlug(e.target.value)}
          />
        </div>
      </div>

      {errors.form && (
        <p role="alert" className="mt-3 text-sm font-medium text-error">
          {errors.form}
        </p>
      )}

      <div className="mt-4 flex items-center gap-2">
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending
            ? "Saving..."
            : isEdit
              ? "Save changes"
              : "Create category"}
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
