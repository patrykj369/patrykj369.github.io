import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SkipLink } from "./components/common/SkipLink";
import { CvSheet } from "./components/layout/CvSheet";
import { Footer } from "./components/layout/Footer";
import { Header } from "./components/layout/Header";
import { SchematicStage } from "./components/schematic/SchematicStage";
import { navigation } from "./data/navigation";
import { profile } from "./data/profile";
import type { ProjectSlug } from "./data/projects";
import { useActiveSection } from "./hooks/useActiveSection";
import { useDeployment } from "./hooks/useDeployment";
import { useLanguage } from "./hooks/useLanguage";
import { useMediaQuery } from "./hooks/useMediaQuery";
import { SchematicContext } from "./schematic/context";
import { initialSelection } from "./schematic/steps";
import { buildWorld } from "./schematic/world";
import { AboutSection } from "./sections/AboutSection";
import { AcademicSection } from "./sections/AcademicSection";
import { ContactSection } from "./sections/ContactSection";
import { CredentialsSection } from "./sections/CredentialsSection";
import { ExperienceSection } from "./sections/ExperienceSection";
import { ExpertiseSection } from "./sections/ExpertiseSection";
import { HomeSection } from "./sections/HomeSection";
import { ProjectsSection } from "./sections/ProjectsSection";

const sectionIds = navigation.map((item) => item.id);

const personSchema = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  url: profile.siteUrl,
  jobTitle: "DevOps, Cloud & Systems Engineer",
  sameAs: [profile.githubUrl, profile.linkedinUrl, profile.orcidUrl],
  knowsAbout: [
    "Microsoft Azure",
    "DevOps",
    "Cloud Engineering",
    "Systems Engineering",
    "Terraform",
    "CI/CD",
    "Docker",
    "Kubernetes",
    "PowerShell",
    "Linux",
    "Windows Server",
  ],
});

function App() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const activeSection = useActiveSection(sectionIds);
  const deployment = useDeployment();
  const immersive = useMediaQuery(
    "(min-width: 1024px) and (min-height: 600px)",
  );
  const nameRef = useRef<HTMLHeadingElement | null>(null);
  const [cvOpen, setCvOpen] = useState(false);
  const [selection, setSelection] = useState(initialSelection);
  const [course, setCourse] = useState<string | null>(null);

  // The drawing carries translated names, so it follows the language.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const world = useMemo(() => buildWorld(t), [t, language]);
  const select = useCallback(
    (slug: ProjectSlug, resource: string) =>
      setSelection((current) => ({ ...current, [slug]: resource })),
    [],
  );
  const schematic = useMemo(
    () => ({ world, immersive, selection, select, course, setCourse }),
    [world, immersive, selection, select, course],
  );

  useEffect(() => {
    // Sections render after the browser has looked for the anchor.
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView();
  }, []);

  return (
    <SchematicContext value={schematic}>
      <div className="app" data-immersive={immersive}>
        <SkipLink />
        <Header
          activeSection={activeSection}
          onOpenCv={() => setCvOpen(true)}
        />
        {immersive ? <SchematicStage nameRef={nameRef} /> : null}
        <main id="main-content">
          <HomeSection nameRef={nameRef} deployment={deployment} />
          <AboutSection />
          <ProjectsSection />
          <ExpertiseSection />
          <ExperienceSection />
          <CredentialsSection />
          <AcademicSection />
          <ContactSection deployment={deployment} />
        </main>
        <Footer />
        <CvSheet open={cvOpen} onClose={() => setCvOpen(false)} />
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: personSchema }}
      />
    </SchematicContext>
  );
}

export default App;
