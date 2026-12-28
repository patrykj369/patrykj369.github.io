import { useAnimationFrame, useInView } from "motion/react";
import { useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { HALF_TILE, isoPoint, isoProject } from "../../lib/iso";
import { AssetIcon } from "../icons/TechnologyIcons";
import { IsoBox } from "../scene/IsoShapes";
import { StationModel } from "./StationModel";
import { stations, type PipelineLayout } from "./pipeline";

interface HeroPipelineProps {
  layout: PipelineLayout;
  /** Marks the scene origin; its width equals two tiles of the block field. */
  anchorRef: RefObject<HTMLDivElement | null>;
  ready: boolean;
}

const iconClassName = "h-4 w-4 shrink-0 text-[var(--color-cyan)]";
/** Time from one station to the next, including the stop. */
const LEG_MS = 1700;
const TRAVEL_SHARE = 0.68;
const BUILD_MS = 1800;

const ease = (value: number) => value * value * (3 - 2 * value);

/**
 * The way a change takes from Patryk to production. The parcel is an
 * illustration of the process and does not report any live state.
 */
export const HeroPipeline = ({
  layout,
  anchorRef,
  ready,
}: HeroPipelineProps) => {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const parcelRef = useRef<SVGGElement | null>(null);
  const stationRefs = useRef<(SVGGElement | null)[]>([]);
  const elapsed = useRef(0);
  const onScreen = useInView(containerRef);
  const [hasProfileImage, setHasProfileImage] = useState(true);
  const { viewBox, points } = layout;
  const isWide = viewBox.width > viewBox.height;

  const place = (x: number, y: number) => ({
    left: `${((x - viewBox.x) / viewBox.width) * 100}%`,
    top: `${((y - viewBox.y) / viewBox.height) * 100}%`,
  });
  const ground = points.map(({ x, y }) => isoProject(x, y, 0, HALF_TILE));
  const route = `M${points.map(({ x, y }) => isoPoint(x, y)).join(" L")}`;

  useAnimationFrame((_, delta) => {
    const parcel = parcelRef.current;
    if (!parcel || !ready || !onScreen || reducedMotion) {
      return;
    }
    elapsed.current += Math.min(delta, 50);
    const time = elapsed.current - BUILD_MS;
    const legs = stations.length;
    const cycle = Math.max(0, time) % ((legs + 0.6) * LEG_MS);
    const leg = Math.min(legs - 1, Math.floor(cycle / LEG_MS));
    const share = (cycle - leg * LEG_MS) / LEG_MS / TRAVEL_SHARE;
    const progress = ease(Math.min(1, share));
    const [from, to] = [ground[leg], ground[leg + 1]];
    const x = from.x + (to.x - from.x) * progress;
    const y = from.y + (to.y - from.y) * progress;

    parcel.setAttribute("transform", `translate(${x} ${y})`);
    parcel.style.opacity = time > 0 ? "1" : "0";
    stationRefs.current.forEach((node, index) => {
      node?.toggleAttribute(
        "data-active",
        time > 0 && index === leg && share > 0.85,
      );
    });
  });

  const painted = stations
    .map((station, index) => ({ station, index, point: points[index + 1] }))
    .sort((a, b) => a.point.x + a.point.y - (b.point.x + b.point.y));

  return (
    <div
      ref={containerRef}
      className="hero-pipeline"
      data-layout={isWide ? "wide" : "tall"}
      data-reduced-motion={reducedMotion}
      data-ready={ready}
      style={{ aspectRatio: `${viewBox.width} / ${viewBox.height}` }}
    >
      <div
        ref={anchorRef}
        className="hero-pipeline__anchor"
        style={{
          ...place(0, 0),
          width: `${((HALF_TILE * 2) / viewBox.width) * 100}%`,
        }}
      />
      <svg
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        aria-hidden="true"
      >
        <ellipse
          cx={ground[0].x}
          cy={ground[0].y}
          rx={layout.portrait * 0.46}
          ry={layout.portrait * 0.23}
          className="hero-pipeline__plinth"
        />
        <path d={route} pathLength={1} className="hero-pipeline__route" />
        <path d={route} className="hero-pipeline__traffic" />
        <g ref={parcelRef} className="hero-pipeline__parcel">
          <IsoBox
            x={0}
            y={0}
            width={0.62}
            depth={0.62}
            height={18}
            tone="cyan"
          />
        </g>
        {painted.map(({ station, index }) => (
          <g
            key={station.id}
            ref={(node) => {
              stationRefs.current[index] = node;
            }}
            className="hero-pipeline__station"
            style={{ animationDelay: `${0.35 + index * 0.2}s` }}
          >
            <g
              transform={`translate(${ground[index + 1].x} ${ground[index + 1].y}) scale(${layout.scale})`}
            >
              <StationModel id={station.id} />
            </g>
          </g>
        ))}
      </svg>

      <div
        className="hero-pipeline__portrait"
        style={{
          ...place(ground[0].x, ground[0].y),
          width: `${(layout.portrait / viewBox.width) * 100}%`,
        }}
      >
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

      <ol aria-label={t("hero.pipelineLabel")}>
        {stations.map(({ id, height, technologies }, index) => {
          const { x, y } = ground[index + 1];
          // On wide screens every second station has its label above it.
          const above = isWide && index % 2 === 1;
          return (
            <li
              key={id}
              className="hero-pipeline__label"
              data-side={above ? "above" : "below"}
              data-edge={x > 0 ? "right" : "left"}
              data-last={index === stations.length - 1 || undefined}
              style={{
                ...place(x, above ? y - height - 34 : y + 58 * layout.scale),
                animationDelay: `${0.7 + index * 0.2}s`,
              }}
            >
              <span className="hero-pipeline__name">
                {t(`hero.stations.${id}`)}
              </span>
              <ul>
                {technologies.map(({ name, icon: Icon, asset }) => (
                  <li key={name}>
                    {Icon ? (
                      <Icon className={iconClassName} />
                    ) : (
                      <AssetIcon file={asset} className={iconClassName} />
                    )}
                    {name}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
