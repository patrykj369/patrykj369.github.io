import { useTranslation } from "react-i18next";

export const SkipLink = () => {
  const { t } = useTranslation();

  return (
    <a
      href="#main-content"
      className="skip-link fixed left-4 top-2 z-[100] -translate-y-16 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#071a38] transition focus:translate-y-0"
    >
      {t("accessibility.skipToContent")}
    </a>
  );
};
