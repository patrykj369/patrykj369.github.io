import { FileText, Menu } from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { navigation, type SectionId } from "../../data/navigation";
import { IconButton } from "../common/IconButton";
import { InteractiveButton } from "../common/InteractiveButton";
import { LanguageSwitcher } from "../ui/LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";

interface HeaderProps {
  activeSection: SectionId;
  onOpenCv: () => void;
}

export const Header = ({ activeSection, onOpenCv }: HeaderProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <header className="site-header">
        <a href="#home" className="site-header__home">
          <img
            src="/images/cloud-home.svg"
            alt={t("navigation.home")}
            width={36}
            height={36}
          />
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
            className="px-4"
          >
            <FileText size={16} aria-hidden="true" />
            {t("cv.open")}
          </InteractiveButton>
          <LanguageSwitcher />
          <IconButton
            className="site-header__menu"
            aria-expanded={open}
            aria-label={t("accessibility.openMenu")}
            onClick={() => setOpen(true)}
          >
            <Menu size={18} />
          </IconButton>
        </div>
      </header>
      <MobileMenu activeSection={activeSection} open={open} onClose={close} />
    </>
  );
};
