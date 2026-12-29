import { useTranslation } from "react-i18next";

/** A small container on a parachute that shows the way down the page. */
export const ScrollCue = () => {
  const { t } = useTranslation();
  const label = t("hero.scroll");

  return (
    <a href="#about" className="scroll-cue" aria-label={label} title={label}>
      <svg viewBox="0 0 40 72" fill="none" aria-hidden="true">
        <g className="scroll-cue__drop">
          <path
            d="M7 15 16.5 28M16 15l2.5 13M24 15l-2.5 13M33 15l-9.5 13"
            stroke="currentColor"
            strokeOpacity="0.8"
          />
          <path
            d="M6 15.5C6 7.5 12 2 20 2s14 5.5 14 13.5q-4.7-3-9.3 0-4.7-3-9.4 0-4.6-3-9.3 0Z"
            fill="currentColor"
          />
          <rect x="12" y="28" width="16" height="10" rx="1" fill="#e8843c" />
          <path
            d="M16 30.5v5M20 30.5v5M24 30.5v5"
            stroke="#071a38"
            strokeOpacity="0.55"
          />
        </g>
        <path
          d="m12 60 8 8 8-8"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </a>
  );
};
