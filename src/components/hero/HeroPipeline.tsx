import { useInView } from "motion/react";
import { useMemo, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { HALF_TILE, isoPoint, isoProject } from "../../lib/iso";
import { AssetIcon } from "../icons/TechnologyIcons";
import { IsoBox } from "../scene/IsoShapes";
import { StationModel, StationPlatform } from "./StationModel";
import { stations, type PipelineLayout } from "./pipeline";
import { usePipelineMotion } from "./usePipelineMotion";

interface HeroPipelineProps {
  layout: PipelineLayout;
  /** Marks the scene origin; its width equals two tiles of the block field. */
  anchorRef: RefObject<HTMLDivElement | null>;
  ready: boolean;
}

const iconClassName = "h-[1.15em] w-[1.15em] shrink-0 text-[var(--color-cyan)]";
/** Part of the scene covered by one station model, before scaling. */
const MODEL = { x: -115, y: -165, width: 230, height: 225 };
/** Lower stations stand in front of the higher ones. */
const depth = (y: number) => 1000 + Math.round(y);
const PARCEL = { x: -24, y: -36, width: 48, height: 52 };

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
  const parcelRef = useRef<HTMLDivElement | null>(null);
  const stationRefs = useRef<(HTMLDivElement | null)[]>([]);
  const onScreen = useInView(containerRef);
  const [hasProfileImage, setHasProfileImage] = useState(true);
  const { viewBox, points, scale } = layout;
  const isWide = viewBox.width > viewBox.height;

  const place = (x: number, y: number) => ({
    left: `${((x - viewBox.x) / viewBox.width) * 100}%`,
    top: `${((y - viewBox.y) / viewBox.height) * 100}%`,
  });
  const share = (width: number) => `${(width / viewBox.width) * 100}%`;
  const ground = useMemo(
    () => points.map(({ x, y }) => isoProject(x, y, 0, HALF_TILE)),
    [points],
  );
  const stops = useMemo(
    () =>
      ground.map(({ x, y }) => ({
        x: (x / viewBox.width) * 100,
        y: (y / viewBox.width) * 100,
      })),
    [ground, viewBox.width],
  );
  const route = `M${points.map(({ x, y }) => isoPoint(x, y)).join(" L")}`;

  usePipelineMotion({
    parcelRef,
    stationRefs,
    stops,
    enabled: ready && !reducedMotion,
    running: onScreen,
  });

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
        style={{ ...place(0, 0), width: share(HALF_TILE * 2) }}
      />
      <svg
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        className="hero-pipeline__ground"
        aria-hidden="true"
      >
        <ellipse
          cx={ground[0].x}
          cy={ground[0].y}
          rx={layout.portrait * 0.5}
          ry={layout.portrait * 0.25}
          className="hero-pipeline__plinth"
        />
        <path d={route} pathLength={1} className="hero-pipeline__route" />
        <path d={route} className="hero-pipeline__traffic" />
        {stations.map(({ id }, index) => (
          <g
            key={id}
            className="hero-pipeline__platform"
            style={{ animationDelay: `${0.3 + index * 0.2}s` }}
          >
            <g
              transform={`translate(${ground[index + 1].x} ${ground[index + 1].y}) scale(${scale})`}
            >
              <StationPlatform />
            </g>
          </g>
        ))}
      </svg>

      <div
        ref={parcelRef}
        className="hero-pipeline__parcel"
        style={place(0, 0)}
        aria-hidden="true"
      >
        <svg
          viewBox={`${PARCEL.x} ${PARCEL.y} ${PARCEL.width} ${PARCEL.height}`}
          style={{
            width: `${(PARCEL.width / viewBox.width) * 100}cqw`,
            translate: `${(PARCEL.x / PARCEL.width) * 100}% ${(PARCEL.y / PARCEL.height) * 100}%`,
          }}
        >
          <IsoBox x={0} y={0} width={0.7} depth={0.7} height={20} tone="cyan" />
        </svg>
      </div>

      {stations.map(({ id }, index) => {
        const { x, y } = ground[index + 1];
        return (
          <div
            key={id}
            className="hero-pipeline__station"
            aria-hidden="true"
            style={{
              ...place(x + MODEL.x * scale, y + MODEL.y * scale),
              width: share(MODEL.width * scale),
              zIndex: depth(y),
              animationDelay: `${0.35 + index * 0.2}s`,
            }}
          >
            <div
              ref={(node) => {
                stationRefs.current[index] = node;
              }}
            >
              <svg
                viewBox={`${MODEL.x} ${MODEL.y} ${MODEL.width} ${MODEL.height}`}
              >
                <StationModel id={id} />
              </svg>
            </div>
          </div>
        );
      })}

      <div
        className="hero-pipeline__portrait"
        style={{
          ...place(ground[0].x, ground[0].y),
          width: share(layout.portrait),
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
        {stations.map(({ id, technologies }, index) => {
          const { x, y } = ground[index + 1];
          return (
            <li
              key={id}
              className="hero-pipeline__label"
              data-edge={x > 0 ? "right" : "left"}
              data-stacked={technologies.length > 2 || undefined}
              data-last={index === stations.length - 1 || undefined}
              style={{
                ...place(x, y + 57 * scale),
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
