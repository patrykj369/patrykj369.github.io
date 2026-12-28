import { useTranslation } from "react-i18next";
import type { PortfolioProject } from "../../data/projects";
import { InteractiveLink } from "../common/InteractiveButton";
import { TechList } from "../common/TechList";
import { GitHubIcon } from "../icons/BrandIcons";
import { ArchitectureMap } from "./ArchitectureMap";
import { ProjectGallery } from "./ProjectGallery";

interface ProjectCardProps {
  project: PortfolioProject;
}

export const ProjectCard = ({ project }: ProjectCardProps) => {
  const { t } = useTranslation();
  const title = t(`${project.translationKey}.title`);

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)]">
      <div className="grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col p-6 md:p-8">
          <h3 className="display text-2xl leading-tight text-[var(--color-text)] md:text-[1.75rem]">
            {title}
          </h3>
          <p className="mt-4 text-[var(--color-cyan)]">
            {t(`${project.translationKey}.tagline`)}
          </p>
          <p className="mt-4 text-[var(--color-text-muted)]">
            {t(`${project.translationKey}.description`)}
          </p>
          <TechList items={project.technologies} className="mt-6" />
          <div className="mt-auto pt-8">
            <InteractiveLink
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="repository"
              className="w-full sm:w-auto"
            >
              <GitHubIcon className="h-4 w-4" />
              {t("projects.actions.viewRepository")}
            </InteractiveLink>
          </div>
        </div>
        <div className="border-t border-[var(--color-border)] lg:border-l lg:border-t-0">
          <ArchitectureMap topology={project.topology} title={title} />
        </div>
      </div>
      {project.images.length > 0 ? (
        <div className="border-t border-[var(--color-border)] p-6 md:px-8">
          <ProjectGallery project={project} />
        </div>
      ) : null}
    </article>
  );
};
