import { useTranslation } from "react-i18next";
import type { PortfolioProject } from "../../data/projects";
import { useSchematic } from "../../schematic/context";
import { InteractiveLink } from "../common/InteractiveButton";
import { TechLine } from "../common/TechLine";
import { GitHubIcon } from "../icons/BrandIcons";
import { Step } from "../schematic/Step";
import { ProjectGallery } from "./ProjectGallery";

interface ProjectStepsProps {
  project: PortfolioProject;
}

/** Two stops: the whole system, then one of its parts up close. */
export const ProjectSteps = ({ project }: ProjectStepsProps) => {
  const { t } = useTranslation();
  const { selection, select } = useSchematic();
  const { slug, translationKey, topology } = project;
  const title = t(`${translationKey}.title`);
  const selected =
    topology.resources.find(({ id }) => id === selection[slug]) ??
    topology.resources[0];

  return (
    <article aria-labelledby={`${slug}-title`}>
      <Step step={slug} id={slug}>
        <h3 id={`${slug}-title`} className="title">
          {title}
        </h3>
        <p className="lead">{t(`${translationKey}.tagline`)}</p>
        <dl className="points">
          {project.points.map((point) => (
            <div key={point}>
              <dt>{t(`projects.pointLabels.${point}`)}</dt>
              <dd>{t(`${translationKey}.points.${point}`)}</dd>
            </div>
          ))}
        </dl>
        <TechLine
          items={project.technologies}
          label={t("projects.technologies")}
        />
        <div className="project__actions">
          <InteractiveLink
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <GitHubIcon className="h-4 w-4" />
            {t("projects.actions.viewRepository")}
          </InteractiveLink>
          <ProjectGallery project={project} />
        </div>
      </Step>

      <Step step={`${slug}-parts`}>
        <h4 className="subtitle">{t("projects.topology.title")}</h4>
        <div className="part" aria-live="polite">
          <p className="part__name">{selected.name}</p>
          <p className="muted">
            {t(`projects.topology.resources.${selected.descriptionKey}`)}
          </p>
        </div>
        <ol
          className="parts"
          aria-label={t("projects.topology.label", { name: title })}
        >
          {topology.resources.map((resource) => (
            <li key={resource.id}>
              <button
                type="button"
                aria-pressed={resource.id === selected.id}
                onClick={() => select(slug, resource.id)}
              >
                <span>{resource.name}</span>{" "}
                {resource.planned ? (
                  <span className="parts__planned">
                    {t("projects.topology.planned")}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ol>
        {topology.resources.some(({ planned }) => planned) ? (
          <p className="note">{t("projects.topology.plannedHint")}</p>
        ) : null}
      </Step>
    </article>
  );
};
