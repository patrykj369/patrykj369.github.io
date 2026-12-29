import { useCallback, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import type { PortfolioProject } from "../../data/projects";
import { melt } from "../../utils/transition";
import { ProjectImageModal } from "./ProjectImageModal";

interface ProjectGalleryProps {
  project: PortfolioProject;
}

export const ProjectGallery = ({ project }: ProjectGalleryProps) => {
  const { t } = useTranslation();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const focusTrigger = useCallback(() => triggerRef.current?.focus(), []);

  /** The small picture grows into the large one, and shrinks back. */
  const show = useCallback((index: number | null) => {
    const small = triggerRef.current;
    const name = (on: boolean) =>
      small?.style.setProperty("view-transition-name", on ? "picture" : "");
    name(index !== null);
    melt(() => {
      name(index === null);
      setOpenIndex(index);
    });
  }, []);
  const close = useCallback(() => show(null), [show]);

  if (project.images.length === 0) {
    return null;
  }

  // Pictures with a description also show their names under them.
  const titled = project.images.some(({ captionKey }) => captionKey);

  return (
    <>
      <ul
        className={titled ? "gallery gallery--titled" : "gallery"}
        aria-label={t("projects.actions.projectGallery")}
        style={{ "--columns": project.images.length } as CSSProperties}
      >
        {project.images.map((image, index) => (
          <li key={image.src}>
            <button
              type="button"
              onClick={(event) => {
                triggerRef.current = event.currentTarget;
                show(index);
              }}
              aria-label={`${t("accessibility.openImage")}: ${t(image.altKey)}`}
            >
              <img
                src={image.src}
                alt={t(image.altKey)}
                width={image.width}
                height={image.height}
                loading="lazy"
                style={
                  image.focus
                    ? ({ "--focus": image.focus } as CSSProperties)
                    : undefined
                }
              />
            </button>
            {image.captionKey ? (
              <p aria-hidden="true">{t(image.altKey)}</p>
            ) : null}
          </li>
        ))}
      </ul>

      {openIndex !== null ? (
        <ProjectImageModal
          project={project}
          openIndex={openIndex}
          onClose={close}
          onRequestNextFocus={focusTrigger}
        />
      ) : null}
    </>
  );
};
