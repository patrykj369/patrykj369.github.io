import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Theme } from "../../hooks/useTheme";
import { IconButton } from "../common/IconButton";

interface ThemeSwitcherProps {
  theme: Theme;
  onToggle: () => void;
}

export const ThemeSwitcher = ({ theme, onToggle }: ThemeSwitcherProps) => {
  const { t } = useTranslation();
  const label = t(
    theme === "dark" ? "accessibility.lightTheme" : "accessibility.darkTheme",
  );

  return (
    <IconButton onClick={onToggle} aria-label={label} title={label}>
      {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </IconButton>
  );
};
