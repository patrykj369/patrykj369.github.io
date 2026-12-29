import { useTranslation } from "react-i18next";
import { IconButton } from "../common/IconButton";
import { useLanguage } from "../../hooks/useLanguage";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import type { SupportedLanguage } from "../../i18n";

export const LanguageSwitcher = () => {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  // A narrow header has room for one button: the language to switch to.
  const narrow = useMediaQuery("(max-width: 560px)");

  if (narrow) {
    const other: SupportedLanguage = language === "pl" ? "en" : "pl";
    return (
      <IconButton
        onClick={() => void setLanguage(other)}
        aria-label={t("accessibility.switchLanguage")}
      >
        {other.toUpperCase()}
      </IconButton>
    );
  }

  return (
    <div
      role="group"
      aria-label={t("accessibility.languageSelection")}
      className="flex items-center gap-1"
    >
      {(["pl", "en"] as SupportedLanguage[]).map((code) => (
        <IconButton
          key={code}
          active={language === code}
          onClick={() => void setLanguage(code)}
          aria-pressed={language === code}
          className="h-11 min-w-11"
        >
          {code.toUpperCase()}
        </IconButton>
      ))}
    </div>
  );
};
