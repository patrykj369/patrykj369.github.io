import { useTranslation } from "react-i18next";
import { ProjectStory } from "../components/projects/ProjectStory";
import { projects } from "../data/projects";

export const ProjectsSection = () => {
  const { t } = useTranslation();

  return (
    <section id="projects">
      <div className="wrap section-head">
        <h2 className="heading">{t("projects.title")}</h2>
        <p className="lead">{t("projects.subtitle")}</p>
      </div>
      {projects.map((project) => (
        <ProjectStory key={project.id} project={project} />
      ))}
    </section>
  );
};
