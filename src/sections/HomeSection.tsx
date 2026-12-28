import type { RefObject } from "react";
import { ArrowDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { InteractiveLink } from "../components/common/InteractiveButton";
import { Step } from "../components/schematic/Step";
import { DeploymentStatus } from "../components/ui/DeploymentStatus";
import { SocialLinks } from "../components/ui/SocialLinks";
import type { Deployment } from "../hooks/useDeployment";

interface HomeSectionProps {
  nameRef: RefObject<HTMLHeadingElement | null>;
  deployment: Deployment | null;
}

export const HomeSection = ({ nameRef, deployment }: HomeSectionProps) => {
  const { t } = useTranslation();

  return (
    <section id="home">
      <h1 ref={nameRef} className="ground-name">
        <span>{t("hero.hello")}</span> {t("hero.name")}
      </h1>
      <Step step="home" layout="band" className="step--home">
        <div className="home">
          <p className="home__headline">{t("hero.headline")}</p>
          <div>
            <p className="muted">{t("hero.description")}</p>
            <p className="home__place">{t("hero.location")}</p>
          </div>
          <div className="home__actions">
            <div className="button-row">
              <InteractiveLink href="#projects" variant="primary">
                {t("hero.featuredProject")}
                <ArrowDown size={16} aria-hidden="true" />
              </InteractiveLink>
              <InteractiveLink href="#contact">
                {t("hero.contactButton")}
              </InteractiveLink>
            </div>
            <SocialLinks />
          </div>
        </div>
        <div className="home__status">
          {deployment ? <DeploymentStatus deployment={deployment} /> : null}
          <p className="home__hint">{t("schematic.hint")}</p>
        </div>
      </Step>
    </section>
  );
};
