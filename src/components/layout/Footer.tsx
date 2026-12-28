import { useTranslation } from "react-i18next";
import { SocialLinks } from "../ui/SocialLinks";

export const Footer = () => {
  const { t } = useTranslation();
  return (
    <footer className="site-footer on-sky">
      <p>{t("footer.copyright")}</p>
      <SocialLinks />
      <a href="#home" className="text-link">
        {t("footer.backToTop")}
      </a>
    </footer>
  );
};
