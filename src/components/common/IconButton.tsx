import type { ButtonHTMLAttributes, PropsWithChildren } from "react";
import { getInteractiveButtonClasses } from "./interactiveButtonStyles";

interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, PropsWithChildren {
  active?: boolean;
}

export const IconButton = ({
  children,
  className,
  active,
  ...rest
}: IconButtonProps) => {
  return (
    <button
      {...rest}
      className={getInteractiveButtonClasses({
        variant: "icon",
        className: [
          "h-11 min-w-11 px-3 text-sm font-medium",
          active
            ? "text-[var(--text)] underline decoration-2 underline-offset-8 decoration-[var(--accent)]"
            : "",
          className,
        ].join(" "),
      })}
    >
      {children}
    </button>
  );
};
