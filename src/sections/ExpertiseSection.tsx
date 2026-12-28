import { useTranslation } from "react-i18next";
import { expertiseCategories } from "../data/expertise";

export const ExpertiseSection = () => {
  const { t } = useTranslation();

  return (
    <section id="expertise" className="wrap block">
      <div className="section-head">
        <h2 className="heading">{t("expertise.title")}</h2>
        <p className="lead">{t("expertise.subtitle")}</p>
      </div>
      {expertiseCategories.map((category) => (
        <article key={category.id} className="skill">
          <div>
            <h3>{t(category.titleKey)}</h3>
            <p className="muted">{t(category.descriptionKey)}</p>
          </div>
          <ul>
            {category.technologies.map((technology) => (
              <li key={technology}>{technology}</li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
};
