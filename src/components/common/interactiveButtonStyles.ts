import clsx from "clsx";

export type InteractiveButtonVariant =
  "primary" | "secondary" | "repository" | "icon";

const baseClassName =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border px-5 py-2.5 text-sm font-semibold transition-[transform,background-color,border-color,color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] active:scale-[0.98]";

const variantClassNames: Record<InteractiveButtonVariant, string> = {
  primary:
    "border-[var(--color-azure)] bg-[var(--color-azure)] text-[#04101f] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#62a9ff] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#62a9ff]",
  secondary:
    "border-[rgba(151,169,194,0.32)] bg-[var(--color-surface)] text-[var(--color-text)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--color-cyan)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-surface-strong)]",
  repository:
    "border-[var(--color-border-active)] bg-[var(--color-surface-strong)] text-[var(--color-text)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--color-azure)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#16304d]",
  icon: "min-w-11 border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-[var(--color-text-muted)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--color-border-active)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--color-text)]",
};

export const getInteractiveButtonClasses = ({
  variant = "secondary",
  className,
}: {
  variant?: InteractiveButtonVariant;
  className?: string;
} = {}) => clsx(baseClassName, variantClassNames[variant], className);
