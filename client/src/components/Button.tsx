import type { ComponentProps } from "react";

type Variant = "primary" | "secondary";
type Size = "md" | "sm";

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
};

const base =
  "inline-flex cursor-pointer items-center justify-center rounded-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-bg hover:opacity-90",
  secondary: "border border-ink/25 bg-bg text-ink hover:bg-ink/5",
};

const sizes: Record<Size, string> = {
  md: "px-4 py-2 text-sm",
  sm: "px-3 py-1 text-sm",
};

export function Button({
  variant = "secondary",
  size = "md",
  type = "button",
  className = "",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    />
  );
}
