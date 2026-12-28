import clsx from "clsx";

export type InteractiveButtonVariant = "primary" | "secondary" | "icon";

const baseClassName =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-6 py-2.5 text-base font-semibold transition-[transform,background-color,border-color,color] duration-200 ease-out active:scale-[0.98]";

const variantClassNames: Record<InteractiveButtonVariant, string> = {
  primary:
    "border-transparent bg-[var(--strong)] text-[var(--on-strong)] hover:bg-[var(--strong-hover)]",
  secondary:
    "border-[var(--line-strong)] bg-[var(--soft)] text-[var(--text)] hover:border-[var(--text)]",
  icon: "min-w-11 border-transparent bg-transparent px-3 text-[var(--text)] hover:bg-[var(--soft)]",
};

export const getInteractiveButtonClasses = ({
  variant = "secondary",
  className,
}: {
  variant?: InteractiveButtonVariant;
  className?: string;
} = {}) => clsx(baseClassName, variantClassNames[variant], className);
