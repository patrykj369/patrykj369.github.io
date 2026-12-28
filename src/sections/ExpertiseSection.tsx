import { useTranslation } from "react-i18next";
import { SkillGroup } from "../components/ui/SkillGroup";
import { expertiseCategories } from "../data/expertise";

export const ExpertiseSection = () => {
  const { t } = useTranslation();

  return (
    <section id="expertise" className="wrap block">
      <div className="section-head">
        <h2 className="heading">{t("expertise.title")}</h2>
        <p className="lead">
          {t("expertise.subtitle")} {t("expertise.hint")}
        </p>
      </div>
      {expertiseCategories.map((category) => (
        <SkillGroup key={category.id} category={category} />
      ))}
    </section>
  );
};
