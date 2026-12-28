import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ExternalLink } from "../components/common/ExternalLink";
import { InteractiveLink } from "../components/common/InteractiveButton";
import { OrcidIcon } from "../components/icons/BrandIcons";
import { educationItems } from "../data/education";
import { profile } from "../data/profile";
import { publicationItems } from "../data/publications";

export const AcademicSection = () => {
  const { t } = useTranslation();
  const teachingAreas = t("academic.teaching.areas", {
    returnObjects: true,
  }) as string[];

  return (
    <section id="academic" className="wrap block">
      <div className="section-head">
        <h2 className="heading">{t("academic.title")}</h2>
        <p className="lead">{t("academic.subtitle")}</p>
      </div>
      <div className="columns">
        <div>
          <h3 className="subtitle">{t("academic.education.title")}</h3>
          <ul>
            {educationItems.map((item) => (
              <li key={item.id} className="row">
                <span>
                  <span>{t(item.titleKey)}</span>
                  <small>
                    {t(item.institutionKey)}, {t(item.periodKey)}
                  </small>
                </span>
              </li>
            ))}
          </ul>

          <h3 className="subtitle">{t("academic.teaching.title")}</h3>
          <ul>
            {teachingAreas.map((area) => (
              <li key={area} className="row">
                {area}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="subtitle">{t("academic.publications.title")}</h3>
          <ul>
            {publicationItems.map((publication) => (
              <li key={publication.id}>
                <ExternalLink
                  href={publication.url}
                  aria-label={`${t("academic.publications.read")}: ${publication.title}`}
                  className="row row--link"
                >
                  <span>
                    <span>{publication.title}</span>
                    <small>{publication.subtitle}</small>
                  </span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </ExternalLink>
              </li>
            ))}
          </ul>
          <InteractiveLink
            href={profile.orcidUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6"
          >
            <OrcidIcon className="h-4 w-4" />
            {t("academic.publications.viewOrcid")}
          </InteractiveLink>
        </div>
      </div>
    </section>
  );
};
