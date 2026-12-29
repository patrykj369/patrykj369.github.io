import { useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import type { PortfolioProject } from "../../data/projects";
import { ProjectImageModal } from "./ProjectImageModal";

interface ProjectGalleryProps {
  project: PortfolioProject;
}

export const ProjectGallery = ({ project }: ProjectGalleryProps) => {
  const { t } = useTranslation();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  if (project.images.length === 0) {
    return null;
  }

  return (
    <>
      <ul
        className="gallery"
        aria-label={t("projects.actions.projectGallery")}
        style={{ "--columns": project.images.length } as CSSProperties}
      >
        {project.images.map((image, index) => (
          <li key={image.src}>
            <button
              type="button"
              onClick={(event) => {
                triggerRef.current = event.currentTarget;
                setOpenIndex(index);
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
          </li>
        ))}
      </ul>

      {openIndex !== null ? (
        <ProjectImageModal
          project={project}
          openIndex={openIndex}
          onClose={() => setOpenIndex(null)}
          onRequestNextFocus={() => triggerRef.current?.focus()}
        />
      ) : null}
    </>
  );
};
