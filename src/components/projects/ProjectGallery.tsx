import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { PortfolioProject } from "../../data/projects";
import { getInteractiveButtonClasses } from "../common/interactiveButtonStyles";
import { ProjectImageModal } from "./ProjectImageModal";

interface ProjectGalleryProps {
  project: PortfolioProject;
}

export const ProjectGallery = ({ project }: ProjectGalleryProps) => {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const toggleId = `gallery-${project.id}`;

  const focusBackToTrigger = () => {
    triggerRef.current?.focus();
  };

  if (project.images.length === 0) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        className={getInteractiveButtonClasses({ variant: "secondary" })}
        aria-expanded={isExpanded}
        aria-controls={toggleId}
        onClick={() => setIsExpanded((current) => !current)}
      >
        {isExpanded
          ? t("projects.actions.hideProjectGallery")
          : t("projects.actions.projectGallery")}
      </button>

      {isExpanded ? (
        <div id={toggleId} className="gallery">
          {project.images.map((image, index) => (
            <button
              key={image.src}
              type="button"
              onClick={(event) => {
                triggerRef.current = event.currentTarget;
                setOpenIndex(index);
              }}
              aria-label={t("accessibility.openImage")}
            >
              <img
                src={image.src}
                alt={t(image.altKey)}
                width={image.width}
                height={image.height}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      ) : null}

      {openIndex !== null ? (
        <ProjectImageModal
          project={project}
          openIndex={openIndex}
          onClose={() => setOpenIndex(null)}
          onRequestNextFocus={focusBackToTrigger}
        />
      ) : null}
    </>
  );
};
