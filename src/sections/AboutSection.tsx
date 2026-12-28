import { useTranslation } from "react-i18next";
import { Step } from "../components/schematic/Step";

export const AboutSection = () => {
  const { t } = useTranslation();
  const facts = t("about.facts", { returnObjects: true }) as string[];

  return (
    <section id="about">
      <Step step="about">
        <div className="about__head">
          <h2 className="title">{t("about.title")}</h2>
          <img
            src="/images/profile.webp"
            alt={t("hero.name")}
            width={640}
            height={640}
            className="about__photo"
          />
        </div>
        <p className="lead">{t("about.subtitle")}</p>
        <div className="prose">
          <p>{t("about.paragraph1")}</p>
          <p>{t("about.paragraph2")}</p>
          <p>{t("about.paragraph3")}</p>
        </div>
        <ul className="facts">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </Step>
    </section>
  );
};
