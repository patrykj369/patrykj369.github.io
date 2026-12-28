import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ExternalLink } from "../components/common/ExternalLink";
import {
  certifications,
  courseCategories,
  type CredentialItem,
} from "../data/credentials";

const CredentialRow = ({
  item,
  labelKey,
}: {
  item: CredentialItem;
  labelKey: string;
}) => {
  const { t } = useTranslation();
  const text = (
    <span>
      <span>{item.name}</span>
      {item.provider ? <small>{item.provider}</small> : null}
    </span>
  );

  return item.url ? (
    <ExternalLink
      href={item.url}
      aria-label={t(labelKey, { name: item.name })}
      className="row row--link"
    >
      {text}
      <ArrowUpRight size={16} aria-hidden="true" />
    </ExternalLink>
  ) : (
    <div className="row">{text}</div>
  );
};

export const CredentialsSection = () => {
  const { t } = useTranslation();

  return (
    <section id="credentials" className="wrap block">
      <div className="section-head">
        <h2 className="heading">{t("credentials.title")}</h2>
        <p className="lead">{t("credentials.subtitle")}</p>
      </div>
      <div className="columns">
        <div>
          <h3 className="subtitle">{t("credentials.certificationsTitle")}</h3>
          <ul>
            {certifications.map((item) => (
              <li key={item.id}>
                <CredentialRow
                  item={item}
                  labelKey="credentials.certificationLinkLabel"
                />
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="subtitle">{t("credentials.courses.title")}</h3>
          {courseCategories.map((category) => (
            <details key={category.id} className="courses">
              <summary>
                <span>{t(category.titleKey)}</span>
                <small>
                  {t("credentials.courses.itemsCount", {
                    count: category.courses.length,
                  })}
                </small>
              </summary>
              <ul>
                {category.courses.map((item) => (
                  <li key={item.id}>
                    <CredentialRow
                      item={item}
                      labelKey="credentials.courseLinkLabel"
                    />
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};
