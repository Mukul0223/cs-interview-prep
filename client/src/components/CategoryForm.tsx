import { useState, type SubmitEvent } from "react";

export type CategoryFormValues = {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
};

export type CategoryInitialValue = {
  slug: string;
  name: string;
  description: string;
  sortOrder?: number;
  order?: number;
};

export type CategoryFormErrors = {
  slug?: string;
  name?: string;
  description?: string;
  sortOrder?: string;
  order?: string;
  form?: string;
};

export type CategoryFormProps = {
  mode: "create" | "edit";
  initial?: CategoryInitialValue;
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
  const initialOrder = initial?.sortOrder ?? initial?.order;

  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [sortOrder, setSortOrder] = useState(
    initialOrder !== undefined ? String(initialOrder) : "",
  );
  const [orderError, setOrderError] = useState<string | undefined>(undefined);

  const isEdit = mode === "edit";

  const slugError = errors.slug;
  const nameError = errors.name;
  const descriptionError = errors.description;
  const combinedOrderError = orderError ?? errors.sortOrder ?? errors.order;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedOrder = sortOrder.trim();
    const parsedOrder = Number(trimmedOrder);

    if (trimmedOrder === "" || !Number.isInteger(parsedOrder)) {
      setOrderError("Sort order must be a whole number.");
      return;
    }

    setOrderError(undefined);
    onSubmit({
      slug,
      name,
      description,
      sortOrder: parsedOrder,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-sm border border-muted/30 bg-surface p-4 text-ink"
    >
      <h2 className="mb-3 text-base font-semibold text-ink">
        {isEdit ? `Edit ${initial?.name ?? "category"}` : "New category"}
      </h2>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="category-name" className="block text-sm text-muted">
            Name
          </label>
          <input
            id="category-name"
            type="text"
            value={name}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? "category-name-error" : undefined}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-sm border border-muted/30 bg-bg px-3 py-1.5 text-sm text-ink"
          />
          {nameError && (
            <p
              id="category-name-error"
              role="alert"
              className="mt-1 text-sm text-error"
            >
              {nameError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="category-sort-order"
            className="block text-sm text-muted"
          >
            Order
          </label>
          <input
            id="category-sort-order"
            type="text"
            inputMode="numeric"
            value={sortOrder}
            aria-invalid={Boolean(combinedOrderError)}
            aria-describedby={
              combinedOrderError ? "category-sort-order-error" : undefined
            }
            onChange={(e) => {
              setSortOrder(e.target.value);
              if (orderError) {
                setOrderError(undefined);
              }
            }}
            className="mt-1 w-full rounded-sm border border-muted/30 bg-bg px-3 py-1.5 text-sm text-ink"
          />
          {combinedOrderError && (
            <p
              id="category-sort-order-error"
              role="alert"
              className="mt-1 text-sm text-error"
            >
              {combinedOrderError}
            </p>
          )}
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor="category-description"
            className="block text-sm text-muted"
          >
            Description
          </label>
          <input
            id="category-description"
            type="text"
            value={description}
            aria-invalid={Boolean(descriptionError)}
            aria-describedby={
              descriptionError ? "category-description-error" : undefined
            }
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-sm border border-muted/30 bg-bg px-3 py-1.5 text-sm text-ink"
          />
          {descriptionError && (
            <p
              id="category-description-error"
              role="alert"
              className="mt-1 text-sm text-error"
            >
              {descriptionError}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="category-slug" className="block text-sm text-muted">
            {isEdit ? "Slug (can't change)" : "Slug"}
          </label>
          <input
            id="category-slug"
            type="text"
            value={slug}
            readOnly={isEdit}
            aria-invalid={Boolean(slugError)}
            aria-describedby={slugError ? "category-slug-error" : undefined}
            onChange={(e) => setSlug(e.target.value)}
            className={`mt-1 w-full rounded-sm border border-muted/30 px-3 py-1.5 text-sm text-ink ${
              isEdit ? "bg-surface text-muted" : "bg-bg"
            }`}
          />
          {slugError && (
            <p
              id="category-slug-error"
              role="alert"
              className="mt-1 text-sm text-error"
            >
              {slugError}
            </p>
          )}
        </div>
      </div>

      {errors.form && (
        <p role="alert" className="mt-3 text-sm font-medium text-error">
          {errors.form}
        </p>
      )}

      <div className="mt-4 flex items-center gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-sm bg-accent px-4 py-1.5 text-sm font-medium text-bg hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending
            ? "Saving..."
            : isEdit
              ? "Save changes"
              : "Create category"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-sm border border-muted/30 bg-bg px-4 py-1.5 text-sm text-ink hover:bg-bg/80 cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
