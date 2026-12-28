import { m } from "motion/react";
import type { PropsWithChildren } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

interface SectionRevealProps extends PropsWithChildren {
  id: string;
  className?: string;
}

/** Page section that is revealed once, on its first entry into the viewport. */
export const SectionReveal = ({
  children,
  className,
  id,
}: SectionRevealProps) => {
  const reducedMotion = usePrefersReducedMotion();
  const visible = { opacity: 1, y: 0 };

  return (
    <m.section
      id={id}
      className={`scroll-mt-[var(--header-height)] ${className ?? "py-16 md:py-28"}`}
      initial={{ opacity: 0, y: 24 }}
      animate={reducedMotion ? visible : undefined}
      whileInView={visible}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={
        reducedMotion ? { duration: 0 } : { duration: 0.6, ease: "easeOut" }
      }
    >
      {children}
    </m.section>
  );
};
