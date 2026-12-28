import { useTranslation } from "react-i18next";
import { ProjectSteps } from "../components/projects/ProjectSteps";
import { Step } from "../components/schematic/Step";
import { projects } from "../data/projects";

export const ProjectsSection = () => {
  const { t } = useTranslation();

  return (
    <section id="projects">
      <Step step="projects" layout="band">
        <div className="split">
          <h2 className="title">{t("projects.title")}</h2>
          <p className="lead">{t("projects.subtitle")}</p>
        </div>
        <ul className="project-index">
          {projects.map((project) => (
            <li key={project.id}>
              <a href={`#${project.slug}`}>
                <strong>{project.shortName}</strong>
                <span>{t(`${project.translationKey}.tagline`)}</span>
              </a>
            </li>
          ))}
        </ul>
      </Step>
      {projects.map((project) => (
        <ProjectSteps key={project.id} project={project} />
      ))}
    </section>
  );
};
