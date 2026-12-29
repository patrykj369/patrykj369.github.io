import { flushSync } from "react-dom";

/**
 * Applies a change of state and lets the old view melt into the new one, where
 * the browser can do it and the visitor did not ask for less motion.
 */
export const melt = (update: () => void) => {
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (calm || !("startViewTransition" in document)) {
    update();
    return;
  }
  const { ready } = document.startViewTransition(() => flushSync(update));
  // A second change cuts the first one short, which is fine.
  ready.catch(() => undefined);
};
