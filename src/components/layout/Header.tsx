import { FileText, Menu } from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { navigation, type SectionId } from "../../data/navigation";
import { profile } from "../../data/profile";
import { IconButton } from "../common/IconButton";
import { InteractiveButton } from "../common/InteractiveButton";
import { LanguageSwitcher } from "../ui/LanguageSwitcher";
import type { Theme } from "../../hooks/useTheme";
import { melt } from "../../utils/transition";
import { ThemeSwitcher } from "../ui/ThemeSwitcher";
import { MobileMenu } from "./MobileMenu";

interface HeaderProps {
  activeSection: SectionId;
  onOpenCv: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}

export const Header = ({
  activeSection,
  onOpenCv,
  theme,
  onToggleTheme,
}: HeaderProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => melt(() => setOpen(false)), []);

  return (
    <>
      <header className="site-header">
        <a href="#home" className="site-header__home">
          {profile.name}
        </a>
        <nav
          className="site-header__nav"
          aria-label={t("accessibility.primaryNavigation")}
        >
          {navigation.slice(1).map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={activeSection === item.id ? "location" : undefined}
            >
              {t(item.labelKey)}
            </a>
          ))}
        </nav>
        <div className="site-header__tools">
          <InteractiveButton
            onClick={onOpenCv}
            aria-haspopup="dialog"
            className="site-header__cv px-4"
          >
            <FileText size={16} aria-hidden="true" />
            {t("cv.open")}
          </InteractiveButton>
          <LanguageSwitcher />
          <ThemeSwitcher theme={theme} onToggle={onToggleTheme} />
          <IconButton
            className="site-header__menu"
            aria-expanded={open}
            aria-label={t("accessibility.openMenu")}
            onClick={() => melt(() => setOpen(true))}
          >
            <Menu size={18} />
          </IconButton>
        </div>
      </header>
      <MobileMenu
        activeSection={activeSection}
        open={open}
        onClose={close}
        onOpenCv={onOpenCv}
      />
    </>
  );
};
