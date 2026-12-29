import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { PortfolioProject } from "../../data/projects";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { InteractiveButton } from "../common/InteractiveButton";

interface ProjectImageModalProps {
  project: PortfolioProject;
  openIndex: number;
  onClose: () => void;
  onRequestNextFocus: () => void;
}

export const ProjectImageModal = ({
  project,
  openIndex,
  onClose,
  onRequestNextFocus,
}: ProjectImageModalProps) => {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  // A diagram that fits a phone is too small to read, so there it can grow.
  const narrow = useMediaQuery("(max-width: 1023px)");
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button, [href], [tabindex]:not([tabindex="-1"])',
    );

    const first = focusable?.[0];
    const last = focusable?.[focusable.length - 1];
    first?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab" || !first || !last) {
        return;
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      onRequestNextFocus();
    };
  }, [onClose, onRequestNextFocus]);

  const image = project.images[openIndex];
  const picture = (
    <img
      src={image.src}
      alt={t(image.altKey)}
      width={image.width}
      height={image.height}
    />
  );

  return createPortal(
    <div
      className="viewer on-sky"
      role="dialog"
      aria-modal="true"
      aria-label={t(image.altKey)}
      ref={dialogRef}
    >
      <button
        type="button"
        className="viewer__backdrop"
        aria-label={t("accessibility.closeModal")}
        onClick={onClose}
      />

      <InteractiveButton className="viewer__close" onClick={onClose}>
        <X size={18} aria-hidden="true" />
        {t("accessibility.closeModal")}
      </InteractiveButton>

      <div className="viewer__image">
        {narrow ? (
          <button
            type="button"
            aria-label={t("accessibility.openImage")}
            aria-pressed={zoomed}
            onClick={() => setZoomed(!zoomed)}
          >
            {picture}
          </button>
        ) : (
          <button
            type="button"
            aria-label={t("accessibility.closeModal")}
            onClick={onClose}
          >
            {picture}
          </button>
        )}
      </div>

      <p className="viewer__caption">
        {image.captionKey ? (
          <>
            <strong>{t(image.altKey)}</strong> {t(image.captionKey)}
          </>
        ) : (
          t(image.altKey)
        )}
        {narrow ? <small>{t("accessibility.zoomImage")}</small> : null}
      </p>
    </div>,
    document.body,
  );
};
