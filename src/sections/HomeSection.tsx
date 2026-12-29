import { useTranslation } from "react-i18next";
import { InteractiveLink } from "../components/common/InteractiveButton";
import { ScrollCue } from "../components/ui/ScrollCue";
import { SocialLinks } from "../components/ui/SocialLinks";

export const HomeSection = () => {
  const { t } = useTranslation();

  return (
    <section id="home" className="home on-sky">
      <div className="home__view">
        <div className="home__title">
          <h1>
            <small>{t("hero.hello")}</small> {t("hero.name")}
          </h1>
          <p>{t("hero.headline")}</p>
        </div>
        <div className="home__foot">
          <p>{t("hero.description")}</p>
          <ScrollCue />
          <div className="home__actions">
            <SocialLinks />
            <InteractiveLink href="#projects" variant="primary">
              {t("hero.featuredProject")}
            </InteractiveLink>
            <InteractiveLink href="#contact">
              {t("hero.contactButton")}
            </InteractiveLink>
          </div>
        </div>
      </div>
    </section>
  );
};
