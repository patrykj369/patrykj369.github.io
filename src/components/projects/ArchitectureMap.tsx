import { useInView } from "motion/react";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ProjectTopology, TopologyResource } from "../../data/topologies";
import { HALF_TILE, isoProject, isoRoute } from "../../lib/iso";
import { IsoBox, IsoCylinder, IsoPlane, IsoRack } from "../scene/IsoShapes";

interface ArchitectureMapProps {
  topology: ProjectTopology;
  title: string;
}

const PADDING = 26;
const LABEL_SPACE = 34;

const Shape = ({ resource }: { resource: TopologyResource }) => {
  const { shape, x, y, height, tone, size = 1 } = resource;
  const props = { x, y, height, tone, width: size, depth: size };

  if (shape === "cylinder") {
    return <IsoCylinder {...props} />;
  }
  return shape === "rack" ? <IsoRack {...props} /> : <IsoBox {...props} />;
};

const getViewBox = ({ zones, resources }: ProjectTopology) => {
  const points = [
    ...zones.flatMap(({ x, y, width, depth }) => [
      isoProject(x, y, 0, HALF_TILE),
      isoProject(x + width, y, 0, HALF_TILE),
      isoProject(x, y + depth, 0, HALF_TILE),
      isoProject(x + width, y + depth, 0, HALF_TILE),
    ]),
    ...resources.flatMap(({ x, y, height }) => {
      const top = isoProject(x, y, height + LABEL_SPACE, HALF_TILE);
      const base = isoProject(x, y, -HALF_TILE, HALF_TILE);
      return [
        { x: top.x - 52, y: top.y },
        { x: base.x + 52, y: base.y },
      ];
    }),
  ];
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const left = Math.min(...xs) - PADDING;
  const top = Math.min(...ys) - PADDING;

  return [
    left,
    top,
    Math.max(...xs) + PADDING - left,
    Math.max(...ys) + PADDING - top,
  ].join(" ");
};

/**
 * Interactive isometric map of the resources a project provisions.
 * It assembles itself once, in the order defined by the topology data.
 */
export const ArchitectureMap = ({ topology, title }: ArchitectureMapProps) => {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement | null>(null);
  const wasSeen = useInView(ref, { once: true, amount: 0.35 });
  const isOnScreen = useInView(ref);
  const { zones, resources, links } = topology;
  const [selectedId, setSelectedId] = useState(topology.initialResource);

  const viewBox = useMemo(() => getViewBox(topology), [topology]);
  const byId = useMemo(
    () => new Map(resources.map((resource) => [resource.id, resource])),
    [resources],
  );
  const painted = useMemo(
    () =>
      resources
        .map((resource, order) => ({ resource, order }))
        .sort(
          (a, b) => a.resource.x + a.resource.y - (b.resource.x + b.resource.y),
        ),
    [resources],
  );

  const selected = byId.get(selectedId) ?? resources[0];

  const onKeyDown = (event: KeyboardEvent, id: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedId(id);
    }
  };

  return (
    <div
      ref={ref}
      className="architecture"
      data-built={wasSeen}
      data-live={isOnScreen}
    >
      <svg
        viewBox={viewBox}
        role="group"
        aria-label={t("projects.topology.label", { name: title })}
      >
        {zones.map((zone) => {
          const isNetwork = zone.level === "network";
          // The network is named at its front corner, subnets at their left one.
          const label = isoProject(
            isNetwork ? zone.x + zone.width : zone.x,
            zone.y + zone.depth,
            0,
            HALF_TILE,
          );
          return (
            <g key={zone.id} className="architecture__zone">
              <IsoPlane
                {...zone}
                stroke={isNetwork ? "#2f8cff" : "rgba(45,212,191,0.55)"}
                fill={
                  isNetwork ? "rgba(47,140,255,0.09)" : "rgba(45,212,191,0.07)"
                }
                dashed={isNetwork}
              />
              <text
                transform={`matrix(1 0.5 0 1 ${label.x + (isNetwork ? -8 : 8)} ${label.y + (isNetwork ? 12 : -3)})`}
                textAnchor={isNetwork ? "end" : "start"}
                className="architecture__zone-label"
              >
                {zone.label}
              </text>
            </g>
          );
        })}

        {links.map(([from, to], index) => {
          const start = byId.get(from);
          const end = byId.get(to);
          if (!start || !end) {
            return null;
          }
          const route = isoRoute(start, end);
          const isRelated = from === selected.id || to === selected.id;
          return (
            <g
              key={`${from}-${to}`}
              className="architecture__link"
              data-active={isRelated}
              style={{ animationDelay: `${0.9 + index * 0.08}s` }}
            >
              <path d={route} className="architecture__cable" />
              <path d={route} className="architecture__traffic" />
            </g>
          );
        })}

        {painted.map(({ resource, order }) => {
          const { id, x, y, height, name, label } = resource;
          const top = isoProject(x, y, height + 24, HALF_TILE);
          const isSelected = id === selected.id;
          return (
            <g
              key={id}
              role="button"
              tabIndex={0}
              aria-label={name}
              aria-pressed={isSelected}
              data-planned={resource.planned}
              className="architecture__resource"
              onClick={() => setSelectedId(id)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  setSelectedId(id);
                }
              }}
              onFocus={() => setSelectedId(id)}
              onKeyDown={(event) => onKeyDown(event, id)}
            >
              <g
                className="architecture__build"
                style={{ animationDelay: `${0.15 + order * 0.09}s` }}
              >
                <g className="architecture__body">
                  <g className="architecture__shape">
                    <Shape resource={resource} />
                  </g>
                  <text
                    x={top.x}
                    y={top.y}
                    textAnchor="middle"
                    className="architecture__label"
                  >
                    {label}
                  </text>
                </g>
              </g>
            </g>
          );
        })}
      </svg>
      <p className="px-5 pb-3 text-sm text-[var(--color-text-subtle)]">
        {t("projects.topology.hint")}
        {resources.some(({ planned }) => planned)
          ? ` ${t("projects.topology.plannedHint")}`
          : null}
      </p>
      <div className="architecture__detail" aria-live="polite">
        <p className="font-semibold text-[var(--color-text)]">
          {selected.name}
        </p>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          {t(`projects.topology.resources.${selected.descriptionKey}`)}
        </p>
      </div>
    </div>
  );
};
