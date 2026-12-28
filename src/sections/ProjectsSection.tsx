import { useTranslation } from "react-i18next";
import { Container } from "../components/common/Container";
import { SectionReveal } from "../components/common/SectionReveal";
import { SectionHeading } from "../components/common/SectionHeading";
import { ProjectCard } from "../components/projects/ProjectCard";
import { projects } from "../data/projects";

export const ProjectsSection = () => {
  const { t } = useTranslation();

  return (
    <SectionReveal id="projects">
      <Container>
        <SectionHeading
          title={t("projects.title")}
          subtitle={t("projects.subtitle")}
        />
        <div className="grid gap-6 md:gap-8">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </Container>
    </SectionReveal>
  );
};
