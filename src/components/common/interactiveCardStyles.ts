import clsx from "clsx";

const baseClassName =
  "group/card relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] transition-colors duration-200 ease-out focus-within:border-[var(--color-border-active)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--color-border-active)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-surface)]";

export const getInteractiveCardClasses = (className?: string) =>
  clsx(baseClassName, className);
