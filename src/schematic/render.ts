import {
  clamp,
  lerp,
  matrixOf,
  project,
  smoothstep,
  unproject,
  type Camera,
  type Matrix,
  type Point,
} from "./camera";
import { settled, type Look } from "./look";
import {
  ROW_WIDTH,
  TRUNK_END,
  TRUNK_Y,
  type GroupId,
  type Solid,
  type World,
} from "./world";

type Rgb = readonly [number, number, number];

const paper: Rgb = [5, 11, 20];
const ink: Rgb = [196, 213, 234];
const faint: Rgb = [68, 93, 124];
const accent: Rgb = [77, 160, 255];
const topFill: Rgb = [21, 39, 63];
const frontFill: Rgb = [13, 26, 44];
const sideFill: Rgb = [8, 17, 30];
const accentTop: Rgb = [77, 160, 255];
const accentFront: Rgb = [30, 96, 176];
const accentSide: Rgb = [18, 62, 120];

const css = ([r, g, b]: Rgb, alpha = 1) =>
  `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`;

const mix = (from: Rgb, to: Rgb, t: number): Rgb => [
  lerp(from[0], to[0], t),
  lerp(from[1], to[1], t),
  lerp(from[2], to[2], t),
];

const family = '"Archivo Variable", Archivo, sans-serif';

export interface Scene {
  world: World;
  camera: Camera;
  look: Look;
  width: number;
  height: number;
  /** Drawing progress on the first visit, 1 once everything is in place. */
  reveal: number;
}

interface Faces {
  /** Maps face coordinates (across, up) to the screen. */
  front: (u: number, v: number) => Point;
  side: (u: number, v: number) => Point;
  top: (u: number, v: number) => Point;
}

type Context = CanvasRenderingContext2D;

const trace = (context: Context, points: Point[], closed = false) => {
  points.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  if (closed) context.closePath();
};

const polygon = (
  context: Context,
  points: Point[],
  fill: string,
  stroke: string,
) => {
  context.beginPath();
  trace(context, points, true);
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = stroke;
  context.stroke();
};

const ring = (
  at: (u: number, v: number) => Point,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
) =>
  Array.from({ length: 28 }, (_, index): Point => {
    const angle = (index / 28) * Math.PI * 2;
    return at(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry);
  });

/** Line work that tells what a solid is. Drawn only when it can be read. */
const drawDetail = (context: Context, solid: Solid, faces: Faces) => {
  const { front, side, top } = faces;
  const both = [front, side];
  const line = (...points: Point[]) => trace(context, points);
  const loop = (points: Point[]) => trace(context, points, true);

  context.beginPath();
  switch (solid.model) {
    case "rack":
      both.forEach((at) => {
        const rows = Math.max(3, Math.round(solid.height * 1.6));
        for (let row = 1; row < rows; row += 1) {
          line(at(0.08, row / rows), at(0.92, row / rows));
        }
      });
      for (let row = 0; row < 3; row += 1) {
        const v = 0.93 - row * 0.12;
        line(front(0.74, v), front(0.86, v));
      }
      break;
    case "container":
      both.forEach((at) => {
        for (let rib = 1; rib < 12; rib += 1) {
          line(at(rib / 12, 0.07), at(rib / 12, 0.93));
        }
        line(at(0, 0.07), at(1, 0.07));
        line(at(0, 0.93), at(1, 0.93));
      });
      loop([
        top(0.06, 0.06),
        top(0.94, 0.06),
        top(0.94, 0.94),
        top(0.06, 0.94),
      ]);
      break;
    case "vault":
      loop([
        front(0.12, 0.1),
        front(0.88, 0.1),
        front(0.88, 0.9),
        front(0.12, 0.9),
      ]);
      loop(ring(front, 0.5, 0.5, 0.22, 0.2));
      line(front(0.5, 0.36), front(0.5, 0.64));
      line(front(0.34, 0.5), front(0.66, 0.5));
      break;
    case "badge":
      loop(ring(top, 0.5, 0.36, 0.15, 0.15));
      line(top(0.22, 0.82), top(0.32, 0.62), top(0.68, 0.62), top(0.78, 0.82));
      break;
    case "globe":
      loop(ring(top, 0.5, 0.5, 0.36, 0.36));
      loop(ring(top, 0.5, 0.5, 0.16, 0.36));
      line(top(0.14, 0.5), top(0.86, 0.5));
      line(top(0.5, 0.14), top(0.5, 0.86));
      break;
    case "rows":
      both.forEach((at) => {
        [0.72, 0.5, 0.84, 0.62].forEach((length, index) => {
          const v = 0.82 - index * 0.2;
          line(at(0.12, v), at(0.12 + length * 0.76, v));
        });
      });
      break;
    case "gate":
      both.forEach((at) => {
        line(at(0.3, 0), at(0.3, 0.66), at(0.7, 0.66), at(0.7, 0));
      });
      line(top(0, 0.5), top(1, 0.5));
      line(top(0.5, 0), top(0.5, 1));
      break;
    case "window":
      line(front(0, 0.76), front(1, 0.76));
      line(front(0.34, 0), front(0.34, 0.76));
      line(front(0.44, 0.52), front(0.88, 0.52));
      line(front(0.44, 0.32), front(0.74, 0.32));
      break;
    case "flow":
      both.forEach((at) => {
        [0.18, 0.42, 0.66].forEach((u) => {
          line(at(u, 0.72), at(u + 0.14, 0.5), at(u, 0.28));
        });
      });
      break;
    case "switch":
      for (let port = 0; port < 8; port += 1) {
        const u = 0.06 + port * 0.112;
        loop([
          front(u, 0.25),
          front(u + 0.08, 0.25),
          front(u + 0.08, 0.72),
          front(u, 0.72),
        ]);
      }
      break;
    case "router":
      [0.15, 0.85].forEach((u) => line(top(u, 0.1), front(u, 2.6)));
      line(front(0.15, 0.5), front(0.6, 0.5));
      break;
    default:
      break;
  }
  context.stroke();
};

const drawPrism = (
  context: Context,
  m: Matrix,
  solid: Pick<Solid, "x" | "y" | "width" | "depth">,
  z: number,
  height: number,
  emphasis: number,
  stroke: string,
): Faces => {
  const x0 = solid.x - solid.width / 2;
  const x1 = solid.x + solid.width / 2;
  const y0 = solid.y - solid.depth / 2;
  const y1 = solid.y + solid.depth / 2;
  // The camera never turns past 90 degrees, so the near face is always y1.
  const [sideX, sideFrom, sideTo] = m.b > 0 ? [x1, y1, y0] : [x0, y0, y1];
  const faces: Faces = {
    front: (u, v) => project(m, lerp(x0, x1, u), y1, z + v * height),
    side: (u, v) =>
      project(m, sideX, lerp(sideFrom, sideTo, u), z + v * height),
    top: (u, v) => project(m, lerp(x0, x1, u), lerp(y0, y1, v), z + height),
  };
  const outline = (at: Faces["top"]) => [
    at(0, 0),
    at(1, 0),
    at(1, 1),
    at(0, 1),
  ];

  if (height * m.lift > 0.5) {
    polygon(
      context,
      outline(faces.side),
      css(mix(sideFill, accentSide, emphasis)),
      stroke,
    );
    polygon(
      context,
      outline(faces.front),
      css(mix(frontFill, accentFront, emphasis)),
      stroke,
    );
  }
  polygon(
    context,
    outline(faces.top),
    css(mix(topFill, accentTop, emphasis)),
    stroke,
  );
  return faces;
};

const drawCylinder = (
  context: Context,
  m: Matrix,
  solid: Solid,
  height: number,
  emphasis: number,
  stroke: string,
  detail: number,
) => {
  const radius = solid.width / 2;
  const scale = Math.hypot(m.a, m.c);
  const rx = radius * scale;
  const ry = rx * (Math.hypot(m.b, m.d) / scale);
  const [cx, bottom] = project(m, solid.x, solid.y);
  const top = bottom - height * m.lift;

  context.beginPath();
  context.ellipse(cx, bottom, rx, ry, 0, 0, Math.PI);
  context.lineTo(cx - rx, top);
  context.ellipse(cx, top, rx, ry, 0, Math.PI, 0, true);
  context.closePath();
  context.fillStyle = css(mix(frontFill, accentFront, emphasis));
  context.fill();
  context.strokeStyle = stroke;
  context.stroke();

  if (detail > 0) {
    context.save();
    context.globalAlpha *= detail * 0.6;
    context.beginPath();
    [0.33, 0.66].forEach((v) => {
      const y = lerp(bottom, top, v);
      context.moveTo(cx + rx, y);
      context.ellipse(cx, y, rx, ry, 0, 0, Math.PI);
    });
    context.stroke();
    context.restore();
  }

  context.beginPath();
  context.ellipse(cx, top, rx, ry, 0, 0, Math.PI * 2);
  context.fillStyle = css(mix(topFill, accentTop, emphasis));
  context.fill();
  context.stroke();
};

/** How far a plate lifts from the one below, in world units. */
const PLATE_GAP = 1.15;

const plateLayout = (solid: Solid, exploded: number) => {
  const thickness = solid.height / Math.max(1, solid.plates.length);
  const visible =
    solid.model === "stack" ? thickness * 0.72 : lerp(thickness, 0.7, exploded);
  const pitch =
    solid.model === "stack"
      ? thickness
      : lerp(thickness, 0.7 + PLATE_GAP, exploded);
  return { visible, pitch };
};

/** Top of the solid as currently drawn, used by labels and by the pointer. */
const topOf = (solid: Solid, look: Look) => {
  const exploded = look.exploded[solid.id] ?? 0;
  if (exploded > 0.02) {
    const { visible, pitch } = plateLayout(solid, exploded);
    return (solid.plates.length - 1) * pitch + visible;
  }
  return solid.height * (1 - smoothstep(look.flat[solid.group] ?? 0));
};

const nearness = (m: Matrix, solid: Solid) =>
  // Slabs lie under everything that stands on them.
  (solid.model === "slab" ? -1e6 : 0) + m.b * solid.x + m.d * solid.y;

interface Label {
  text: string;
  number?: number;
  at: Point;
  alpha: number;
  emphasis: number;
  beside?: boolean;
}

const drawLabels = (context: Context, labels: Label[], scene: Scene) => {
  const taken: [number, number, number, number][] = [];
  const free = (x: number, y: number, w: number, h: number) =>
    taken.every(
      ([tx, ty, tw, th]) =>
        x + w < tx || tx + tw < x || y + h < ty || ty + th < y,
    );
  context.textBaseline = "middle";
  context.lineJoin = "round";

  labels
    .filter(
      ({ alpha, at: [x, y] }) =>
        alpha > 0.02 &&
        x > -40 &&
        x < scene.width + 40 &&
        y > 0 &&
        y < scene.height + 40,
    )
    .sort(
      (a, b) =>
        Number(b.beside ?? false) - Number(a.beside ?? false) ||
        b.emphasis - a.emphasis ||
        b.at[1] - a.at[1],
    )
    .forEach(({ text, number, at: [x, y], alpha, emphasis, beside }) => {
      const size = 13;
      context.font = `${emphasis > 0.5 ? 650 : 520} semi-condensed ${size}px ${family}`;
      const badge = number ? 24 : 0;
      const width = context.measureText(text).width + badge;
      const height = 20;
      const left = beside
        ? x + 30
        : clamp(x - width / 2, 4, Math.max(4, scene.width - width - 4));
      let middle = beside ? y : y - 20;

      if (!beside) {
        let attempts = 0;
        while (
          !free(left - 4, middle - 10, width + 8, height) &&
          attempts < 4
        ) {
          middle -= 19;
          attempts += 1;
        }
        if (attempts === 4) return;
      }
      taken.push([left - 4, middle - 10, width + 8, height]);

      const color = emphasis > 0.5 ? mix(accent, [255, 255, 255], 0.55) : ink;
      context.globalAlpha = alpha;
      context.lineWidth = 1;
      context.strokeStyle = css(color, 0.6);
      context.beginPath();
      if (beside) {
        context.moveTo(x + 3, y);
        context.lineTo(left - 6, y);
      } else {
        context.moveTo(x, y - 3);
        context.lineTo(x, middle + 9);
      }
      context.stroke();

      if (number) {
        context.beginPath();
        context.arc(left + 9, middle, 9, 0, Math.PI * 2);
        context.fillStyle = css(emphasis > 0.5 ? accent : paper);
        context.fill();
        context.strokeStyle = css(emphasis > 0.5 ? accent : ink);
        context.stroke();
        context.textAlign = "center";
        context.fillStyle = css(emphasis > 0.5 ? paper : ink);
        context.font = `650 semi-condensed 11px ${family}`;
        context.fillText(String(number), left + 9, middle + 0.5);
        context.font = `${emphasis > 0.5 ? 650 : 520} semi-condensed ${size}px ${family}`;
      }

      context.textAlign = "left";
      context.lineWidth = 5;
      context.strokeStyle = css(paper, 0.92);
      context.strokeText(text, left + badge, middle);
      context.fillStyle = css(color);
      context.fillText(text, left + badge, middle);
    });
  context.globalAlpha = 1;
};

const drawGrid = (context: Context, scene: Scene, m: Matrix) => {
  const { camera, width, height } = scene;
  const corners = [
    unproject(camera, 0, 0),
    unproject(camera, width, 0),
    unproject(camera, width, height),
    unproject(camera, 0, height),
  ];
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);

  // Fine marks replace coarse ones while the camera descends.
  [10, 2].forEach((spacing) => {
    const alpha = clamp((spacing * camera.scale - 40) / 60) * 0.55;
    if (alpha <= 0) return;
    const x0 = Math.floor(Math.min(...xs) / spacing) * spacing;
    const y0 = Math.floor(Math.min(...ys) / spacing) * spacing;
    const arm = Math.min(0.5, 4 / camera.scale);
    context.beginPath();
    for (let x = x0; x <= Math.max(...xs); x += spacing) {
      for (let y = y0; y <= Math.max(...ys); y += spacing) {
        const [px, py] = project(m, x, y);
        if (px < -9 || py < -9 || px > width + 9 || py > height + 9) continue;
        context.moveTo(px - arm * m.a, py - arm * m.b);
        context.lineTo(px + arm * m.a, py + arm * m.b);
        context.moveTo(px - arm * m.c, py - arm * m.d);
        context.lineTo(px + arm * m.c, py + arm * m.d);
      }
    }
    context.lineWidth = 1;
    context.strokeStyle = css(faint, alpha);
    context.stroke();
  });
};

export const render = (context: Context, ratio: number, scene: Scene) => {
  const { world, camera, look, width, height, reveal } = scene;
  const m = matrixOf(camera);
  const screen = () => context.setTransform(ratio, 0, 0, ratio, 0, 0);

  /** Groups appear from left to right on the first visit. */
  const shown = (x: number) =>
    reveal >= 1
      ? 1
      : smoothstep((reveal * 1.5 - clamp(x / ROW_WIDTH) * 0.7) / 0.8);

  const visible = ({
    x0,
    y0,
    x1,
    y1,
  }: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  }) => {
    const points = [
      project(m, x0, y0),
      project(m, x1, y0),
      project(m, x1, y1),
      project(m, x0, y1),
    ];
    const slack = 14 * m.lift;
    return (
      points.some(([x]) => x > 0) &&
      points.some(([x]) => x < width) &&
      points.some(([, y]) => y > 0) &&
      points.some(([, y]) => y - slack < height)
    );
  };

  screen();
  context.globalAlpha = 1;
  context.clearRect(0, 0, width, height);
  context.lineJoin = "round";
  drawGrid(context, scene, m);

  // Ground: areas, wiring, time axis and lettering.
  world.areas.forEach((area) => {
    if (!visible(area)) return;
    context.globalAlpha = shown(area.x0);
    context.lineWidth = 1;
    polygon(
      context,
      [
        project(m, area.x0, area.y0),
        project(m, area.x1, area.y0),
        project(m, area.x1, area.y1),
        project(m, area.x0, area.y1),
      ],
      css(ink, area.inner ? 0.035 : 0.025),
      css(area.inner ? faint : ink, area.inner ? 0.9 : 0.5),
    );
  });

  const trunk: Point[] = [
    [0, TRUNK_Y],
    [ROW_WIDTH + 4, TRUNK_Y],
    [ROW_WIDTH + 4, TRUNK_END],
    [0, TRUNK_END],
  ];
  context.globalAlpha = 1;
  context.lineWidth = 1.25;
  context.strokeStyle = css(ink, 0.55);
  context.beginPath();
  if (reveal < 1) {
    trace(context, [
      project(m, 0, TRUNK_Y),
      project(m, (ROW_WIDTH + 4) * smoothstep(reveal * 1.4), TRUNK_Y),
    ]);
  } else {
    trace(
      context,
      trunk.map(([x, y]) => project(m, x, y)),
    );
  }
  world.texts.forEach(({ group, strong, x }) => {
    if (!group || !strong || shown(x) < 0.6) return;
    const { y1 } = world.bounds[group];
    trace(context, [project(m, x + 2, TRUNK_Y), project(m, x + 2, y1 + 6.6)]);
  });
  context.stroke();
  if (look.travelled > 0) {
    context.lineWidth = 2.5;
    context.strokeStyle = css(accent);
    context.beginPath();
    trace(context, [
      project(m, 0, TRUNK_Y),
      project(m, look.travelled * ROW_WIDTH, TRUNK_Y),
    ]);
    context.stroke();
  }

  world.links.forEach((link) => {
    if (!visible(world.bounds[link.group])) return;
    const emphasis = Math.max(
      look.numbers[link.group] ? (look.accent[link.from] ?? 0) : 0,
      look.numbers[link.group] ? (look.accent[link.to] ?? 0) : 0,
    );
    context.globalAlpha = shown(world.bounds[link.group].x0);
    context.setLineDash(link.planned ? [5, 5] : []);
    context.lineWidth = lerp(1.25, 2.5, emphasis);
    context.strokeStyle = css(
      mix(ink, accent, emphasis),
      link.planned ? 0.45 : lerp(0.7, 1, emphasis),
    );
    context.beginPath();
    trace(
      context,
      link.points.map(([x, y]) => project(m, x, y)),
    );
    context.stroke();
  });
  context.setLineDash([]);
  context.globalAlpha = 1;

  if (reveal >= 1) {
    context.beginPath();
    world.years.forEach(({ x, y0, y1 }) => {
      trace(context, [project(m, x, y0), project(m, x, y1)]);
    });
    context.lineWidth = 1;
    context.strokeStyle = css(faint, 0.8);
    context.stroke();
  }

  const letter = (
    text: string,
    x: number,
    y: number,
    size: number,
    strong: boolean,
    alpha: number,
  ) => {
    const pixels = size * camera.scale;
    if (pixels < 7 || alpha <= 0) return;
    const [px, py] = project(m, x, y);
    if (px > width + 50 || py < -50 || py > height + 400) return;
    const k = size / 100;
    context.setTransform(
      ratio * m.a * k,
      ratio * m.b * k,
      ratio * m.c * k,
      ratio * m.d * k,
      ratio * px,
      ratio * py,
    );
    context.font = `${strong ? 620 : 500} ${strong ? "semi-expanded" : "semi-condensed"} 100px ${family}`;
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.fillStyle = css(strong ? ink : mix(faint, ink, 0.45), alpha);
    context.fillText(text, 0, 0);
  };
  world.texts.forEach(({ text, x, y, size, strong, group }) => {
    letter(
      text,
      strong ? x + 3.4 : x,
      strong ? y + 0.6 : y,
      size,
      strong,
      group ? shown(x) : reveal,
    );
  });
  world.areas.forEach(({ label, x0, y1, inner }) => {
    if (label) letter(label, x0 + 0.4, y1 - 0.4, inner ? 0.8 : 0.9, false, 1);
  });
  screen();

  // Solids, far to near, so nearer ones hide the lines behind them.
  const labels: Label[] = [];
  /** Highest point of the solid on the screen, so a name never covers it. */
  const above = (solid: Solid, z: number): Point => {
    const [x, y] = project(m, solid.x, solid.y, z);
    const spread =
      solid.model === "cylinder"
        ? (solid.width / 2) * Math.hypot(m.b, m.d)
        : (Math.abs(m.b) * solid.width + Math.abs(m.d) * solid.depth) / 2;
    return [x, y - (solid.model === "slab" ? 0 : spread)];
  };
  [...world.solids]
    .sort((a, b) => nearness(m, a) - nearness(m, b))
    .forEach((solid) => {
      const { group } = solid;
      const [px, py] = project(m, solid.x, solid.y);
      const extent = (solid.width + solid.height + 8) * camera.scale;
      if (
        px < -extent ||
        px > width + extent ||
        py < -extent ||
        py > height + extent
      ) {
        return;
      }

      const presence = shown(solid.x);
      if (presence <= 0) return;
      const flat = smoothstep(look.flat[group] ?? 0);
      const exploded = look.exploded[solid.id] ?? 0;
      const emphasis = look.accent[solid.id] ?? 0;
      const rise = (1 - flat) * presence;
      const solidHeight = solid.height * rise;
      const base = solid.z * rise;
      const detail = clamp((solid.width * camera.scale - 26) / 40) * rise;
      const lineAlpha = lerp(1, 0.45, Math.max(flat, solid.planned ? 0.6 : 0));
      const stroke = css(
        mix(ink, mix(accent, [255, 255, 255], 0.6), emphasis),
        lineAlpha,
      );
      context.globalAlpha = presence;
      context.lineWidth = lerp(0.8, 1.3, clamp((camera.scale - 8) / 30));
      context.setLineDash(solid.planned ? [4, 4] : []);

      if (
        solid.plates.length > 0 &&
        (exploded > 0.02 || solid.model === "stack")
      ) {
        const { visible: thickness, pitch } = plateLayout(solid, exploded);
        if (solid.model !== "stack") {
          // Centre line, the usual sign that the parts belong on one axis.
          context.setLineDash([12, 4, 2, 4]);
          context.strokeStyle = css(ink, 0.7 * exploded);
          context.beginPath();
          trace(context, [
            project(m, solid.x, solid.y, 0),
            project(m, solid.x, solid.y, solid.plates.length * pitch + 0.8),
          ]);
          context.stroke();
          context.setLineDash([]);
        }
        solid.plates.forEach((plate, index) => {
          const picked = look.accent[plate.id] ?? 0;
          const last = index === solid.plates.length - 1;
          const strength =
            solid.model === "stack" ? picked : last ? emphasis : 0;
          const shift = picked * solid.width * 0.4;
          drawPrism(
            context,
            m,
            { ...solid, x: solid.x + (m.b > 0 ? shift : -shift) },
            index * pitch * rise,
            thickness * rise,
            strength,
            stroke,
          );
          if (solid.model !== "stack") {
            labels.push({
              text: plate.label,
              at: project(
                m,
                solid.x + solid.width / 2,
                solid.y + (m.b > 0 ? -1 : 1) * (solid.depth / 2),
                index * pitch + thickness / 2,
              ),
              alpha: settled(exploded),
              emphasis: strength,
              beside: true,
            });
          }
        });
      } else if (solid.model === "cylinder") {
        drawCylinder(context, m, solid, solidHeight, emphasis, stroke, detail);
      } else {
        const faces = drawPrism(
          context,
          m,
          solid,
          base,
          solidHeight,
          solid.model === "slab" ? emphasis * 0.4 : emphasis,
          stroke,
        );
        if (detail > 0.02 && solid.model !== "slab") {
          context.save();
          context.globalAlpha *= detail * 0.6;
          context.lineWidth = 0.9;
          context.strokeStyle = stroke;
          drawDetail(context, solid, faces);
          context.restore();
        }
      }
      context.setLineDash([]);

      if (solid.label && exploded < 0.5) {
        const named = settled(look.labels[group]);
        const proof = settled(look.evidence) * emphasis;
        labels.push({
          text: solid.label,
          number: settled(look.numbers[group]) > 0.1 ? solid.number : undefined,
          at: above(solid, base + topOf(solid, look)),
          alpha: Math.max(named, proof),
          emphasis,
        });
      }
    });
  context.globalAlpha = 1;

  drawLabels(context, labels, scene);
};

/** Solid under the pointer, nearest first. */
export const solidAt = (
  { world, camera, look }: Pick<Scene, "world" | "camera" | "look">,
  px: number,
  py: number,
): Solid | undefined => {
  const m = matrixOf(camera);
  return world.solids
    .filter((solid) => {
      const [x, y] = project(m, solid.x, solid.y);
      const half = (solid.width / 2) * camera.scale * 1.25;
      const reach = half * Math.sin(camera.pitch);
      const top = topOf(solid, look) * m.lift;
      return Math.abs(px - x) < half && py < y + reach && py > y - reach - top;
    })
    .sort((a, b) => nearness(m, b) - nearness(m, a))[0];
};

/** Project area under the pointer. */
export const groupAt = (
  { world, camera }: Pick<Scene, "world" | "camera">,
  px: number,
  py: number,
): GroupId | undefined => {
  const [x, y] = unproject(camera, px, py);
  return (Object.keys(world.bounds) as GroupId[]).find((group) => {
    const { x0, x1, y0, y1 } = world.bounds[group];
    return x > x0 - 1 && x < x1 + 1 && y > y0 - 2 && y < y1 + 7;
  });
};
