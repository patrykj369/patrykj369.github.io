import { useAnimationFrame } from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useTranslation } from "react-i18next";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { AssetIcon } from "../icons/TechnologyIcons";
import { orbitTechnologies } from "./orbitTechnologies";

interface HeroTechnologyOrbitProps {
  /** Marks the ground point under the portrait, used as the scene origin. */
  anchorRef: RefObject<HTMLDivElement | null>;
}

const iconClassName = "h-4 w-4 shrink-0 text-[var(--color-cyan)]";
const CYCLE_MS = 64000;
const PI2 = Math.PI * 2;
const ORBIT_COLORS = [
  "rgba(47,140,255,0.75)",
  "rgba(45,212,191,0.55)",
  "rgba(151,169,194,0.38)",
];
/** Horizontal radii as a share of the container width. */
const ORBIT_RADII = [0.272, 0.363, 0.44];
/**
 * All orbits share one angular speed, so these angles guarantee that labels
 * never cover each other during the whole revolution.
 */
const ORBIT_ANGLES = [
  [0.13, 1.45, 3.26],
  [4.37, 5.1, 2.45],
  [3.78, 5.71, 0.9, 1.86],
];

const chips = orbitTechnologies.flatMap((technologies, orbit) =>
  technologies.map((technology, index) => ({
    ...technology,
    orbit,
    angle: ORBIT_ANGLES[orbit][index],
  })),
);

export const HeroTechnologyOrbit = ({
  anchorRef,
}: HeroTechnologyOrbitProps) => {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [size, setSize] = useState(540);
  const [hasProfileImage, setHasProfileImage] = useState(true);

  const placeChips = useCallback(
    (elapsed: number) => {
      const turn = (elapsed / CYCLE_MS) * PI2;
      chips.forEach((chip, index) => {
        const node = chipRefs.current[index];
        if (!node) {
          return;
        }
        const angle = chip.angle + turn;
        const depth = (Math.sin(angle) + 1) / 2;
        const radius = ORBIT_RADII[chip.orbit] * size;
        const x = Math.cos(angle) * radius;
        const y = (Math.sin(angle) * radius) / 2;
        node.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${0.86 + depth * 0.14})`;
        node.style.opacity = `${0.55 + depth * 0.45}`;
        // The rear half of every orbit passes behind the portrait.
        node.style.zIndex = depth < 0.5 ? "5" : "20";
      });
    },
    [size],
  );

  useEffect(() => {
    const target = containerRef.current;
    if (!target || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(() => setSize(target.clientWidth));
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => placeChips(0), [placeChips]);

  useAnimationFrame((time) => {
    if (!reducedMotion && window.scrollY < window.innerHeight * 1.5) {
      placeChips(time);
    }
  });

  const compact = size < 440;

  return (
    <div
      ref={containerRef}
      className="hero-orbit"
      data-reduced-motion={reducedMotion}
    >
      <div className="hero-orbit__stage" aria-hidden="true">
        <div ref={anchorRef} className="hero-orbit__anchor" />
        <div className="hero-orbit__glow" />

        {ORBIT_RADII.map((radius, index) => (
          <div
            key={radius}
            data-testid="hero-orbit-ring"
            className="hero-orbit__ring"
            style={{
              width: `${radius * 200}%`,
              borderColor: ORBIT_COLORS[index],
            }}
          />
        ))}

        {chips.map(({ name, icon: Icon, asset }, index) => (
          <div
            key={name}
            ref={(node) => {
              chipRefs.current[index] = node;
            }}
            className="hero-orbit__chip"
          >
            <span className="hero-orbit__stem" />
            <span
              className="hero-orbit__label"
              data-compact={compact || undefined}
            >
              {Icon ? (
                <Icon className={iconClassName} />
              ) : (
                <AssetIcon file={asset} className={iconClassName} />
              )}
              {name}
            </span>
          </div>
        ))}

        <div className="hero-orbit__portrait">
          {hasProfileImage ? (
            <img
              src="/images/profile.webp"
              alt={t("hero.name")}
              width={480}
              height={480}
              fetchPriority="high"
              onError={() => setHasProfileImage(false)}
            />
          ) : (
            <span>PJ</span>
          )}
        </div>
      </div>

      <ul className="sr-only">
        {chips.map(({ name }) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </div>
  );
};
