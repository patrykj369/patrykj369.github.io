import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { SectionId } from "../../data/navigation";
import { navigation } from "../../data/navigation";
import { IconButton } from "../common/IconButton";
import { InteractiveButton } from "../common/InteractiveButton";
import { useTranslation } from "react-i18next";

interface MobileMenuProps {
  activeSection: SectionId;
  open: boolean;
  onClose: () => void;
  onOpenCv: () => void;
}

export const MobileMenu = ({
  activeSection,
  open,
  onClose,
  onOpenCv,
}: MobileMenuProps) => {
  const { t } = useTranslation();

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const trigger = document.activeElement as HTMLElement | null;
    const focusable =
      panelRef.current?.querySelectorAll<HTMLElement>("a, button") ?? [];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    first?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "Tab") {
        const edge = event.shiftKey ? first : last;
        if (document.activeElement === edge) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
    };

    // A touch outside of the panel closes it, the page behind it stays still.
    const overlay = overlayRef.current;
    const onTouchOutside = (event: MouseEvent) => {
      if (event.target === overlay) onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    overlay?.addEventListener("click", onTouchOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      overlay?.removeEventListener("click", onTouchOutside);
      window.removeEventListener("keydown", onKeyDown);
      trigger?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[85] on-mist bg-[rgba(7,26,56,0.55)]"
    >
      <div ref={panelRef} className="menu">
        <div className="menu__bar">
          <IconButton
            aria-label={t("accessibility.closeMenu")}
            onClick={onClose}
          >
            <X size={18} />
          </IconButton>
        </div>
        <nav
          aria-label={t("accessibility.mobileNavigation")}
          className="menu__links"
        >
          {navigation.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="menu__link"
              onClick={onClose}
              aria-current={activeSection === item.id ? "location" : undefined}
            >
              {t(item.labelKey)}
            </a>
          ))}
        </nav>
        <InteractiveButton
          variant="primary"
          className="mt-4 w-full"
          aria-haspopup="dialog"
          onClick={() => {
            onClose();
            onOpenCv();
          }}
        >
          {t("cv.open")}
        </InteractiveButton>
      </div>
    </div>
  );
};
