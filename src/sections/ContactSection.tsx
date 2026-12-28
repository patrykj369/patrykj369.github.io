import { AtSign } from "lucide-react";
import { useTranslation } from "react-i18next";
import { InteractiveLink } from "../components/common/InteractiveButton";
import { LinkedInIcon } from "../components/icons/BrandIcons";
import { Step } from "../components/schematic/Step";
import { DeploymentStatus } from "../components/ui/DeploymentStatus";
import { profile } from "../data/profile";
import type { Deployment } from "../hooks/useDeployment";

interface ContactSectionProps {
  deployment: Deployment | null;
}

export const ContactSection = ({ deployment }: ContactSectionProps) => {
  const { t } = useTranslation();

  return (
    <section id="contact">
      <Step step="contact" className="contact">
        <h2 className="title">{t("contact.title")}</h2>
        <p className="lead">{t("contact.description")}</p>
        <div className="button-row mt-5">
          <InteractiveLink
            href={profile.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="primary"
          >
            {t("contact.button")}
            <LinkedInIcon className="h-4 w-4" />
          </InteractiveLink>
          <InteractiveLink href={profile.emailUrl}>
            {t("contact.emailButton")}
            <AtSign size={16} aria-hidden="true" />
          </InteractiveLink>
        </div>
        {deployment ? (
          <div className="this-page">
            <h3>{t("deployment.title")}</h3>
            <DeploymentStatus deployment={deployment} detailed />
          </div>
        ) : null}
      </Step>
    </section>
  );
};
