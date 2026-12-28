import { useTranslation } from "react-i18next";
import { AtSign } from "lucide-react";
import { profile } from "../data/profile";
import { Container } from "../components/common/Container";
import { InteractiveLink } from "../components/common/InteractiveButton";
import { SectionReveal } from "../components/common/SectionReveal";
import { LinkedInIcon } from "../components/icons/BrandIcons";
import { InfrastructureCanvas } from "../components/scene/InfrastructureCanvas";

export const ContactSection = () => {
  const { t } = useTranslation();

  return (
    <SectionReveal
      id="contact"
      className="relative isolate overflow-hidden py-32 md:py-52"
    >
      <InfrastructureCanvas active ambient className="contact__field" />
      <Container className="text-center">
        <h2 className="display mx-auto max-w-4xl text-[clamp(1.6rem,3.4vw,2.75rem)] leading-[1.12] text-[var(--color-text)]">
          {t("contact.title")}
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-[#c2d1e4]">
          {t("contact.description")}
        </p>
        <div className="mx-auto mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <InteractiveLink
            href={profile.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="primary"
          >
            {t("contact.button")}
            <LinkedInIcon className="h-4 w-4" />
          </InteractiveLink>
          <InteractiveLink href={profile.emailUrl} variant="secondary">
            {t("contact.emailButton")}
            <AtSign
              size={16}
              className="text-[var(--color-cyan)]"
              aria-hidden="true"
            />
          </InteractiveLink>
        </div>
      </Container>
    </SectionReveal>
  );
};
