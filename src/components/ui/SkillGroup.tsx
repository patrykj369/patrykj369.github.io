import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExpertiseCategory } from "../../data/expertise";
import { projects } from "../../data/projects";

const projectsUsing = (technology: string) =>
  projects.filter(({ technologies }) => technologies.includes(technology));

/** Technologies set as large text. Those used in a project lead to it. */
export const SkillGroup = ({ category }: { category: ExpertiseCategory }) => {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(
    () =>
      category.technologies.find((item) => projectsUsing(item).length > 0) ??
      null,
  );

  return (
    <article className="skill">
      <div className="skill__about">
        <div className="skill__intro">
          <h3>{t(category.titleKey)}</h3>
          <p className="muted">{t(category.descriptionKey)}</p>
        </div>
        {selected ? (
          <div className="skill__used" aria-live="polite">
            <p>
              <strong>{selected}</strong>, {t("expertise.usedIn")}
            </p>
            <p key={selected}>
              {projectsUsing(selected).map(({ slug, shortName }) => (
                <a key={slug} href={`#${slug}`} className="text-link">
                  {shortName}
                </a>
              ))}
            </p>
          </div>
        ) : null}
      </div>
      <ul>
        {category.technologies.map((technology) => (
          <li key={technology}>
            {projectsUsing(technology).length > 0 ? (
              <button
                type="button"
                aria-pressed={technology === selected}
                onClick={() => setSelected(technology)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setSelected(technology);
                }}
              >
                {technology}
              </button>
            ) : (
              technology
            )}
          </li>
        ))}
      </ul>
    </article>
  );
};
