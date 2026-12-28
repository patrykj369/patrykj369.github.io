import { useTranslation } from "react-i18next";
import { Container } from "../components/common/Container";
import { SectionReveal } from "../components/common/SectionReveal";
import { SectionHeading } from "../components/common/SectionHeading";

export const AboutSection = () => {
  const { t } = useTranslation();
  const facts = t("about.facts", { returnObjects: true }) as string[];

  return (
    <SectionReveal id="about">
      <Container>
        <SectionHeading
          title={t("about.title")}
          subtitle={t("about.subtitle")}
        />
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div className="space-y-5 text-pretty text-[var(--color-text-muted)]">
            <p className="text-lg text-[var(--color-text)] md:text-xl">
              {t("about.paragraph1")}
            </p>
            <p>{t("about.paragraph2")}</p>
            <p>{t("about.paragraph3")}</p>
          </div>
          <ul className="self-start border-t border-[var(--color-border-active)]">
            {facts.map((fact) => (
              <li
                key={fact}
                className="display border-b border-[var(--color-border)] py-5 text-xl leading-tight text-[var(--color-text)] md:text-2xl"
              >
                {fact}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </SectionReveal>
  );
};
