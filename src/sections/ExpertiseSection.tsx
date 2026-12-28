import { useTranslation } from "react-i18next";
import { TechLine } from "../components/common/TechLine";
import { Step } from "../components/schematic/Step";
import { expertiseCategories } from "../data/expertise";

export const ExpertiseSection = () => {
  const { t } = useTranslation();

  return (
    <section id="expertise">
      {expertiseCategories.map((category, index) => (
        <Step key={category.id} step={`expertise-${category.id}`} layout="band">
          {index === 0 ? (
            <div className="section-intro">
              <h2>{t("expertise.title")}</h2>
              <p className="muted">
                {t("expertise.subtitle")} {t("schematic.evidence")}
              </p>
            </div>
          ) : null}
          <div className="split">
            <div>
              <h3 className="title">{t(category.titleKey)}</h3>
              <p className="muted">{t(category.descriptionKey)}</p>
            </div>
            <TechLine items={category.technologies} />
          </div>
        </Step>
      ))}
    </section>
  );
};
