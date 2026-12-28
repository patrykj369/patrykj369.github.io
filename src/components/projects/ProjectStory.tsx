import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PortfolioProject } from "../../data/projects";
import { InteractiveLink } from "../common/InteractiveButton";
import { TechLine } from "../common/TechLine";
import { GitHubIcon } from "../icons/BrandIcons";
import { ProjectGallery } from "./ProjectGallery";

interface ProjectStoryProps {
  project: PortfolioProject;
}

/** A clearing in the clouds with the name, then the story of the project. */
export const ProjectStory = ({ project }: ProjectStoryProps) => {
  const { t } = useTranslation();
  const { slug, translationKey, topology } = project;
  const [selectedId, setSelectedId] = useState(topology.initialResource);
  const title = t(`${translationKey}.title`);
  // The state of work stands in brackets after the name.
  const [name, state] = title.split(/ (?=\()/);
  const selected =
    topology.resources.find(({ id }) => id === selectedId) ??
    topology.resources[0];

  return (
    <article id={slug} aria-labelledby={`${slug}-title`} className="project">
      <header className="clearing" data-hour={project.hour}>
        <img
          src={`/images/sky/${project.hour}.webp`}
          alt=""
          width={2000}
          height={1250}
          loading="lazy"
        />
        <div className="clearing__text">
          <h3 id={`${slug}-title`}>
            {name} <small>{state}</small>
          </h3>
          <p>{t(`${translationKey}.tagline`)}</p>
        </div>
      </header>

      <div className="wrap project__body">
        <div>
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
        </div>

        <section className="parts" aria-labelledby={`${slug}-parts`}>
          <h4 id={`${slug}-parts`}>{t("projects.topology.title")}</h4>
          <div className="parts__about" aria-live="polite">
            <p>{selected.name}</p>
            <p>{t(`projects.topology.resources.${selected.descriptionKey}`)}</p>
          </div>
          <ul aria-label={t("projects.topology.label", { name: title })}>
            {topology.resources.map((resource) => (
              <li key={resource.id}>
                <button
                  type="button"
                  aria-pressed={resource.id === selected.id}
                  onClick={() => setSelectedId(resource.id)}
                >
                  <span>{resource.name}</span>
                  {resource.planned ? (
                    <>
                      {" "}
                      <small>{t("projects.topology.planned")}</small>
                    </>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <div className="project__actions">
          <InteractiveLink
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="primary"
          >
            <GitHubIcon className="h-4 w-4" />
            {t("projects.actions.viewRepository")}
          </InteractiveLink>
          <ProjectGallery project={project} />
        </div>
      </div>
    </article>
  );
};
