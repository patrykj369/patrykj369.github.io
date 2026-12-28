import { useTranslation } from "react-i18next";
import { Container } from "../components/common/Container";
import { getInteractiveCardClasses } from "../components/common/interactiveCardStyles";
import { SectionReveal } from "../components/common/SectionReveal";
import { SectionHeading } from "../components/common/SectionHeading";
import { TechList } from "../components/common/TechList";
import { ExpertiseScene } from "../components/expertise/ExpertiseScene";
import { expertiseCategories } from "../data/expertise";

export const ExpertiseSection = () => {
  const { t } = useTranslation();

  return (
    <SectionReveal id="expertise">
      <Container>
        <SectionHeading
          title={t("expertise.title")}
          subtitle={t("expertise.subtitle")}
        />
        <div className="grid items-stretch gap-4 md:auto-rows-fr md:grid-cols-2 md:gap-5">
          {expertiseCategories.map((category) => (
            <article
              key={category.id}
              className={getInteractiveCardClasses("flex h-full flex-col")}
            >
              <div className="h-52 bg-[radial-gradient(60%_80%_at_50%_60%,rgba(47,140,255,0.2),transparent)] p-5 md:h-60">
                <ExpertiseScene id={category.id} />
              </div>
              <div className="p-6 pt-3 md:p-8 md:pt-3">
                <h3 className="display text-2xl leading-tight text-[var(--color-text)]">
                  {t(category.titleKey)}
                </h3>
                <p className="mt-3 text-[var(--color-text-muted)]">
                  {t(category.descriptionKey)}
                </p>
                <TechList items={category.technologies} className="mt-5" />
              </div>
            </article>
          ))}
        </div>
      </Container>
    </SectionReveal>
  );
};
