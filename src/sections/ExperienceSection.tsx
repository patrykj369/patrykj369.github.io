import { useTranslation } from "react-i18next";
import { TechLine } from "../components/common/TechLine";
import { experienceItems } from "../data/experience";

export const ExperienceSection = () => {
  const { t } = useTranslation();

  return (
    <section id="experience" className="wrap block">
      <div className="section-head">
        <h2 className="heading">{t("experience.title")}</h2>
        <p className="lead">{t("experience.subtitle")}</p>
      </div>
      <ol className="career">
        {experienceItems.map((item) => (
          <li key={item.id} className="job">
            <p className="job__year" aria-hidden="true">
              {item.since}
            </p>
            <div>
              <h3>{t(item.titleKey)}</h3>
              <p>{item.company}</p>
              <p className="muted">{t(item.dateKey)}</p>
              <p className="job__text">{t(item.descriptionKey)}</p>
              <TechLine items={item.tags ?? []} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};
