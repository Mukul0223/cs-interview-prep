import { useState } from "react";
import type { AdminResource } from "../api/adminResources";
import { getFieldErrors } from "../api/fieldErrors";
import { ApiRequestError } from "../api/http";
import { useAdminCategories } from "../api/useAdminCategories";
import {
  useAdminResources,
  useCreateResource,
  useDeleteResource,
  useUpdateResource,
} from "../api/useAdminResources";
import { Button } from "../components/Button";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { ErrorMessage } from "../components/ErrorMessage";
import {
  ResourceForm,
  type ResourceFormErrors,
  type ResourceFormValues,
} from "../components/ResourceForm";
import { ResourceTable } from "../components/ResourceTable";

const FORM_FIELDS = [
  "categoryId",
  "slug",
  "title",
  "kind",
  "bodyMarkdown",
] as const;

function toFormErrors(error: unknown): ResourceFormErrors {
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

export function AdminResourcesPage() {
  const { data, isPending, isError, refetch } = useAdminResources();
  const { data: categories = [] } = useAdminCategories();
  const create = useCreateResource();
  const update = useUpdateResource();
  const remove = useDeleteResource();

  const [editing, setEditing] = useState<AdminResource | "new" | null>(null);
  const [formErrors, setFormErrors] = useState<ResourceFormErrors>({});
  const [deleting, setDeleting] = useState<AdminResource | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function openCreate() {
    setFormErrors({});
    setActionError(null);
    setEditing("new");
  }

  function openEdit(resource: AdminResource) {
    setFormErrors({});
    setActionError(null);
    setEditing(resource);
  }

  function closeForm() {
    setFormErrors({});
    setEditing(null);
  }

  async function handleSubmit(values: ResourceFormValues) {
    if (editing === null) return;

    try {
      if (editing === "new") {
        await create.mutateAsync(values);
      } else {
        // Slug is omitted on edit.
        await update.mutateAsync({
          id: editing.id,
          input: {
            categoryId: values.categoryId,
            title: values.title,
            kind: values.kind,
            bodyMarkdown: values.bodyMarkdown,
            isPublished: values.isPublished,
          },
        });
      }
      closeForm();
    } catch (error) {
      setFormErrors(toFormErrors(error));
    }
  }

  function handleTogglePublish(resource: AdminResource) {
    setActionError(null);
    update.mutate(
      { id: resource.id, input: { isPublished: !resource.isPublished } },
      {
        onError: () =>
          setActionError("Couldn't update the resource. Try again."),
      },
    );
  }

  async function handleConfirmDelete() {
    if (deleting === null) return;

    setActionError(null);
    try {
      await remove.mutateAsync(deleting.id);
      setDeleting(null);
    } catch {
      setActionError("Couldn't delete the resource. Try again.");
    }
  }

  const busyId = update.isPending ? (update.variables?.id ?? null) : null;

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Resources</h1>
        <Button
          variant="primary"
          disabled={editing === "new"}
          onClick={openCreate}
        >
          New resource
        </Button>
      </div>

      {editing !== null && (
        <div className="mt-6">
          <ResourceForm
            key={editing === "new" ? "new" : editing.id}
            mode={editing === "new" ? "create" : "edit"}
            initial={editing === "new" ? undefined : editing}
            categories={categories}
            isPending={create.isPending || update.isPending}
            errors={formErrors}
            onSubmit={handleSubmit}
            onCancel={closeForm}
          />
        </div>
      )}

      <div className="mt-6">
        {isPending && (
          <p role="status" className="text-sm text-muted">
            Loading resources...
          </p>
        )}

        {isError && (
          <ErrorMessage
            message="Couldn't load resources."
            onRetry={() => refetch()}
          />
        )}

        {!isPending && !isError && data && data.length === 0 && (
          <EmptyState title="No resources yet" />
        )}

        {!isPending && !isError && data && data.length > 0 && (
          <ResourceTable
            resources={data}
            busyId={busyId}
            onEdit={openEdit}
            onTogglePublished={handleTogglePublish}
            onDelete={(resource) => {
              setActionError(null);
              setDeleting(resource);
            }}
          />
        )}

        {actionError && (
          <p role="alert" className="mt-3 text-sm text-error">
            {actionError}
          </p>
        )}
      </div>

      {deleting !== null && (
        <ConfirmDialog
          open={deleting !== null}
          title="Delete this resource?"
          message={`This permanently deletes “${deleting.title}”. It can't be undone.`}
          confirmLabel="Delete"
          isPending={remove.isPending}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
