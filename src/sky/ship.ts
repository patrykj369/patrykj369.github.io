type Colour = readonly [number, number, number];

/** A container ship on the sea of clouds. Its cargo is a list of technologies. */
export interface ShipShape {
  /** Containers along the deck and on top of each other. */
  bays: number;
  tiers: number;
}

const BOX = { length: 1.56, height: 0.44, width: 0.46, gap: 0.05 };
const ROWS = 3;
const BEAM = 0.82;
const DECK = 0.72;
const AFT = 1.75;
const FORE = 1.7;

/** The texture is a grid of small pictures: painted sides, windows, the name. */
const CELL = { width: 256, height: 64 };
const GRID = { columns: 4, rows: 16 };
const ATLAS = 1024;
const NAME_CELL = 48;
const WINDOWS_CELL = 52;
const BRIDGE_CELL = 53;
const FLAT_CELL = 56;

const PAINT = [
  { box: "#0f5cc0", text: "#ffffff" },
  { box: "#eef3f8", text: "#0a2a55" },
  { box: "#0c2f63", text: "#ffffff" },
  { box: "#e8843c", text: "#1c1206" },
  { box: "#3f9bd8", text: "#06203f" },
];
const HULL = "#12386f";

/** Floats per vertex: place 3, normal 3, texture 2, tint 3, cargo 1, lamp 1. */
export const STRIDE = 13;

export const shipLength = ({ bays }: ShipShape) =>
  AFT + FORE + bays * (BOX.length + BOX.gap);

export const shipHeight = ({ tiers }: ShipShape) =>
  DECK + (tiers + 1.6) * BOX.height;

const cellBox = (cell: number, columns = 1) => {
  const column = cell % GRID.columns;
  const row = Math.floor(cell / GRID.columns);
  // Half a pixel in, so neighbours do not bleed into each other.
  const inset = cell === FLAT_CELL ? 24 : 1.5;
  return {
    left: (column * CELL.width + inset) / ATLAS,
    right: ((column + columns) * CELL.width - inset) / ATLAS,
    top: (row * CELL.height + inset) / ATLAS,
    bottom: ((row + 1) * CELL.height - inset) / ATLAS,
  };
};

/** Vertices of the ship. It points along x, the near side looks along z. */
export const buildShip = (shape: ShipShape): Float32Array<ArrayBuffer> => {
  const out: number[] = [];
  const length = shipLength(shape);
  const stern = -length / 2;
  const white: Colour = [1, 1, 1];
  type Point = readonly [number, number, number];

  // Corners: left bottom, right bottom, right top, left top, seen from outside.
  const quad = (
    corners: readonly [Point, Point, Point, Point],
    cell: number,
    {
      tint = white,
      cargo = -1,
      lamp = 0,
      columns = 1,
    }: { tint?: Colour; cargo?: number; lamp?: number; columns?: number } = {},
  ) => {
    const [a, b, , d] = corners;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const normal = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const size = Math.hypot(...normal) || 1;
    const { left, right, top, bottom } = cellBox(cell, columns);
    const places = [
      [left, bottom],
      [right, bottom],
      [right, top],
      [left, top],
    ];
    for (const index of [0, 1, 2, 0, 2, 3]) {
      out.push(
        ...corners[index],
        normal[0] / size,
        normal[1] / size,
        normal[2] / size,
        ...places[index],
        ...tint,
        cargo,
        lamp,
      );
    }
  };

  const box = (
    [x0, y0, z0]: Point,
    [x1, y1, z1]: Point,
    cells: { side: number; end?: number; top?: number },
    options: { tint?: Colour; cargo?: number; lamp?: number } = {},
  ) => {
    const { side, end = side, top = FLAT_CELL } = cells;
    const sides = [
      [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], side],
      [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], side],
      [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], end],
      [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], end],
    ] as const;
    for (const [a, b, c, d, cell] of sides) quad([a, b, c, d], cell, options);
    quad(
      [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
      ],
      top,
      { ...options, lamp: 0 },
    );
  };

  // Hull: sections from the stern to the bow, narrower towards the front.
  const levels = [
    { up: -0.8, tint: [0.72, 0.28, 0.2] as Colour },
    { up: 0.16, tint: [0.07, 0.22, 0.44] as Colour },
    { up: 0.86, tint: [0.95, 0.97, 1] as Colour },
    { up: 0.93, tint: [0.07, 0.22, 0.44] as Colour },
    { up: 1, tint: white },
  ];
  const section = (part: number) => {
    const taper = (from: number, power: number) =>
      1 - Math.max(0, (part - from) / (1 - from)) ** power;
    const back = 0.84 + 0.16 * Math.min(1, part / 0.08);
    const rise = 0.42 * Math.max(0, (part - 0.82) / 0.18) ** 1.5;
    return levels.map(({ up }) => {
      const height = up <= 0 ? up : up * (DECK + rise);
      const flare = Math.max(0, up);
      const half =
        BEAM *
        back *
        (taper(0.64, 1.8) * (1 - flare) + taper(0.78, 2.4) * flare);
      const x =
        stern + part * (length - 0.75 * (1 - flare)) + 0.2 * (1 - flare);
      return { x, y: height, half: Math.max(half, 0.015) };
    });
  };
  const steps = 44;
  for (let step = 0; step < steps; step += 1) {
    const from = section(step / steps);
    const to = section((step + 1) / steps);
    for (let level = 0; level < levels.length - 1; level += 1) {
      const [a, b] = [from[level], to[level]];
      const [c, d] = [to[level + 1], from[level + 1]];
      const { tint } = levels[level];
      quad(
        [
          [a.x, a.y, a.half],
          [b.x, b.y, b.half],
          [c.x, c.y, c.half],
          [d.x, d.y, d.half],
        ],
        FLAT_CELL,
        { tint },
      );
      quad(
        [
          [b.x, b.y, -b.half],
          [a.x, a.y, -a.half],
          [d.x, d.y, -d.half],
          [c.x, c.y, -c.half],
        ],
        FLAT_CELL,
        { tint },
      );
      if (step === 0) {
        quad(
          [
            [a.x, a.y, -a.half],
            [a.x, a.y, a.half],
            [d.x, d.y, d.half],
            [d.x, d.y, -d.half],
          ],
          FLAT_CELL,
          { tint },
        );
      }
    }
    const [a, b] = [from[levels.length - 1], to[levels.length - 1]];
    quad(
      [
        [a.x, a.y - 0.05, a.half],
        [b.x, b.y - 0.05, b.half],
        [b.x, b.y - 0.05, -b.half],
        [a.x, a.y - 0.05, -a.half],
      ],
      FLAT_CELL,
      { tint: [0.5, 0.58, 0.68] },
    );
  }

  // The name on both sides, just outside of the hull.
  const nameFrom = stern + length * 0.14;
  const nameTo = nameFrom + 3.1;
  const near = BEAM + 0.006;
  quad(
    [
      [nameFrom, 0.17, near],
      [nameTo, 0.17, near],
      [nameTo, 0.56, near],
      [nameFrom, 0.56, near],
    ],
    NAME_CELL,
    { columns: 2 },
  );

  // Living quarters, bridge, funnel, masts.
  const top = DECK + (shape.tiers + 0.55) * BOX.height;
  const house = stern + 0.62;
  box(
    [house, DECK, -0.62],
    [house + 0.95, top, 0.62],
    {
      side: WINDOWS_CELL,
    },
    { lamp: 1 },
  );
  box(
    [house - 0.02, top, -0.86],
    [house + 1.02, top + 0.34, 0.86],
    {
      side: BRIDGE_CELL,
    },
    { lamp: 1 },
  );
  // Radar on a short post, and two thin aerials.
  const roof = top + 0.34;
  for (const [x, y, z, size] of [
    [0.5, 0.42, 0, [0.05, 0.42, 0.05]],
    [0.5, 0.5, 0, [0.07, 0.05, 0.5]],
    [0.22, 0.8, -0.6, [0.018, 0.8, 0.018]],
    [0.22, 0.62, 0.6, [0.018, 0.62, 0.018]],
  ] as const) {
    box(
      [house + x - size[0], roof + y - size[1], z - size[2]],
      [house + x + size[0], roof + y, z + size[2]],
      { side: FLAT_CELL },
    );
  }
  box(
    [stern + 0.16, DECK, -0.3],
    [stern + 0.54, top - 0.12, 0.3],
    {
      side: FLAT_CELL,
    },
    { tint: [0.06, 0.36, 0.75] },
  );
  box(
    [stern + 0.15, top - 0.12, -0.31],
    [stern + 0.55, top + 0.06, 0.31],
    {
      side: FLAT_CELL,
    },
    { tint: [0.93, 0.95, 0.98] },
  );
  box([length / 2 - 0.85, DECK, -0.03], [length / 2 - 0.79, DECK + 1.1, 0.03], {
    side: FLAT_CELL,
  });

  // Cargo. The near row carries the names, rows behind repeat its colours.
  const start = stern + AFT;
  for (let tier = 0; tier < shape.tiers; tier += 1) {
    for (let bay = 0; bay < shape.bays; bay += 1) {
      const cargo = tier * shape.bays + bay;
      for (let row = 0; row < ROWS; row += 1) {
        const x = start + bay * (BOX.length + BOX.gap);
        const y = DECK + 0.03 + tier * (BOX.height + 0.012);
        const z = ((ROWS - 1) / 2 - row) * (BOX.width + 0.03);
        const paint = (cargo * 2 + tier + row) % PAINT.length;
        box(
          [x, y, z - BOX.width / 2],
          [x + BOX.length, y + BOX.height, z + BOX.width / 2],
          {
            side: row === 0 ? cargo : FLAT_CELL + 1 + paint,
            end: FLAT_CELL + 1 + paint,
            top: FLAT_CELL + 1 + paint,
          },
          { cargo },
        );
      }
    }
  }
  return new Float32Array(out);
};

const paintSide = (
  context: CanvasRenderingContext2D,
  cell: number,
  colour: string,
) => {
  const x = (cell % GRID.columns) * CELL.width;
  const y = Math.floor(cell / GRID.columns) * CELL.height;
  context.fillStyle = colour;
  context.fillRect(x, y, CELL.width, CELL.height);
  // Folded steel.
  for (let line = 6; line < CELL.width - 6; line += 8) {
    context.fillStyle = "rgba(0, 0, 0, 0.1)";
    context.fillRect(x + line, y + 5, 3, CELL.height - 10);
    context.fillStyle = "rgba(255, 255, 255, 0.08)";
    context.fillRect(x + line + 4, y + 5, 2, CELL.height - 10);
  }
  context.strokeStyle = "rgba(0, 0, 0, 0.28)";
  context.lineWidth = 5;
  context.strokeRect(x + 1.5, y + 1.5, CELL.width - 3, CELL.height - 3);
  return { x, y };
};

/** Splits a long name in two lines of similar length. */
const toLines = (text: string) => {
  const words = text.split(" ");
  if (text.length < 13 || words.length < 2) return [text];
  let best = [text];
  let least = Infinity;
  for (let index = 1; index < words.length; index += 1) {
    const lines = [
      words.slice(0, index).join(" "),
      words.slice(index).join(" "),
    ];
    const longest = Math.max(...lines.map((line) => line.length));
    if (longest < least) {
      least = longest;
      best = lines;
    }
  }
  return best;
};

/** Paints the texture of the ship with these names on the containers. */
export const paintShip = (
  { bays, tiers }: ShipShape,
  cargo: readonly string[],
  name: string,
): HTMLCanvasElement | null => {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS;
  canvas.height = ATLAS;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.textAlign = "center";
  context.textBaseline = "middle";
  const font = (size: number) =>
    `750 ${size}px "Hanken Grotesk Variable", system-ui, sans-serif`;

  // A full ship shows the first names on top, where no cloud covers them.
  const slots = bays * tiers;
  const order =
    cargo.length < slots
      ? cargo
      : cargo
          .slice(0, slots)
          .map(
            (_, cell) =>
              cargo[
                (tiers - 1 - Math.floor(cell / bays)) * bays + (cell % bays)
              ],
          );
  order.forEach((text, cell) => {
    const tier = Math.floor(cell / bays);
    const paint = PAINT[(cell * 2 + tier) % PAINT.length];
    const { x, y } = paintSide(context, cell, paint.box);
    const lines = toLines(text);
    let size = lines.length > 1 ? 27 : 42;
    context.font = font(size);
    const widest = Math.max(
      ...lines.map((line) => context.measureText(line).width),
    );
    size = Math.min(size, (size * (CELL.width - 30)) / widest);
    context.font = font(size);
    context.fillStyle = paint.text;
    lines.forEach((line, index) => {
      const shift = (index - (lines.length - 1) / 2) * size * 0.98;
      context.fillText(
        line,
        x + CELL.width / 2,
        y + CELL.height / 2 + shift + 1,
      );
    });
  });

  const nameAt = Math.floor(NAME_CELL / GRID.columns) * CELL.height;
  context.fillStyle = HULL;
  context.fillRect(0, nameAt, CELL.width * 2, CELL.height);
  context.fillStyle = "#ffffff";
  context.font = font(44);
  context.fillText(name, CELL.width, nameAt + CELL.height / 2 + 1, 480);

  const wall = (cell: number, rows: number, columns: number) => {
    const x = (cell % GRID.columns) * CELL.width;
    const y = Math.floor(cell / GRID.columns) * CELL.height;
    context.fillStyle = "#f3f6fa";
    context.fillRect(x, y, CELL.width, CELL.height);
    context.fillStyle = "#16283f";
    const [stepX, stepY] = [CELL.width / columns, CELL.height / rows];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        context.fillRect(
          x + (column + 0.22) * stepX,
          y + (row + 0.3) * stepY,
          stepX * 0.56,
          stepY * 0.4,
        );
      }
    }
  };
  wall(WINDOWS_CELL, 4, 6);
  wall(BRIDGE_CELL, 1, 9);

  const flatY = Math.floor(FLAT_CELL / GRID.columns) * CELL.height;
  context.fillStyle = "#ffffff";
  context.fillRect(0, flatY, CELL.width, CELL.height);
  PAINT.forEach(({ box }, index) => {
    paintSide(context, FLAT_CELL + 1 + index, box);
  });
  return canvas;
};
