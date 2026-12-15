import { useId, type ComponentProps } from "react";

type CheckboxFieldProps = Omit<ComponentProps<"input">, "type" | "id"> & {
  label: string;
  hint?: string;
};

export function CheckboxField({
  label,
  hint,
  className = "",
  ...inputProps
}: CheckboxFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const describedBy =
    [hint ? hintId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={className}>
      <div className="flex items-start gap-2.5">
        <input
          {...inputProps}
          id={id}
          type="checkbox"
          aria-describedby={describedBy}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-sm border border-muted bg-bg accent-accent disabled:cursor-not-allowed disabled:opacity-60"
        />
        <label
          htmlFor={id}
          className="cursor-pointer text-sm font-medium text-ink select-none"
        >
          {label}
        </label>
      </div>
      {hint && (
        <p id={hintId} className="mt-1 pl-6.5 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
