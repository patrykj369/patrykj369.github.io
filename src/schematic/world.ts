import type { TFunction } from "i18next";
import { certifications, courseCategories } from "../data/credentials";
import { educationItems } from "../data/education";
import { experienceItems } from "../data/experience";
import { projects, type ProjectSlug } from "../data/projects";
import type { ResourceModel, TopologyResource } from "../data/topologies";
import type { Bounds, Point } from "./camera";

/** One part of the drawing that can be raised, labelled and framed. */
export type GroupId =
  | ProjectSlug
  | "implementation"
  | "devops"
  | "lecturer"
  | "education"
  | "certifications"
  | "courses";

export interface Plate {
  id: string;
  label: string;
}

export interface Solid {
  id: string;
  group: GroupId;
  model: ResourceModel | "slab" | "stack";
  /** Centre on the ground. */
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  label: string;
  /** Number shared by the drawing and the list of parts. */
  number?: number;
  planned?: boolean;
  /** Parts of the solid from bottom to top. */
  plates: Plate[];
}

export interface GroundArea {
  group: GroupId;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  label?: string;
  inner: boolean;
}

export interface GroundLink {
  group: GroupId;
  from: string;
  to: string;
  planned: boolean;
  points: Point[];
}

export interface GroundText {
  group?: GroupId;
  text: string;
  x: number;
  y: number;
  size: number;
  align: "left" | "center";
  strong: boolean;
}

export interface World {
  solids: Solid[];
  areas: GroundArea[];
  links: GroundLink[];
  texts: GroundText[];
  years: { x: number; y0: number; y1: number }[];
  bounds: Record<GroupId, Bounds>;
}

/** Width of the name and of the row of projects below it. */
export const ROW_WIDTH = 120;
/** Main line that every project branches off. */
export const TRUNK_Y = 53;
export const TRUNK_END = 61;

const LOCAL_SCALE = 1.7;
const HEIGHT_SCALE = 1 / 15;
const ROW_BOTTOM = 44;
const YEAR_ZERO = 2018;
const YEAR_WIDTH = 8;
const TIMELINE_TOP = 65;

export const resourceKey = (slug: ProjectSlug, id: string) => `${slug}:${id}`;

const yearToX = (year: number) => (year - YEAR_ZERO) * YEAR_WIDTH;

/** Right angles only, the way wiring is drawn. */
const route = (from: Point, to: Point): Point[] =>
  from[0] === to[0] || from[1] === to[1]
    ? [from, to]
    : [from, [to[0], from[1]], to];

const extentOf = (project: (typeof projects)[number]) => {
  const { zones, resources } = project.topology;
  const xs = [
    ...zones.flatMap(({ x, width }) => [x, x + width]),
    ...resources.flatMap(({ x }) => [x - 1, x + 1]),
  ];
  const ys = [
    ...zones.flatMap(({ y, depth }) => [y, y + depth]),
    ...resources.flatMap(({ y }) => [y - 1, y + 1]),
  ];
  return {
    x0: Math.min(...xs) * LOCAL_SCALE,
    x1: Math.max(...xs) * LOCAL_SCALE,
    y0: Math.min(...ys) * LOCAL_SCALE,
    y1: Math.max(...ys) * LOCAL_SCALE,
  };
};

const platesOf = (resource: TopologyResource, t: TFunction): Plate[] => {
  if (!resource.layers) return [];
  const labels = Array.isArray(resource.layers)
    ? resource.layers
    : (t(resource.layers.key, { returnObjects: true }) as string[]);
  return labels.map((label) => ({ id: label, label }));
};

/** Builds the whole drawing from the same data that feeds the text. */
export const buildWorld = (t: TFunction, now = new Date()): World => {
  const world: World = {
    solids: [],
    areas: [],
    links: [],
    texts: [],
    years: [],
    bounds: {} as World["bounds"],
  };

  const extents = projects.map(extentOf);
  const used = extents.reduce((sum, { x0, x1 }) => sum + x1 - x0, 0);
  const gap = (ROW_WIDTH - used) / (projects.length - 1);
  let cursor = 0;

  projects.forEach((project, index) => {
    const group = project.slug;
    const extent = extents[index];
    const dx = cursor - extent.x0;
    const dy = ROW_BOTTOM - extent.y1;
    const place = (x: number, y: number): Point => [
      x * LOCAL_SCALE + dx,
      y * LOCAL_SCALE + dy,
    ];
    const { zones, resources, links } = project.topology;

    zones.forEach((zone) => {
      const [x0, y0] = place(zone.x, zone.y);
      const [x1, y1] = place(zone.x + zone.width, zone.y + zone.depth);
      world.areas.push({
        group,
        x0,
        y0,
        x1,
        y1,
        label: zone.label,
        inner: zone.level === "subnet",
      });
    });

    resources.forEach((resource, position) => {
      const [x, y] = place(resource.x, resource.y);
      const size = (resource.size ?? 1) * 2.8;
      world.solids.push({
        id: resourceKey(group, resource.id),
        group,
        model: resource.model,
        x,
        y,
        z: 0,
        width: size,
        depth: size,
        height: resource.height * HEIGHT_SCALE,
        label: resource.label,
        number: position + 1,
        planned: resource.planned,
        plates: platesOf(resource, t),
      });
    });

    links.forEach(([from, to]) => {
      const source = resources.find(({ id }) => id === from)!;
      const target = resources.find(({ id }) => id === to)!;
      world.links.push({
        group,
        from: resourceKey(group, from),
        to: resourceKey(group, to),
        planned: Boolean(source.planned ?? target.planned),
        points: route(place(source.x, source.y), place(target.x, target.y)),
      });
    });

    const width = extent.x1 - extent.x0;
    world.texts.push({
      group,
      text: project.shortName,
      x: cursor,
      y: ROW_BOTTOM + 5.6,
      size: 3.2,
      align: "left",
      strong: true,
    });
    world.bounds[group] = {
      x0: cursor,
      x1: cursor + width,
      y0: ROW_BOTTOM - (extent.y1 - extent.y0),
      y1: ROW_BOTTOM,
      height: 4,
    };
    cursor += width + gap;
  });

  const today =
    now.getFullYear() +
    (now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 31_557_6e5;
  const end = yearToX(today);

  // Career, drawn to scale on a time axis.
  const rows = { main: TIMELINE_TOP + 7, parallel: TIMELINE_TOP + 17 };
  experienceItems.forEach((item) => {
    const group = item.id as GroupId;
    const x0 = yearToX(item.from);
    const x1 = item.to ? yearToX(item.to) - 0.4 : end;
    const y0 = item.parallel ? rows.parallel : rows.main;
    const tags = item.tags ?? [];
    const lines = x1 - x0 > 30 ? 1 : 2;
    const columns = Math.ceil(tags.length / lines);
    const step = (x1 - x0) / columns;

    world.solids.push({
      id: group,
      group,
      model: "slab",
      x: (x0 + x1) / 2,
      y: y0 + 3,
      z: 0,
      width: x1 - x0,
      depth: 6,
      height: 0.5,
      label: "",
      plates: [],
    });
    tags.forEach((tag, index) => {
      world.solids.push({
        id: `${group}:${tag}`,
        group,
        model: "rack",
        x: x0 + step * ((index % columns) + 0.5),
        y: lines === 1 ? y0 + 3 : y0 + 1.6 + Math.floor(index / columns) * 2.8,
        z: 0.5,
        width: 1.8,
        depth: 1.8,
        height: 2.2,
        label: tag,
        plates: [],
      });
    });
    world.texts.push({
      group,
      text: t(item.titleKey),
      x: x0,
      y: y0 + 8,
      size: 1.5,
      align: "left",
      strong: false,
    });
    world.bounds[group] = { x0, x1, y0, y1: y0 + 8, height: 4 };
  });

  const studyTop = TIMELINE_TOP + 29;
  educationItems.forEach((item) => {
    const x0 = yearToX(item.from);
    const x1 = item.to ? yearToX(item.to) - 0.3 : end;
    const y = studyTop + item.row * 5.6;
    world.solids.push({
      id: `education:${item.id}`,
      group: "education",
      model: "slab",
      x: (x0 + x1) / 2,
      y: y + 1.4,
      z: 0,
      width: x1 - x0,
      depth: 2.8,
      height: 1.4,
      label: t(item.titleKey),
      plates: [],
    });
  });
  world.bounds.education = {
    x0: yearToX(2019),
    x1: end,
    y0: studyTop,
    y1: studyTop + 15,
    height: 2,
  };

  for (let year = YEAR_ZERO; year <= today; year += 1) {
    const x = yearToX(year);
    world.years.push({ x, y0: TIMELINE_TOP, y1: studyTop + 16 });
    world.texts.push({
      text: String(year),
      x: x + 0.5,
      y: TIMELINE_TOP + 1.9,
      size: 2,
      align: "left",
      strong: false,
    });
  }

  // One plate for every certificate and course.
  const shelf = 84;
  certifications.forEach((certification, index) => {
    world.solids.push({
      id: `certifications:${certification.id}`,
      group: "certifications",
      model: "slab",
      x: shelf + 2.6 + index * 6.6,
      y: TIMELINE_TOP + 7,
      z: 0,
      width: 5,
      depth: 3.6,
      height: 0.5,
      label: "",
      plates: [],
    });
  });
  world.bounds.certifications = {
    x0: shelf,
    x1: shelf + 32,
    y0: TIMELINE_TOP + 4,
    y1: TIMELINE_TOP + 10,
    height: 1,
  };
  courseCategories.forEach((category, index) => {
    world.solids.push({
      id: `courses:${category.id}`,
      group: "courses",
      model: "stack",
      x: shelf + 4 + index * 12,
      y: TIMELINE_TOP + 22,
      z: 0,
      width: 7.4,
      depth: 5.4,
      height: category.courses.length * 0.62,
      label: t(category.titleKey),
      plates: category.courses.map(({ id, name }) => ({ id, label: name })),
    });
  });
  world.bounds.courses = {
    x0: shelf,
    x1: shelf + 32,
    y0: TIMELINE_TOP + 18,
    y1: TIMELINE_TOP + 26,
    height: 10,
  };

  return world;
};

export const union = (...bounds: Bounds[]): Bounds => ({
  x0: Math.min(...bounds.map(({ x0 }) => x0)),
  y0: Math.min(...bounds.map(({ y0 }) => y0)),
  x1: Math.max(...bounds.map(({ x1 }) => x1)),
  y1: Math.max(...bounds.map(({ y1 }) => y1)),
  height: Math.max(...bounds.map(({ height }) => height)),
});
