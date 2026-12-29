import { useEffect, useState } from "react";
import { SkipLink } from "./components/common/SkipLink";
import { CvSheet } from "./components/layout/CvSheet";
import { Footer } from "./components/layout/Footer";
import { Header } from "./components/layout/Header";
import { SkyStage } from "./components/sky/SkyStage";
import { navigation } from "./data/navigation";
import { profile } from "./data/profile";
import { useActiveSection } from "./hooks/useActiveSection";
import { useDeployment } from "./hooks/useDeployment";
import { useTheme } from "./hooks/useTheme";
import { melt } from "./utils/transition";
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
  const activeSection = useActiveSection(sectionIds);
  const deployment = useDeployment();
  const { theme, toggle } = useTheme();
  const [cvOpen, setCvOpen] = useState(false);

  useEffect(() => {
    // Sections render after the browser has looked for the anchor.
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView();
  }, []);

  return (
    <>
      <div className="app">
        <SkyStage theme={theme} />
        <SkipLink />
        <Header
          activeSection={activeSection}
          onOpenCv={() => melt(() => setCvOpen(true))}
          theme={theme}
          onToggleTheme={toggle}
        />
        <main id="main-content">
          <HomeSection />
          <AboutSection />
          <ProjectsSection />
          <ExpertiseSection />
          <ExperienceSection />
          <CredentialsSection />
          <AcademicSection />
          <ContactSection deployment={deployment} />
        </main>
        <Footer />
        <CvSheet open={cvOpen} onClose={() => melt(() => setCvOpen(false))} />
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: personSchema }}
      />
    </>
  );
}

export default App;
