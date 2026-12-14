import { useState } from "react";
import { useSearchParams } from "react-router";
import type { AdminQuestion, QuestionFilters } from "../api/adminQuestions";
import { ApiRequestError } from "../api/http";
import {
  useAdminQuestions,
  useCreateQuestion,
  useDeactivateQuestion,
  useUpdateQuestion,
} from "../api/useAdminQuestions";
import { useAdminCategories } from "../api/useAdminCategories";
import { Button } from "../components/Button";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { ErrorMessage } from "../components/ErrorMessage";
import { Pagination } from "../components/Pagination";
import {
  QuestionForm,
  type QuestionFormErrors,
  type QuestionFormValues,
} from "../components/QuestionForm";
import { QuestionTable } from "../components/QuestionTable";
import { SelectField } from "../components/SelectField";

type ValidationDetail = {
  field?: string;
  message?: string;
};

function toQuestionFormErrors(error: unknown): QuestionFormErrors {
  if (!(error instanceof ApiRequestError)) {
    return { form: "Something went wrong. Try again." };
  }

  if (error.code === "QUESTION_HAS_ANSWERS") {
    return {
      form: error.message,
    };
  }

  if (error.code === "VALIDATION_ERROR") {
    const mapped: QuestionFormErrors = {};
    const details = Array.isArray(error.details)
      ? (error.details as ValidationDetail[])
      : [];

    for (const detail of details) {
      const field = detail.field ?? "";
      const message = detail.message ?? "Invalid value.";

      if (field === "options" || field.startsWith("options.")) {
        mapped.options = mapped.options ?? message;
      } else if (
        field === "categoryId" ||
        field === "prompt" ||
        field === "explanation" ||
        field === "difficulty"
      ) {
        mapped[field] = mapped[field] ?? message;
      }
    }

    const hasAnyFieldError = Boolean(
      mapped.categoryId ||
      mapped.prompt ||
      mapped.explanation ||
      mapped.difficulty ||
      mapped.options,
    );

    if (!hasAnyFieldError) {
      mapped.form = error.message || "Please check your inputs and try again.";
    }

    return mapped;
  }

  return {
    form: error.message || "Something went wrong. Try again.",
  };
}

export function AdminQuestionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const category = searchParams.get("category") ?? "";
  const rawStatus = searchParams.get("status") ?? "all";
  const status =
    rawStatus === "active" || rawStatus === "inactive" ? rawStatus : "all";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const filters: QuestionFilters = {
    page,
    ...(category ? { category } : {}),
    ...(status === "active"
      ? { isActive: true }
      : status === "inactive"
        ? { isActive: false }
        : {}),
  };

  const questionsQuery = useAdminQuestions(filters);
  const categoriesQuery = useAdminCategories();

  const createMutation = useCreateQuestion();
  const updateMutation = useUpdateQuestion();
  const deactivateMutation = useDeactivateQuestion();

  const [editing, setEditing] = useState<AdminQuestion | "new" | null>(null);
  const [formErrors, setFormErrors] = useState<QuestionFormErrors>({});
  const [deactivating, setDeactivating] = useState<AdminQuestion | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function updateFilters(next: { category?: string; status?: string }) {
    const params = new URLSearchParams(searchParams);

    if (next.category !== undefined) {
      if (next.category) {
        params.set("category", next.category);
      } else {
        params.delete("category");
      }
    }

    if (next.status !== undefined) {
      if (next.status && next.status !== "all") {
        params.set("status", next.status);
      } else {
        params.delete("status");
      }
    }

    // Always reset to page 1 when filters change
    params.delete("page");
    setSearchParams(params);
  }

  function handlePageChange(nextPage: number) {
    const params = new URLSearchParams(searchParams);
    if (nextPage <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(nextPage));
    }
    setSearchParams(params);
  }

  function openCreate() {
    setFormErrors({});
    setActionError(null);
    setEditing("new");
  }

  function openEdit(question: AdminQuestion) {
    setFormErrors({});
    setActionError(null);
    setEditing(question);
  }

  function closeForm() {
    if (createMutation.isPending || updateMutation.isPending) return;
    setFormErrors({});
    setEditing(null);
  }

  async function handleFormSubmit(values: QuestionFormValues) {
    setFormErrors({});
    setActionError(null);

    try {
      if (editing === "new") {
        await createMutation.mutateAsync(values);
      } else if (editing) {
        await updateMutation.mutateAsync({
          id: editing.id,
          input: values,
        });
      }
      setEditing(null);
    } catch (err) {
      setFormErrors(toQuestionFormErrors(err));
    }
  }

  async function handleConfirmDeactivate() {
    if (!deactivating) return;
    setActionError(null);

    try {
      await deactivateMutation.mutateAsync(deactivating.id);
      setDeactivating(null);
    } catch (err) {
      setActionError(
        err instanceof ApiRequestError
          ? err.message
          : "Something went wrong. Try again.",
      );
      setDeactivating(null);
    }
  }

  function handleReactivate(question: AdminQuestion) {
    setActionError(null);
    updateMutation.mutate(
      { id: question.id, input: { isActive: true } },
      {
        onError: (err) => {
          setActionError(
            err instanceof ApiRequestError
              ? err.message
              : "Something went wrong. Try again.",
          );
        },
      },
    );
  }

  const categories = categoriesQuery.data ?? [];
  const questions = questionsQuery.data?.questions ?? [];
  const total = questionsQuery.data?.total ?? 0;
  const pageSize = questionsQuery.data?.pageSize ?? 20;

  const isFormPending = createMutation.isPending || updateMutation.isPending;
  const busyId = deactivateMutation.isPending
    ? (deactivating?.id ?? null)
    : updateMutation.isPending
      ? (updateMutation.variables?.id ?? null)
      : null;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Questions</h1>
        <Button variant="primary" onClick={openCreate}>
          New Question
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-4">
        <SelectField
          label="Category"
          value={category}
          onChange={(e) => updateFilters({ category: e.target.value })}
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </SelectField>

        <SelectField
          label="Status"
          value={status}
          onChange={(e) => updateFilters({ status: e.target.value })}
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </SelectField>
      </div>

      {actionError && (
        <p role="alert" className="text-sm text-error">
          {actionError}
        </p>
      )}

      {/* Create / Edit Form */}
      {editing !== null && (
        <div className="rounded-sm border border-muted p-4">
          <h2 className="mb-4 text-base font-medium text-ink">
            {editing === "new" ? "Create Question" : "Edit Question"}
          </h2>
          <QuestionForm
            key={editing === "new" ? "create" : `edit-${editing.id}`}
            mode={editing === "new" ? "create" : "edit"}
            initial={editing === "new" ? undefined : editing}
            categories={categories}
            isPending={isFormPending}
            errors={formErrors}
            onSubmit={handleFormSubmit}
            onCancel={closeForm}
          />
        </div>
      )}

      {/* Four List States */}
      {questionsQuery.isPending && !questionsQuery.data ? (
        <div role="status" className="space-y-2">
          <span className="sr-only">Loading questions</span>
          <div className="h-10 w-full rounded-sm bg-surface motion-safe:animate-pulse" />
          <div className="h-10 w-full rounded-sm bg-surface motion-safe:animate-pulse" />
          <div className="h-10 w-full rounded-sm bg-surface motion-safe:animate-pulse" />
        </div>
      ) : questionsQuery.isError ? (
        <ErrorMessage
          message="Couldn't load questions."
          onRetry={() => questionsQuery.refetch()}
        />
      ) : questions.length === 0 ? (
        <EmptyState title="No questions match the selected filters" />
      ) : (
        <>
          <QuestionTable
            questions={questions}
            busyId={busyId}
            onEdit={openEdit}
            onDeactivate={(q) => {
              setActionError(null);
              setDeactivating(q);
            }}
            onReactivate={handleReactivate}
          />

          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={handlePageChange}
          />
        </>
      )}

      {/* Confirm Deactivate Dialog */}
      <ConfirmDialog
        open={deactivating !== null}
        title="Deactivate Question"
        message={
          deactivating
            ? `Are you sure you want to deactivate "${deactivating.prompt}"?`
            : ""
        }
        confirmLabel="Deactivate"
        isPending={deactivateMutation.isPending}
        onConfirm={handleConfirmDeactivate}
        onCancel={() => {
          if (!deactivateMutation.isPending) {
            setDeactivating(null);
          }
        }}
      />
    </section>
  );
}
