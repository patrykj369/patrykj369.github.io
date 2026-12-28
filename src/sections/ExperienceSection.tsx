import { useTranslation } from "react-i18next";
import { Container } from "../components/common/Container";
import { SectionReveal } from "../components/common/SectionReveal";
import { SectionHeading } from "../components/common/SectionHeading";
import { TimelineItem } from "../components/ui/TimelineItem";
import { experienceItems } from "../data/experience";

export const ExperienceSection = () => {
  const { t } = useTranslation();

  return (
    <SectionReveal id="experience">
      <Container>
        <SectionHeading
          title={t("experience.title")}
          subtitle={t("experience.subtitle")}
        />
        {/* Reads like a commit graph: parallel roles branch off the main line. */}
        <div className="career grid gap-4 md:gap-5">
          {experienceItems.map((item) => (
            <div
              key={item.id}
              className="career__entry"
              data-parallel={item.parallel}
            >
              <span className="career__line" aria-hidden="true" />
              {item.parallel ? (
                <svg
                  className="career__branch"
                  viewBox="0 0 24 60"
                  aria-hidden="true"
                >
                  <path d="M23 0 V14 C23 40 1 28 1 60" />
                </svg>
              ) : null}
              <span className="career__commit" aria-hidden="true" />
              <TimelineItem
                heading={t(item.titleKey)}
                company={item.company}
                period={t(item.dateKey)}
                description={t(item.descriptionKey)}
                tags={item.tags ?? []}
              />
            </div>
          ))}
        </div>
      </Container>
    </SectionReveal>
  );
};
