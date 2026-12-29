import { useCallback, useLayoutEffect, useState } from "react";
import { melt } from "../utils/transition";
import { useMediaQuery } from "./useMediaQuery";

export type Theme = "light" | "dark";

const STORAGE_KEY = "portfolio.theme";

const readChoice = (): Theme | null => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
};

/** Follows the system until the visitor picks a theme. */
export const useTheme = () => {
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const [choice, setChoice] = useState(readChoice);
  const theme: Theme = choice ?? (systemDark ? "dark" : "light");

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggle = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still works for this visit.
    }
    melt(() => setChoice(next));
  }, [theme]);

  return { theme, toggle };
};
