import { useId } from "react";
import { TextField } from "./TextField";
import { createEmptyOption, type EditorOption } from "./optionRows";
import { Button } from "./Button";

export type OptionRowsEditorProps = {
  options: EditorOption[];
  onChange: (options: EditorOption[]) => void;
  error?: string;
  disabled?: boolean;
};

export function OptionRowsEditor({
  options,
  onChange,
  error,
  disabled = false,
}: OptionRowsEditorProps) {
  const radioGroupName = useId();

  const canAdd = !disabled && options.length < 6;
  const canRemove = !disabled && options.length > 2;

  function markCorrect(index: number) {
    onChange(options.map((opt, i) => ({ ...opt, isCorrect: i === index })));
  }

  function updateText(index: number, text: string) {
    onChange(options.map((opt, i) => (i === index ? { ...opt, text } : opt)));
  }

  function addOption() {
    if (!canAdd) return;
    onChange([...options, createEmptyOption(false)]);
  }

  function removeAt(index: number) {
    if (!canRemove) return;

    const removedWasCorrect = options[index]?.isCorrect ?? false;
    const remaining = options.filter((_, i) => i !== index);

    if (removedWasCorrect && remaining.length > 0) {
      onChange(
        remaining.map((opt, i) => ({
          ...opt,
          isCorrect: i === 0,
        })),
      );
      return;
    }

    onChange(remaining);
  }

  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="text-sm font-medium text-ink">Answer options</legend>

      <div className="space-y-2">
        {options.map((option, index) => (
          <div key={option.key} className="flex items-end gap-2">
            <label className="flex items-center gap-1.5 pb-2 text-sm text-ink">
              <input
                type="radio"
                name={radioGroupName}
                checked={option.isCorrect}
                disabled={disabled}
                aria-label={`Option ${index + 1} is correct`}
                onChange={() => markCorrect(index)}
              />
            </label>

            <div className="flex-1">
              <TextField
                label={`Option ${index + 1}`}
                value={option.text}
                disabled={disabled}
                onChange={(e) => updateText(index, e.target.value)}
              />
            </div>

            <Button
              type="button"
              size="sm"
              aria-label={`Remove option ${index + 1}`}
              disabled={!canRemove}
              onClick={() => removeAt(index)}
            >
              Remove
            </Button>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <Button type="button" disabled={!canAdd} onClick={addOption}>
          Add Option
        </Button>

        <span className="text-xs text-muted">{options.length} / 6 options</span>
      </div>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
