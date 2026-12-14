import { useState, type SubmitEvent } from "react";
import { Button } from "./Button";
import type {
  AdminQuestion,
  QuestionInput,
  UpdateQuestionInput,
} from "../api/adminQuestions";
import { SelectField } from "./SelectField";
import { TextAreaField } from "./TextAreaField";
import { OptionRowsEditor } from "./OptionRowsEditor";
import {
  createEmptyOption,
  toEditorOptions,
  type EditorOption,
} from "./optionRows";

export type AdminCategory = {
  id: string;
  name: string;
  slug?: string;
};

export type QuestionFormErrors = {
  categoryId?: string;
  prompt?: string;
  explanation?: string;
  difficulty?: string;
  options?: string;
  form?: string;
};

export type QuestionFormValues = QuestionInput | UpdateQuestionInput;

export type QuestionFormProps = {
  mode: "create" | "edit";
  initial?: AdminQuestion;
  categories: AdminCategory[];
  isPending: boolean;
  errors: QuestionFormErrors;
  onSubmit: (values: QuestionFormValues) => void;
  onCancel: () => void;
};

function getInitialOptions(initial?: AdminQuestion): EditorOption[] {
  if (!initial) {
    return [createEmptyOption(true), createEmptyOption(false)];
  }
  const sorted = [...initial.options].sort((a, b) => a.position - b.position);
  return toEditorOptions(sorted);
}

export function QuestionForm({
  mode,
  initial,
  categories,
  isPending,
  errors,
  onSubmit,
  onCancel,
}: QuestionFormProps) {
  const [categoryId, setCategoryId] = useState<string>(
    initial?.categoryId ?? "",
  );
  const [prompt, setPrompt] = useState<string>(initial?.prompt ?? "");
  const [explanation, setExplanation] = useState<string>(
    initial?.explanation ?? "",
  );
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">(
    initial?.difficulty ?? "EASY",
  );
  const [options, setOptions] = useState<EditorOption[]>(() =>
    getInitialOptions(initial),
  );
  const [localError, setLocalError] = useState<string | null>(null);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!categoryId) {
      setLocalError("Please choose a category.");
      return;
    }

    const hasEmptyOption = options.some((opt) => opt.text.trim() === "");
    if (hasEmptyOption) {
      setLocalError("Every answer option must have text.");
      return;
    }

    setLocalError(null);

    const plainOptions = options.map(({ text, isCorrect }) => ({
      text: text.trim(),
      isCorrect,
    }));

    const values: QuestionFormValues = {
      categoryId,
      prompt: prompt.trim(),
      explanation: explanation.trim(),
      difficulty,
      options: plainOptions,
    };

    console.log("QuestionForm submit payload:", values);
    onSubmit(values);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {(localError || errors.form) && (
        <p role="alert" className="text-sm text-error">
          {localError ?? errors.form}
        </p>
      )}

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
        <option value="">Choose a category</option>
        {categories.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.name}
          </option>
        ))}
      </SelectField>

      <TextAreaField
        label="Prompt"
        rows={3}
        value={prompt}
        disabled={isPending}
        error={errors.prompt}
        onChange={(e) => {
          setLocalError(null);
          setPrompt(e.target.value);
        }}
      />

      <TextAreaField
        label="Explanation"
        rows={3}
        value={explanation}
        disabled={isPending}
        error={errors.explanation}
        onChange={(e) => {
          setLocalError(null);
          setExplanation(e.target.value);
        }}
      />

      <SelectField
        label="Difficulty"
        value={difficulty}
        disabled={isPending}
        error={errors.difficulty}
        onChange={(e) =>
          setDifficulty(e.target.value as "EASY" | "MEDIUM" | "HARD")
        }
      >
        <option value="EASY">Easy</option>
        <option value="MEDIUM">Medium</option>
        <option value="HARD">Hard</option>
      </SelectField>

      <OptionRowsEditor
        options={options}
        disabled={isPending}
        error={errors.options}
        onChange={(nextOptions) => {
          setLocalError(null);
          setOptions(nextOptions);
        }}
      />

      <div className="flex items-center gap-2 pt-2">
        <Button type="submit" disabled={isPending}>
          {isPending
            ? mode === "create"
              ? "Creating..."
              : "Saving..."
            : mode === "create"
              ? "Create Question"
              : "Save Changes"}
        </Button>

        <Button disabled={isPending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
