import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { PortfolioProject } from "../../data/projects";
import { InteractiveLink } from "../common/InteractiveButton";
import { TechLine } from "../common/TechLine";
import { GitHubIcon } from "../icons/BrandIcons";
import { ProjectGallery } from "./ProjectGallery";

interface ProjectStoryProps {
  project: PortfolioProject;
}

/** The name stays in the sky while the story of the project passes by. */
export const ProjectStory = ({ project }: ProjectStoryProps) => {
  const { t } = useTranslation();
  const { slug, translationKey, topology } = project;
  const [selectedId, setSelectedId] = useState(topology.initialResource);
  const partsRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    // On phones the list moves sideways and the first choice can be out of view.
    const list = partsRef.current;
    const chosen = list?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (!list || !chosen) return;
    list.scrollLeft +=
      chosen.getBoundingClientRect().left -
      list.getBoundingClientRect().left -
      (list.clientWidth - chosen.offsetWidth) / 2;
  }, []);

  const title = t(`${translationKey}.title`);
  // The state of work stands in brackets after the name.
  const [name, state] = title.split(/ (?=\()/);
  const selected =
    topology.resources.find(({ id }) => id === selectedId) ??
    topology.resources[0];

  return (
    <article id={slug} aria-labelledby={`${slug}-title`} className="project">
      <header className="project__head on-sky">
        <h3 id={`${slug}-title`}>
          {name} <small>{state}</small>
        </h3>
        <p>{t(`${translationKey}.tagline`)}</p>
        <InteractiveLink
          href={project.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="primary"
        >
          <GitHubIcon className="h-4 w-4" />
          {t("projects.actions.viewRepository")}
        </InteractiveLink>
      </header>

      <div className="sheet">
        <dl className="points">
          {project.points.map((point) => (
            <div key={point}>
              <dt>{t(`projects.pointLabels.${point}`)}</dt>
              <dd>{t(`${translationKey}.points.${point}`)}</dd>
            </div>
          ))}
        </dl>

        <section className="parts" aria-labelledby={`${slug}-parts`}>
          <h4 id={`${slug}-parts`}>{t("projects.topology.title")}</h4>
          <ul
            ref={partsRef}
            aria-label={t("projects.topology.label", { name: title })}
          >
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
          <div className="parts__about" aria-live="polite">
            <p key={selected.id}>
              <strong>{selected.name}</strong>{" "}
              {t(`projects.topology.resources.${selected.descriptionKey}`)}
            </p>
          </div>
        </section>

        <TechLine
          items={project.technologies}
          label={t("projects.technologies")}
        />
        <ProjectGallery project={project} />
      </div>
    </article>
  );
};
