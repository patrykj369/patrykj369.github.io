import { useTranslation } from "react-i18next";
import { ArrowUpRight } from "lucide-react";
import { Container } from "../components/common/Container";
import { getInteractiveCardClasses } from "../components/common/interactiveCardStyles";
import { SectionReveal } from "../components/common/SectionReveal";
import { SectionHeading } from "../components/common/SectionHeading";
import {
  certifications,
  courseCategories,
  type CredentialItem,
} from "../data/credentials";

const CertificationText = ({
  certification,
}: {
  certification: CredentialItem;
}) => (
  <div>
    <h4 className="text-pretty font-semibold text-[var(--color-text)]">
      {certification.name}
    </h4>
    {certification.provider ? (
      <p className="mt-2 text-sm text-[var(--color-text-muted)]">
        {certification.provider}
      </p>
    ) : null}
  </div>
);

export const CredentialsSection = () => {
  const { t } = useTranslation();

  return (
    <SectionReveal id="credentials">
      <Container>
        <SectionHeading
          title={t("credentials.title")}
          subtitle={t("credentials.subtitle")}
        />

        <h3 className="mb-5 text-xl font-semibold text-[var(--color-text)]">
          {t("credentials.certificationsTitle")}
        </h3>
        <ul className="grid gap-px overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-border)] lg:grid-cols-5">
          {certifications.map((certification) => (
            <li
              key={certification.id}
              className="bg-[var(--color-bg-elevated)]"
            >
              {certification.url ? (
                <a
                  href={certification.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("credentials.certificationLinkLabel", {
                    name: certification.name,
                  })}
                  className="group/cert flex h-full cursor-pointer justify-between gap-4 p-5 transition-colors duration-200 hover:bg-[var(--color-surface-strong)] focus-visible:-outline-offset-2 lg:min-h-44 lg:flex-col"
                >
                  <CertificationText certification={certification} />
                  <ArrowUpRight
                    size={18}
                    className="shrink-0 text-[var(--color-cyan)] transition-transform duration-200 group-hover/cert:-translate-y-0.5 group-hover/cert:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>
              ) : (
                <div className="p-5">
                  <CertificationText certification={certification} />
                </div>
              )}
            </li>
          ))}
        </ul>

        <h3 className="mt-14 text-xl font-semibold text-[var(--color-text)]">
          {t("credentials.courses.title")}
        </h3>
        <div className="mt-5 grid gap-3">
          {courseCategories.map((category) => (
            <details
              key={category.id}
              className={getInteractiveCardClasses("group px-5 py-4 md:px-6")}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left marker:content-none">
                <div>
                  <h4 className="text-lg font-semibold text-[var(--color-text)]">
                    {t(category.titleKey)}
                  </h4>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    {t("credentials.courses.itemsCount", {
                      count: category.courses.length,
                    })}
                  </p>
                </div>
                <span
                  className="text-xl text-[var(--color-cyan)] transition duration-200 group-open:rotate-45 [@media(hover:hover)_and_(pointer:fine)]:group-hover/card:translate-x-[2px]"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>

              <ul className="mt-4 grid gap-2 border-t md:grid-cols-2 border-[var(--color-border)] pt-4 text-sm text-[var(--color-text-muted)]">
                {category.courses.map((course) => (
                  <li key={course.id}>
                    {course.url ? (
                      <a
                        href={course.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("credentials.courseLinkLabel", {
                          name: course.name,
                        })}
                        className="block h-full rounded-lg bg-[rgba(133,176,230,0.07)] px-4 py-3 cursor-pointer transition-colors duration-200 hover:bg-[rgba(133,176,230,0.15)]"
                      >
                        <p className="text-[var(--color-text)]">
                          {course.name}
                        </p>
                        <p className="mt-1 text-sm text-[var(--color-text-subtle)]">
                          {course.provider}
                        </p>
                      </a>
                    ) : (
                      <article className="h-full rounded-lg bg-[rgba(133,176,230,0.07)] px-4 py-3">
                        <p className="text-[var(--color-text)]">
                          {course.name}
                        </p>
                        <p className="mt-1 text-sm text-[var(--color-text-subtle)]">
                          {course.provider}
                        </p>
                      </article>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </Container>
    </SectionReveal>
  );
};
