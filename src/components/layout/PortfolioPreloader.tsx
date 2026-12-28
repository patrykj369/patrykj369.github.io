import { m } from "motion/react";
import { useTranslation } from "react-i18next";
import { InteractiveButton } from "../common/InteractiveButton";
import { IsoPlane, IsoRack, type IsoTone } from "../scene/IsoShapes";

const STAGE_TONES: IsoTone[] = ["azure", "cyan", "violet"];

interface PortfolioPreloaderProps {
  progress: number;
  stageIndex: number;
  onSkip: () => void;
}

export const PortfolioPreloader = ({
  progress,
  stageIndex,
  onSkip,
}: PortfolioPreloaderProps) => {
  const { t } = useTranslation();
  const stages = [
    t("intro.stages.azure"),
    t("intro.stages.automation"),
    t("intro.stages.interface"),
  ];

  return (
    <m.div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[var(--color-bg)] px-4"
      initial={{ opacity: 1, y: 0 }}
      animate={progress >= 100 ? { opacity: 0, y: -20 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: "easeOut" }}
      aria-busy="true"
    >
      <div className="w-full max-w-md">
        <svg
          viewBox="-110 -150 220 232"
          className="mx-auto w-52"
          aria-hidden="true"
        >
          <IsoPlane
            x={-1.7}
            y={-1.7}
            width={3.4}
            depth={3.4}
            stroke="#2f8cff"
            fill="rgba(47,140,255,0.1)"
            dashed
          />
          {STAGE_TONES.map((tone, index) => {
            const share = Math.min(1, Math.max(0, progress / 33 - index));
            return share > 0 ? (
              <g
                key={tone}
                opacity={share}
                transform={`translate(0 ${-46 * (1 - share) ** 2})`}
              >
                <IsoRack
                  x={0}
                  y={0}
                  z={index * 36}
                  width={2.2}
                  depth={2.2}
                  height={29}
                  tone={tone}
                />
              </g>
            ) : null;
          })}
        </svg>

        <div role="status" aria-live="polite" className="mt-6 text-center">
          <h2 className="display text-3xl text-[var(--color-text)]">
            {t("intro.title")}
          </h2>
          <p className="mt-3 text-[var(--color-text-muted)]">
            {t("intro.subtitle")}
          </p>
        </div>

        <div
          className="mt-8 h-1 overflow-hidden rounded-full bg-[rgba(255,255,255,0.1)]"
          role="progressbar"
          aria-label={t("intro.progressLabel")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="h-full origin-left bg-[var(--color-cyan)]"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
        <div className="mt-3 flex min-h-11 items-center justify-between gap-4">
          <p className="text-sm text-[var(--color-text)]">
            {stages[stageIndex]}{" "}
            <span className="tabular-nums text-[var(--color-text-muted)]">
              {progress}%
            </span>
          </p>
          <InteractiveButton variant="secondary" onClick={onSkip}>
            {t("intro.skip")}
          </InteractiveButton>
        </div>
      </div>
    </m.div>
  );
};
