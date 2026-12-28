import { LazyMotion, domAnimation, m } from "motion/react";
import { PortfolioPreloader } from "./components/layout/PortfolioPreloader";
import { Header } from "./components/layout/Header";
import { Footer } from "./components/layout/Footer";
import { ScrollProgress } from "./components/layout/ScrollProgress";
import { SkipLink } from "./components/common/SkipLink";
import { useActiveSection } from "./hooks/useActiveSection";
import { useIntroLoader } from "./hooks/useIntroLoader";
import { navigation } from "./data/navigation";
import { profile } from "./data/profile";
import { HeroSection } from "./sections/HeroSection";
import { AboutSection } from "./sections/AboutSection";
import { ExpertiseSection } from "./sections/ExpertiseSection";
import { ExperienceSection } from "./sections/ExperienceSection";
import { CredentialsSection } from "./sections/CredentialsSection";
import { ProjectsSection } from "./sections/ProjectsSection";
import { AcademicSection } from "./sections/AcademicSection";
import { ContactSection } from "./sections/ContactSection";
import { useLanguage } from "./hooks/useLanguage";

const sectionIds = navigation.map((item) => item.id);

function App() {
  const activeSection = useActiveSection(sectionIds);
  useLanguage();
  const intro = useIntroLoader();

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

  return (
    <LazyMotion features={domAnimation}>
      {intro.isVisible ? (
        <PortfolioPreloader
          progress={intro.progress}
          stageIndex={intro.stageIndex}
          onSkip={intro.skip}
        />
      ) : null}
      <m.div
        initial={false}
        animate={intro.isReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
        transition={{ duration: 0.26, ease: "easeOut" }}
        data-app-shell
        aria-hidden={intro.isVisible && !intro.isReady ? "true" : undefined}
        inert={intro.isVisible && !intro.isReady}
        className={
          intro.isVisible && !intro.isReady ? "pointer-events-none" : ""
        }
      >
        <SkipLink />
        <ScrollProgress />
        <Header activeSection={activeSection} />
        <m.main id="main-content" aria-busy={intro.isVisible}>
          <HeroSection ready={intro.isReady} />
          <AboutSection />
          <ExpertiseSection />
          <ExperienceSection />
          <CredentialsSection />
          <ProjectsSection />
          <AcademicSection />
          <ContactSection />
        </m.main>
        <Footer />
      </m.div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: personSchema }}
      />
    </LazyMotion>
  );
}

export default App;
