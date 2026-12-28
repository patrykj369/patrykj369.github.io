import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ExternalLink } from "../components/common/ExternalLink";
import { Step } from "../components/schematic/Step";
import {
  certifications,
  courseCategories,
  type CredentialItem,
} from "../data/credentials";
import { useSchematic } from "../schematic/context";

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
  const { setCourse } = useSchematic();

  return (
    <section id="credentials">
      <Step step="credentials">
        <h2 className="title">{t("credentials.title")}</h2>
        <p className="lead">{t("credentials.subtitle")}</p>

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
                <li
                  key={item.id}
                  onPointerEnter={() => setCourse(item.id)}
                  onPointerLeave={() => setCourse(null)}
                  onFocus={() => setCourse(item.id)}
                  onBlur={() => setCourse(null)}
                >
                  <CredentialRow
                    item={item}
                    labelKey="credentials.courseLinkLabel"
                  />
                </li>
              ))}
            </ul>
          </details>
        ))}
      </Step>
    </section>
  );
};
