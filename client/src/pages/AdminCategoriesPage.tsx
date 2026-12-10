import { useState } from "react";
import type { AdminCategory } from "../api/adminCategories";
import { getFieldErrors } from "../api/fieldErrors";
import { ApiRequestError } from "../api/http";
import {
  useAdminCategories,
  useCreateCategory,
  useUpdateCategory,
} from "../api/useAdminCategories";
import { Button } from "../components/Button";
import { CategoryCardSkeleton } from "../components/CategoryCardSkeleton";
import {
  CategoryForm,
  type CategoryFormErrors,
  type CategoryFormValues,
} from "../components/CategoryForm";
import { CategoryTable } from "../components/CategoryTable";
import { EmptyState } from "../components/EmptyState";
import { ErrorMessage } from "../components/ErrorMessage";

const FORM_FIELDS = ["slug", "name", "description", "sortOrder"] as const;

function toFormErrors(error: unknown): CategoryFormErrors {
  if (error instanceof ApiRequestError) {
    if (error.code === "SLUG_TAKEN") {
      return { slug: "That slug is already taken." };
    }
    if (error.code === "VALIDATION_ERROR") {
      const fieldErrors = getFieldErrors(error, FORM_FIELDS);
      if (Object.keys(fieldErrors).length > 0) {
        return fieldErrors;
      }
      return { form: "Please check the form and try again." };
    }
  }
  return { form: "Something went wrong. Try again." };
}

export function AdminCategoriesPage() {
  const { data, isPending, isError, refetch } = useAdminCategories();
  const create = useCreateCategory();
  const update = useUpdateCategory();

  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const [formErrors, setFormErrors] = useState<CategoryFormErrors>({});
  const [toggleFailed, setToggleFailed] = useState(false);

  function openCreate() {
    setFormErrors({});
    setEditing("new");
  }

  function openEdit(category: AdminCategory) {
    setFormErrors({});
    setEditing(category);
  }

  function closeForm() {
    setFormErrors({});
    setEditing(null);
  }

  async function handleSubmit(values: CategoryFormValues) {
    if (editing === null) return;

    try {
      if (editing === "new") {
        await create.mutateAsync(values);
      } else {
        // The slug is never sent on edit: the server rejects it.
        await update.mutateAsync({
          id: editing.id,
          input: {
            name: values.name,
            description: values.description,
            sortOrder: values.sortOrder,
          },
        });
      }
      closeForm();
    } catch (error) {
      setFormErrors(toFormErrors(error));
    }
  }

  function handleToggleActive(category: AdminCategory) {
    setToggleFailed(false);
    update.mutate(
      { id: category.id, input: { isActive: !category.isActive } },
      { onError: () => setToggleFailed(true) },
    );
  }

  const busyId = update.isPending ? (update.variables?.id ?? null) : null;

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Categories</h1>
        <Button
          variant="primary"
          disabled={editing === "new"}
          onClick={openCreate}
        >
          New category
        </Button>
      </div>

      {editing !== null && (
        <div className="mt-6">
          <CategoryForm
            key={editing === "new" ? "new" : editing.id}
            mode={editing === "new" ? "create" : "edit"}
            initial={editing === "new" ? undefined : editing}
            isPending={create.isPending || update.isPending}
            errors={formErrors}
            onSubmit={handleSubmit}
            onCancel={closeForm}
          />
        </div>
      )}

      <div className="mt-6">
        {isPending && (
          <div role="status" className="grid gap-4 sm:grid-cols-2">
            <span className="sr-only">Loading categories</span>
            {Array.from({ length: 4 }, (_, index) => (
              <CategoryCardSkeleton key={index} />
            ))}
          </div>
        )}

        {isError && (
          <ErrorMessage
            message="Couldn't load categories."
            onRetry={() => refetch()}
          />
        )}

        {!isPending && !isError && data && data.length === 0 && (
          <EmptyState title="No categories yet" />
        )}

        {!isPending && !isError && data && data.length > 0 && (
          <CategoryTable
            categories={data}
            busyId={busyId}
            onEdit={openEdit}
            onToggleActive={handleToggleActive}
          />
        )}

        {toggleFailed && (
          <p role="alert" className="mt-3 text-sm text-error">
            Couldn&apos;t update the category. Try again.
          </p>
        )}
      </div>
    </div>
  );
}
