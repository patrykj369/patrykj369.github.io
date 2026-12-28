import type { PropsWithChildren } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { profile } from "../data/profile";
import { publicationItems } from "../data/publications";
import { educationItems } from "../data/education";
import { Container } from "../components/common/Container";
import { getInteractiveButtonClasses } from "../components/common/interactiveButtonStyles";
import { SectionReveal } from "../components/common/SectionReveal";
import { SectionHeading } from "../components/common/SectionHeading";
import { OrcidIcon } from "../components/icons/BrandIcons";

const Column = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <div>
    <h3 className="display border-b border-[var(--color-border-active)] pb-4 text-2xl text-[var(--color-text)]">
      {title}
    </h3>
    {children}
  </div>
);

const rowClassName = "border-b border-[var(--color-border)] py-4";

export const AcademicSection = () => {
  const { t } = useTranslation();
  const teachingAreas = t("academic.teaching.areas", {
    returnObjects: true,
  }) as string[];

  return (
    <SectionReveal id="academic">
      <Container>
        <SectionHeading
          title={t("academic.title")}
          subtitle={t("academic.subtitle")}
        />
        <div className="grid gap-12 lg:grid-cols-[1fr_0.8fr_1.2fr] lg:gap-10">
          <Column title={t("academic.education.title")}>
            <ul>
              {educationItems.map((item) => (
                <li key={item.id} className={rowClassName}>
                  <p className="font-medium text-[var(--color-text)]">
                    {t(item.titleKey)}
                  </p>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    {t(item.institutionKey)}
                  </p>
                  <p className="text-sm text-[var(--color-text-subtle)]">
                    {t(item.periodKey)}
                  </p>
                </li>
              ))}
            </ul>
          </Column>

          <Column title={t("academic.teaching.title")}>
            <ul>
              {teachingAreas.map((area) => (
                <li
                  key={area}
                  className={`${rowClassName} text-[var(--color-text)]`}
                >
                  {area}
                </li>
              ))}
            </ul>
          </Column>

          <Column title={t("academic.publications.title")}>
            <ul>
              {publicationItems.map((publication) => (
                <li key={publication.id} className={rowClassName}>
                  <p className="font-medium text-[var(--color-text)]">
                    {publication.title}
                  </p>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    {publication.subtitle}
                  </p>
                  <a
                    href={publication.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${t("academic.publications.read")}: ${publication.title}`}
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--color-cyan)] underline-offset-4 hover:underline"
                  >
                    {t("academic.publications.read")}
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <a
              href={profile.orcidUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={getInteractiveButtonClasses({
                variant: "secondary",
                className: "mt-6",
              })}
            >
              <OrcidIcon className="h-4 w-4 text-[var(--color-cyan)]" />
              {t("academic.publications.viewOrcid")}
            </a>
          </Column>
        </div>
      </Container>
    </SectionReveal>
  );
};
