import { useTranslation } from "react-i18next";
import { TechLine } from "../components/common/TechLine";
import { Step } from "../components/schematic/Step";
import { experienceItems } from "../data/experience";
import type { StepId } from "../schematic/steps";

/** Oldest role first: the drawing grows with the career. */
const chronological = [...experienceItems].reverse();

export const ExperienceSection = () => {
  const { t } = useTranslation();

  return (
    <section id="experience">
      {chronological.map((item, index) => (
        <Step
          key={item.id}
          step={`experience-${item.id}` as StepId}
          layout="band"
        >
          {index === 0 ? (
            <div className="section-intro">
              <h2>{t("experience.title")}</h2>
              <p className="muted">{t("experience.subtitle")}</p>
            </div>
          ) : null}
          <article className="split">
            <div>
              <h3 className="title">{t(item.titleKey)}</h3>
              <p className="lead">
                {item.company}, {t(item.dateKey)}
              </p>
            </div>
            <div>
              <p className="muted">{t(item.descriptionKey)}</p>
              <TechLine items={item.tags ?? []} />
            </div>
          </article>
        </Step>
      ))}
    </section>
  );
};
