import { useTranslation } from "react-i18next";

export const AboutSection = () => {
  const { t } = useTranslation();
  const facts = t("about.facts", { returnObjects: true }) as string[];

  return (
    <section id="about" className="wrap about">
      <div className="about__text">
        <h2 className="eyeline">{t("about.title")}</h2>
        <p className="statement">{t("about.subtitle")}</p>
        <div className="prose">
          <p>{t("about.paragraph1")}</p>
          <p>{t("about.paragraph2")}</p>
          <p>{t("about.paragraph3")}</p>
        </div>
      </div>
      <figure className="about__photo">
        <img
          src="/images/portrait.webp"
          alt={t("hero.name")}
          width={1000}
          height={1000}
          loading="lazy"
        />
        <figcaption>{t("hero.location")}</figcaption>
      </figure>
      <ul className="facts">
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
    </section>
  );
};
