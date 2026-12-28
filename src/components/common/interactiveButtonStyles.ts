import clsx from "clsx";

export type InteractiveButtonVariant = "primary" | "secondary" | "icon";

const baseClassName =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[3px] border px-5 py-2.5 text-sm font-semibold transition-[transform,background-color,border-color,color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper)] active:scale-[0.98]";

const variantClassNames: Record<InteractiveButtonVariant, string> = {
  primary:
    "border-[var(--accent)] bg-[var(--accent)] text-[#04101f] hover:border-[#8cc2ff] hover:bg-[#8cc2ff]",
  secondary:
    "border-[var(--line-strong)] bg-[var(--paper)] text-[var(--text)] hover:border-[var(--accent)]",
  icon: "min-w-11 border-transparent bg-transparent px-3 text-[var(--muted)] hover:text-[var(--text)]",
};

export const getInteractiveButtonClasses = ({
  variant = "secondary",
  className,
}: {
  variant?: InteractiveButtonVariant;
  className?: string;
} = {}) => clsx(baseClassName, variantClassNames[variant], className);
