import { useState } from "react";
import { ApiRequestError } from "../api/http";
import { getFieldErrors } from "../api/fieldErrors";
import {
  useAdminCategories,
  useCreateCategory,
  useUpdateCategory,
} from "../api/useAdminCategories";
import type { AdminCategory } from "../api/adminCategories";
import { CategoryTable } from "../components/CategoryTable.tsx";
import { CategoryCardSkeleton } from "../components/CategoryCardSkeleton";
import {
  CategoryForm,
  type CategoryFormErrors,
  type CategoryFormValues,
} from "../components/CategoryForm";
import { EmptyState } from "../components/EmptyState";
import { ErrorMessage } from "../components/ErrorMessage";

function toFormErrors(error: unknown): CategoryFormErrors {
  if (error instanceof ApiRequestError) {
    if (error.code === "SLUG_TAKEN") {
      return { slug: "That slug is already taken." };
    }
    if (error.code === "VALIDATION_ERROR") {
      const fieldErrors = getFieldErrors(error, [
        "slug",
        "name",
        "description",
        "sortOrder",
      ]);
      return {
        slug: fieldErrors.slug,
        name: fieldErrors.name,
        description: fieldErrors.description,
        sortOrder: fieldErrors.sortOrder,
      };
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
    const currentEditing = editing;
    if (currentEditing === null) return;

    try {
      if (currentEditing === "new") {
        await create.mutateAsync(values);
      } else {
        await update.mutateAsync({
          id: currentEditing.id,
          input: {
            name: values.name,
            description: values.description,
            sortOrder: values.sortOrder,
          },
        });
      }
      setEditing(null);
      setFormErrors({});
    } catch (error) {
      setFormErrors(toFormErrors(error));
    }
  }

  function handleToggleActive(category: AdminCategory) {
    update.mutate({
      id: category.id,
      input: { isActive: !category.isActive },
    });
  }

  const isMutatingForm = create.isPending || update.isPending;
  const busyId = update.isPending ? (update.variables?.id ?? null) : null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-ink">Categories</h1>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-sm bg-accent px-4 py-2 text-sm font-medium text-bg hover:opacity-90 cursor-pointer"
        >
          New category
        </button>
      </div>

      {editing !== null && (
        <div className="mt-6">
          <CategoryForm
            key={editing === "new" ? "new" : editing.id}
            mode={editing === "new" ? "create" : "edit"}
            initial={editing === "new" ? undefined : editing}
            isPending={isMutatingForm}
            errors={formErrors}
            onSubmit={handleSubmit}
            onCancel={closeForm}
          />
        </div>
      )}

      <div className="mt-6">
        {isPending && (
          <div className="grid gap-4 sm:grid-cols-2">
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

        {!isPending && !isError && (!data || data.length === 0) && (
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
      </div>
    </div>
  );
}
