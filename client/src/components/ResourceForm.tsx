import { useState, type SubmitEvent } from "react";
import { Button } from "./Button";
import { TextField } from "./TextField";
import { SelectField } from "./SelectField";
import { TextAreaField } from "./TextAreaField";
import { CheckboxField } from "./CheckboxField";
import { MarkdownView } from "./MarkdownView";
import {
  RESOURCE_KINDS,
  type AdminResource,
  type ResourceInput,
  type ResourceKind,
} from "../api/adminResources";
import type { AdminCategory } from "../api/adminCategories";

export type ResourceFormErrors = {
  categoryId?: string;
  slug?: string;
  title?: string;
  kind?: string;
  bodyMarkdown?: string;
  isPublished?: string;
  form?: string;
};

export type ResourceFormValues = ResourceInput;

export type ResourceFormProps = {
  mode: "create" | "edit";
  initial?: AdminResource;
  categories: AdminCategory[];
  isPending: boolean;
  errors: ResourceFormErrors;
  onSubmit: (values: ResourceFormValues) => void;
  onCancel: () => void;
};

function resolveInitialCategoryId(
  initial: AdminResource | undefined,
  categories: AdminCategory[],
): string {
  if (!initial?.categorySlug) {
    return "";
  }
  return categories.find((c) => c.slug === initial.categorySlug)?.id ?? "";
}

export function ResourceForm({
  mode,
  initial,
  categories,
  isPending,
  errors,
  onSubmit,
  onCancel,
}: ResourceFormProps) {
  const [title, setTitle] = useState<string>(initial?.title ?? "");
  const [slug, setSlug] = useState<string>(initial?.slug ?? "");
  const [kind, setKind] = useState<ResourceKind>(initial?.kind ?? "NOTE");
  const [categoryId, setCategoryId] = useState<string>(() =>
    resolveInitialCategoryId(initial, categories),
  );
  const [bodyMarkdown, setBodyMarkdown] = useState<string>(
    initial?.bodyMarkdown ?? "",
  );
  const [isPublished, setIsPublished] = useState<boolean>(
    initial?.isPublished ?? false,
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const isEdit = mode === "edit";

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (title.trim() === "") {
      setLocalError("Please enter a title.");
      return;
    }

    if (!isEdit && slug.trim() === "") {
      setLocalError("Please enter a slug.");
      return;
    }

    if (bodyMarkdown.trim() === "") {
      setLocalError("Please enter some Markdown content.");
      return;
    }

    setLocalError(null);

    const values: ResourceFormValues = {
      categoryId: categoryId === "" ? null : categoryId,
      slug: slug.trim(),
      title: title.trim(),
      kind,
      bodyMarkdown,
      isPublished,
    };

    onSubmit(values);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {(localError || errors.form) && (
        <p role="alert" className="text-sm text-error">
          {localError ?? errors.form}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Title"
          value={title}
          disabled={isPending}
          error={errors.title}
          onChange={(e) => {
            setLocalError(null);
            setTitle(e.target.value);
          }}
        />

        <div>
          <TextField
            label="Slug"
            value={slug}
            disabled={isPending || isEdit}
            readOnly={isEdit}
            error={errors.slug}
            onChange={(e) => {
              setLocalError(null);
              setSlug(e.target.value);
            }}
          />
          {isEdit && (
            <p className="mt-1 text-xs text-muted">
              Slug cannot be changed after creation.
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Kind"
          value={kind}
          disabled={isPending}
          error={errors.kind}
          onChange={(e) => {
            setLocalError(null);
            setKind(e.target.value as ResourceKind);
          }}
        >
          {RESOURCE_KINDS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>

        <SelectField
          label="Category"
          value={categoryId}
          disabled={isPending}
          error={errors.categoryId}
          onChange={(e) => {
            setLocalError(null);
            setCategoryId(e.target.value);
          }}
        >
          <option value="">No category</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TextAreaField
          label="Markdown"
          rows={12}
          maxLength={50000}
          value={bodyMarkdown}
          disabled={isPending}
          error={errors.bodyMarkdown}
          onChange={(e) => {
            setLocalError(null);
            setBodyMarkdown(e.target.value);
          }}
        />

        <section aria-label="Preview" className="space-y-1">
          <p className="text-sm font-medium">Preview</p>
          <div className="min-h-72 rounded-sm border border-muted p-3">
            {bodyMarkdown.trim() === "" ? (
              <p className="text-sm text-muted">Nothing to preview yet.</p>
            ) : (
              <MarkdownView source={bodyMarkdown} />
            )}
          </div>
        </section>
      </div>

      <CheckboxField
        label="Published"
        checked={isPublished}
        disabled={isPending}
        onChange={(e) => {
          setLocalError(null);
          setIsPublished(e.target.checked);
        }}
      />

      <div className="flex items-center gap-2 pt-2">
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending
            ? mode === "create"
              ? "Creating..."
              : "Saving..."
            : mode === "create"
              ? "Create Resource"
              : "Save Changes"}
        </Button>

        <Button disabled={isPending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
