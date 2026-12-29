import { useEffect, useRef } from "react";
import { Printer, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { certifications } from "../../data/credentials";
import { educationItems } from "../../data/education";
import { experienceItems } from "../../data/experience";
import { expertiseCategories } from "../../data/expertise";
import { profile } from "../../data/profile";
import { projects } from "../../data/projects";

interface CvSheetProps {
  open: boolean;
  onClose: () => void;
}

/** Plain one-page CV for a reader with half a minute. Prints as shown. */
export const CvSheet = ({ open, onClose }: CvSheetProps) => {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="cv"
      aria-label={t("cv.title")}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {open ? (
        <>
          <div className="cv__bar">
            <button type="button" onClick={() => window.print()}>
              <Printer size={16} aria-hidden="true" />
              {t("cv.print")}
            </button>
            <button type="button" onClick={onClose}>
              <X size={16} aria-hidden="true" />
              {t("cv.close")}
            </button>
          </div>
          <header>
            <h2>{t("hero.name")}</h2>
            <p>{t("hero.headline")}</p>
            <p className="cv__contact">
              <span>{t("hero.location")}</span>
              <a href={profile.emailUrl}>{profile.email}</a>
              <a href={profile.linkedinUrl}>
                {profile.linkedinUrl.replace("https://www.", "")}
              </a>
              <a href={profile.githubUrl}>
                {profile.githubUrl.replace("https://", "")}
              </a>
            </p>
          </header>

          <section>
            <h3>{t("experience.title")}</h3>
            {experienceItems.map((item) => (
              <div key={item.id} className="cv__entry">
                <h4>
                  {t(item.titleKey)}, {item.company}
                </h4>
                <p className="cv__dates">{t(item.dateKey)}</p>
                <p>{t(item.descriptionKey)}</p>
              </div>
            ))}
          </section>

          <section>
            <h3>{t("cv.technologies")}</h3>
            {expertiseCategories.map((category) => (
              <p key={category.id}>
                <strong>{t(category.titleKey)}:</strong>{" "}
                {category.technologies.join(", ")}
              </p>
            ))}
          </section>

          <section>
            <h3>{t("projects.title")}</h3>
            {projects.map((project) => (
              <p key={project.id}>
                <strong>
                  <a href={project.repoUrl}>{project.shortName}</a>:
                </strong>{" "}
                {t(`${project.translationKey}.tagline`)}
              </p>
            ))}
          </section>

          <div className="cv__columns">
            <section>
              <h3>{t("academic.education.title")}</h3>
              {educationItems.map((item) => (
                <p key={item.id}>
                  {t(item.titleKey)}, {t(item.institutionKey)},{" "}
                  {t(item.periodKey)}
                </p>
              ))}
            </section>
            <section>
              <h3>{t("credentials.certificationsTitle")}</h3>
              {certifications.map((item) => (
                <p key={item.id}>{item.name}</p>
              ))}
            </section>
          </div>
        </>
      ) : null}
    </dialog>
  );
};
