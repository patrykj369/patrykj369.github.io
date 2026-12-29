type Colour = readonly [number, number, number];
type Point = readonly [number, number, number];
type Pair = readonly [number, number];

/** Floats per vertex: place 3, normal 3, texture 2, tint 3, then 4 of `Vertex`. */
export const STRIDE = 15;

/** The texture is a grid of small pictures: names of the cargo, then paint. */
const ATLAS = 1024;
const CELL = { width: 256, height: 128 };
const COLUMNS = 4;
const NAME_CELL = 24;
const MARK_CELL = 26;
const FLAT_CELL = 27;
/** The most names that one texture holds. */
export const LABELS = 24;

const PAINT = [
  { box: "#0f5cc0", text: "#ffffff" },
  { box: "#e8843c", text: "#1c1206" },
  { box: "#eef3f8", text: "#0a2a55" },
  { box: "#0c2f63", text: "#ffffff" },
  { box: "#3f9bd8", text: "#06203f" },
];

const WHITE: Colour = [1, 1, 1];
const PEARL: Colour = [0.9, 0.93, 0.97];
const NAVY: Colour = [0.07, 0.22, 0.46];
const ORANGE: Colour = [0.93, 0.5, 0.2];
const STEEL: Colour = [0.55, 0.62, 0.71];
const DARK: Colour = [0.05, 0.08, 0.14];
const SOOT: Colour = [0.1, 0.1, 0.11];

/** Size of a container, and where its parachute is above its middle. */
export const BOX = { length: 1.2, height: 0.56, width: 0.52 };
const CANOPY = { radius: 0.7, rim: 1.1, top: 1.54, gores: 12 };
export const DROP_HEIGHT = CANOPY.top;

/** Where the containers leave the aeroplane, in its own space. */
export const RAMP: Point = [-2.1, -0.62, 0];
export const PLANE_LENGTH = 6.3;
/** Parts of a wing with an engine under them. */
const ENGINES = [0.32, 0.62];

/** The front edge and the width of a wing, from its root at 0 to its end. */
const wingAt = (part: number, side: number) => ({
  front: [
    1.05 - 1.85 * part,
    0.5 - 0.1 * part,
    side * (0.05 + 3.35 * part),
  ] as Point,
  chord: 1.5 - 0.98 * part,
});
/** Lines through the body, the wings and the fin, with their half width. */
export const OUTLINE: readonly (readonly [Point, Point, number])[] = [
  [[2.6, 0, 0], [-2.9, 0.15, 0], 0.55],
  [wingAt(0, 1).front, wingAt(1, 1).front, 0.4],
  [wingAt(0, -1).front, wingAt(1, -1).front, 0.4],
  [[-2.2, 0.3, 0], [-3, 1.33, 0], 0.35],
];

/** The end of a wing, where the air leaves it. */
export const wingEnd = (side: number): Point => {
  const [x, y, z] = wingAt(1, side).front;
  return [x - 0.5, y, z];
};
/** The near wing breaks here, and the engine next to it burns. */
const BREAK = 0.8;
export const BURNING: Point = (() => {
  const [x, y, z] = wingAt(ENGINES[1], 1).front;
  return [x - 0.1, y - 0.2, z];
})();

/** Corner of a name in the texture, in shares of its size. */
export const labelAt = (index: number): Pair => [
  ((index % COLUMNS) * CELL.width) / ATLAS,
  (Math.floor(index / COLUMNS) * CELL.height) / ATLAS,
];

const inCell = (cell: number, x: number, y: number): Pair => {
  const [left, top] = labelAt(cell);
  return [left + (x * CELL.width) / ATLAS, top + (y * CELL.height) / ATLAS];
};
const FLAT = inCell(FLAT_CELL, 0.5, 0.5);
/** The bare steel at the edge of every name. */
const EDGE = inCell(0, 0.05, 0.5);

const minus = (a: Point, b: Point): Point => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Point): Point => {
  const size = Math.hypot(...a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
};
const middle = (points: readonly Point[]): Point => {
  const sum = points.reduce(
    (all, point) => [all[0] + point[0], all[1] + point[1], all[2] + point[2]],
    [0, 0, 0] as Point,
  );
  return [
    sum[0] / points.length,
    sum[1] / points.length,
    sum[2] / points.length,
  ];
};
const range = (count: number) => Array.from({ length: count }, (_, i) => i);

interface Vertex {
  uv?: Pair;
  tint?: Colour;
  /** 1 moves the texture to the name of the container that is drawn. */
  label?: number;
  /** 1 opens with the parachute. */
  cloth?: number;
  /** 1 shines after dark. For cloth it is the number of its stripe. */
  lamp?: number;
  /** How far back this part of a trail is, 0 to 1. */
  back?: number;
}

const createMesh = () => {
  const out: number[] = [];

  const vertex = (place: Point, normal: Point, look: Vertex) => {
    const { uv = FLAT, tint = WHITE } = look;
    const { label = 0, cloth = 0, lamp = 0, back = 0 } = look;
    out.push(...place, ...normal, ...uv, ...tint, label, cloth, lamp, back);
  };

  /** A smooth skin over rings of points. `look` paints one tile of it. */
  const loft = (
    rings: readonly (readonly Point[])[],
    look: (ring: number, step: number) => Vertex = () => ({}),
    uv?: (ring: number, step: number) => Pair,
    back?: (ring: number) => number,
    /** How much soot is on one point, 0 to 1. */
    soot?: (ring: number, step: number) => number,
  ) => {
    const last = rings.length - 1;
    const normals = rings.map((ring, at) => {
      const before = rings[Math.max(0, at - 1)];
      const after = rings[Math.min(last, at + 1)];
      const end = ring.length - 1;
      const closed = Math.hypot(...minus(ring[0], ring[end])) < 1e-6;
      const raw = ring.map((_, step) => {
        const back = step === 0 ? (closed ? end - 1 : 0) : step - 1;
        const next = step === end ? (closed ? 1 : end) : step + 1;
        return unit(
          cross(
            minus(ring[next], ring[back]),
            minus(after[step], before[step]),
          ),
        );
      });
      const centre = middle(ring);
      const outward = raw.reduce(
        (sum, normal, step) => sum + dot(normal, minus(ring[step], centre)),
        0,
      );
      return outward < 0 ? raw.map(([x, y, z]): Point => [-x, -y, -z]) : raw;
    });
    for (let ring = 0; ring < last; ring += 1) {
      for (let step = 0; step < rings[ring].length - 1; step += 1) {
        const paint = look(ring, step);
        for (const [r, s] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
          [1, 1],
          [0, 1],
        ]) {
          const dark = soot?.(ring + r, step + s) ?? 0;
          const [red, green, blue] = paint.tint ?? WHITE;
          vertex(rings[ring + r][step + s], normals[ring + r][step + s], {
            ...paint,
            tint: [
              red + (SOOT[0] - red) * dark,
              green + (SOOT[1] - green) * dark,
              blue + (SOOT[2] - blue) * dark,
            ],
            uv: uv?.(ring + r, step + s) ?? paint.uv,
            back: back?.(ring + r),
          });
        }
      }
    }
  };

  /** A flat tile: left bottom, right bottom, right top, left top. */
  const tile = (
    corners: readonly [Point, Point, Point, Point],
    look: readonly [Vertex, Vertex, Vertex, Vertex],
  ) => {
    const normal = unit(
      cross(minus(corners[1], corners[0]), minus(corners[3], corners[0])),
    );
    for (const corner of [0, 1, 2, 0, 2, 3]) {
      vertex(corners[corner], normal, look[corner]);
    }
  };

  /** Six flat sides between two tiles, one above the other. */
  const block = (
    low: readonly [Point, Point, Point, Point],
    high: readonly [Point, Point, Point, Point],
    look: Vertex,
  ) => {
    const all = [look, look, look, look] as const;
    tile(high, all);
    tile([low[3], low[2], low[1], low[0]], all);
    for (const at of range(4)) {
      const next = (at + 1) % 4;
      tile([low[at], low[next], high[next], high[at]], all);
    }
  };

  return { out, loft, tile, block };
};

/** Cross section of a wing: along the chord, thick in front, thin behind. */
const wingRing = (
  front: Point,
  chord: number,
  depth: number,
  upright: boolean,
) => {
  const sides = 9;
  const outline = [
    ...range(sides + 1).map((i) => [1 - i / sides, 1] as const),
    ...range(sides + 1)
      .slice(1)
      .map((i) => [i / sides, -1] as const),
  ];
  return outline.map(([along, side]): Point => {
    const at = along ** 1.6;
    const thick =
      5 *
      depth *
      chord *
      (0.2969 * Math.sqrt(at) -
        0.126 * at -
        0.3516 * at ** 2 +
        0.2843 * at ** 3 -
        0.1036 * at ** 4) *
      side;
    return [
      front[0] - at * chord,
      front[1] + (upright ? 0 : thick),
      front[2] + (upright ? thick : 0),
    ];
  });
};

const BODY = 0.56;
/** The body at x: middle, half height and half width. */
const bodyAt = (x: number) => {
  if (x > 1.75) {
    const part = Math.min(1, (x - 1.75) / 1.4);
    const size = Math.sqrt(Math.max(0, 1 - part ** 2.3));
    return { y: -0.13 * part ** 2, up: BODY * size, half: BODY * size };
  }
  if (x < -0.9) {
    const part = Math.min(1, (-0.9 - x) / 2.25);
    const top = BODY - 0.05 * part;
    const bottom = -BODY + 0.86 * part ** 1.25;
    return {
      y: (top + bottom) / 2,
      up: (top - bottom) / 2,
      half: BODY * (1 - 0.78 * part ** 1.7),
    };
  }
  return { y: 0, up: BODY, half: BODY };
};
/** A point on the body, the angle goes from the top to the near side. */
const onBody = (x: number, degrees: number, over = 0): Point => {
  const { y, up, half } = bodyAt(x);
  const angle = (degrees / 180) * Math.PI;
  return [
    x,
    y + (up + over) * Math.cos(angle),
    (half + over) * Math.sin(angle),
  ];
};

type Mesh = ReturnType<typeof createMesh>;

/** A piece of a wing between two parts of it. */
const addWing = (
  { loft }: Mesh,
  side: number,
  stations: readonly number[],
  burnt = false,
) =>
  loft(
    stations.map((part) => {
      const { front, chord } = wingAt(part, side);
      return wingRing(front, chord, part === 1 ? 0.02 : 0.125, false);
    }),
    (ring, step) => {
      const part = stations[ring];
      if (burnt && part > 0.52 && (part > 0.7 || step % 5 !== 0)) {
        return { tint: SOOT };
      }
      if (part >= 0.9) return { tint: NAVY };
      return { tint: step > 5 && step < 12 ? WHITE : PEARL };
    },
  );

/** The small fin at the end of a wing. */
const addWinglet = ({ loft }: Mesh, side: number) => {
  const [x, y, z] = wingAt(1, side).front;
  loft(
    [0, 1].map((part) =>
      wingRing(
        [x - 0.02 - 0.22 * part, y + 0.42 * part, z],
        0.48 - 0.2 * part,
        0.09,
        true,
      ),
    ),
    () => ({ tint: ORANGE }),
  );
};

/**
 * Vertices of a cargo aeroplane with an open ramp. It flies along x. After a
 * crash it has no ramp, no end of the near wing, and marks of the fire.
 */
export const buildPlane = (broken = false): Float32Array<ArrayBuffer> => {
  const mesh = createMesh();
  const { out, loft, tile, block } = mesh;
  /** Dents in the nose. */
  const dent = (x: number, turn: number) =>
    broken && x > 1.9
      ? 1 -
        0.13 *
          Math.min(1, (x - 1.9) / 0.6) *
          (0.5 + 0.5 * Math.sin(turn * 0.09 + x * 7))
      : 1;

  // Body: white, with a navy belly, an orange line and a dark cargo hold.
  const places = range(61).map((i) => {
    const part = i / 60;
    // Shorter steps at the nose, where the body bends most.
    return (
      -3.15 +
      6.3 *
        (part < 0.78
          ? (part / 0.78) * 0.8
          : 1 - 0.2 * ((1 - part) / 0.22) ** 1.7)
    );
  });
  const turns = range(37).map((i) => i * 10);
  loft(
    places.map((x) =>
      turns.map((turn): Point => {
        const [along, up, side] = onBody(x, turn);
        const size = dent(x, turn % 360);
        return [along, up * size, side * size];
      }),
    ),
    (ring, step) => {
      const x = (places[ring] + places[ring + 1]) / 2;
      const turn = Math.abs(((step * 10 + 5 + 180) % 360) - 180);
      if (x > 2.42 && x < 2.72 && turn < 72) return { tint: DARK, lamp: 1 };
      if (x < -1.1 && x > -2.65 && turn > 128) return { tint: DARK };
      return { tint: turn > 120 ? NAVY : turn > 110 ? ORANGE : WHITE };
    },
    undefined,
    undefined,
    // Darker to the nose, in soft clouds.
    (ring, step) => {
      if (!broken) return 0;
      const x = places[ring];
      const turn = ((step % 36) / 36) * Math.PI * 2;
      const cloud = Math.sin(turn * 4 + x * 2) * Math.sin(x * 5 - turn * 3);
      return Math.min(0.9, Math.max(0, (x - 1.5) * 0.5 + cloud * 0.18));
    },
  );

  // The name along the near side, between the wing and the line.
  const [from, to] = [-1.5, 1.35];
  const steps = 14;
  loft(
    range(steps + 1).map((i) =>
      range(5).map((j) =>
        onBody(from + ((to - from) * i) / steps, 70 + j * 9, 0.008),
      ),
    ),
    undefined,
    (ring, step) =>
      inCell(NAME_CELL, 0.02 + (1.96 * ring) / steps, 0.25 + (step / 4) * 0.5),
  );

  // The ramp, open below the tail.
  const hinge = -BODY + 0.03;
  const plate = (drop: number): [Point, Point, Point, Point] => [
    [-2.25, hinge - 0.42 - drop, 0.36],
    [-1.12, hinge - drop, 0.4],
    [-1.12, hinge - drop, -0.4],
    [-2.25, hinge - 0.42 - drop, -0.36],
  ];
  if (!broken) block(plate(0.06), plate(0), { tint: STEEL });

  for (const side of [1, -1]) {
    const wing = (part: number) => wingAt(part, side);
    const hurt = broken && side === 1;
    addWing(
      mesh,
      side,
      hurt
        ? [0, 0.15, 0.3, 0.45, 0.55, 0.6, 0.68, 0.75, BREAK]
        : [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 0.97, 1],
      hurt,
    );
    if (!hurt) addWinglet(mesh, side);

    // Two engines under it.
    for (const part of ENGINES) {
      const { front } = wing(part);
      const [x, y, z] = [front[0] + 0.02, front[1] - 0.3, front[2]];
      const profile = [
        [0.3, 0],
        [0.33, 0.15],
        [0.46, 0.185],
        [0.4, 0.215],
        [0.2, 0.235],
        [-0.1, 0.225],
        [-0.38, 0.165],
        [-0.39, 0.12],
        [-0.62, 0.05],
        [-0.64, 0],
      ] as const;
      loft(
        profile.map(([along, radius]) =>
          range(17).map((i): Point => {
            const angle = (i / 16) * Math.PI * 2;
            return [
              x + along,
              y + radius * Math.cos(angle),
              z + radius * Math.sin(angle),
            ];
          }),
        ),
        (ring) => {
          if (hurt && part === ENGINES[1]) return { tint: SOOT };
          if (ring < 2) return { tint: DARK };
          if (ring === 2) return { tint: PEARL };
          return { tint: ring < 6 ? NAVY : STEEL };
        },
      );
      const strut = (
        up: number,
        back: number,
      ): [Point, Point, Point, Point] => [
        [x + 0.2 - back, y + up, z + 0.03],
        [x - 0.45 - back, y + up, z + 0.03],
        [x - 0.45 - back, y + up, z - 0.03],
        [x + 0.2 - back, y + up, z - 0.03],
      ];
      block(strut(0.16, 0), strut(0.34, 0.12), { tint: PEARL });
    }

    // Wheels are folded into this part.
    loft(
      range(13).map((i) => {
        const part = i / 12;
        const size = Math.sqrt(Math.max(0, 1 - (2 * part - 1) ** 4));
        return range(13).map((j): Point => {
          const angle = (j / 12) * Math.PI * 2;
          return [
            -0.85 + 1.9 * part,
            -0.4 + 0.2 * size * Math.cos(angle),
            side * (0.44 + 0.2 * size * Math.sin(angle)),
          ];
        });
      }),
      () => ({ tint: NAVY }),
    );

    // Tail plane, on top of the fin.
    loft(
      [0, 0.5, 0.94, 1].map((part) =>
        wingRing(
          [-2.66 - 0.5 * part, 1.33 - 0.03 * part, side * 1.25 * part],
          0.78 - 0.36 * part,
          part === 1 ? 0.02 : 0.11,
          false,
        ),
      ),
      () => ({ tint: PEARL }),
    );
  }

  // Fin, with a cloud on it.
  loft(
    [0, 0.33, 0.66, 1].map((part) =>
      wingRing(
        [-1.85 - 0.86 * part, 0.3 + 1.06 * part, 0],
        1.3 - 0.5 * part,
        0.1,
        true,
      ),
    ),
    () => ({ tint: NAVY }),
  );
  const mark = { x: -2.78, y: 0.8, width: 0.62, height: 0.31, z: 0.066 };
  tile(
    [
      [mark.x - mark.width / 2, mark.y - mark.height / 2, mark.z],
      [mark.x + mark.width / 2, mark.y - mark.height / 2, mark.z],
      [mark.x + mark.width / 2, mark.y + mark.height / 2, mark.z],
      [mark.x - mark.width / 2, mark.y + mark.height / 2, mark.z],
    ],
    [
      { uv: inCell(MARK_CELL, 0.02, 0.98) },
      { uv: inCell(MARK_CELL, 0.98, 0.98) },
      { uv: inCell(MARK_CELL, 0.98, 0.02) },
      { uv: inCell(MARK_CELL, 0.02, 0.02) },
    ],
  );
  return new Float32Array(out);
};

/** The end of the near wing that a crash tears off. Its middle is at zero. */
export const buildScrap = (): Float32Array<ArrayBuffer> => {
  const mesh = createMesh();
  addWing(mesh, 1, [BREAK, 0.9, 0.97, 1]);
  addWinglet(mesh, 1);
  const [x, y, z] = wingAt((1 + BREAK) / 2, 1).front;
  const { out } = mesh;
  for (let at = 0; at < out.length; at += STRIDE) {
    out[at] -= x - 0.3;
    out[at + 1] -= y;
    out[at + 2] -= z;
  }
  return new Float32Array(out);
};

/** Four trails of the engines, one step long. The shader makes them longer. */
export const buildTrails = (): Float32Array<ArrayBuffer> => {
  const { out, loft } = createMesh();
  const rings = 14;
  for (const side of [1, -1]) {
    for (const part of ENGINES) {
      const { front } = wingAt(part, side);
      loft(
        range(rings + 1).map((ring) => {
          const radius = 0.1 + 0.34 * (ring / rings) ** 0.7;
          return range(13).map((step): Point => {
            const angle = (step / 12) * Math.PI * 2;
            return [
              front[0] - 0.6,
              front[1] - 0.3 + radius * Math.cos(angle),
              front[2] + radius * Math.sin(angle),
            ];
          });
        }),
        () => ({}),
        undefined,
        (ring) => ring / rings,
      );
    }
  }
  return new Float32Array(out);
};

/** A flat shadow of the aeroplane, without parts that cover each other. */
export const buildPlaneShadow = (): Float32Array<ArrayBuffer> => {
  const { out, loft } = createMesh();
  const flat = (lines: readonly (readonly [Pair, Pair])[]) =>
    loft(
      lines.map((line) => line.map(([along, side]): Point => [along, 0, side])),
    );
  flat(
    range(25).map((i) => {
      const along = -3.15 + (6.3 * i) / 24;
      const { half } = bodyAt(along);
      return [
        [along, half],
        [along, -half],
      ];
    }),
  );
  for (const side of [1, -1]) {
    flat(
      [0.14, 1].map((part) => {
        const { front, chord } = wingAt(part, side);
        return [
          [front[0], front[2]],
          [front[0] - chord, front[2]],
        ];
      }),
    );
    flat(
      [0.1, 1].map((part) => [
        [-2.66 - 0.5 * part, side * 1.25 * part],
        [-3.44 - 0.14 * part, side * 1.25 * part],
      ]),
    );
  }
  return new Float32Array(out);
};

/** A flat shadow of a container. */
export const buildBoxShadow = (): Float32Array<ArrayBuffer> => {
  const { out, tile } = createMesh();
  const [x, z] = [BOX.length * 0.53, BOX.width * 0.58];
  tile(
    [
      [-x, 0, z],
      [x, 0, z],
      [x, 0, -z],
      [-x, 0, -z],
    ],
    [{}, {}, {}, {}],
  );
  return new Float32Array(out);
};

/**
 * Hangars and the control tower. From the start of the runway they go along it
 * and to its right side, with zero on the land.
 */
export const buildAirport = (): Float32Array<ArrayBuffer> => {
  const { out, loft, tile, block } = createMesh();
  const WALL: Colour = [0.66, 0.72, 0.8];
  const ROOF: Colour = [0.5, 0.57, 0.67];
  const GLASS: Colour = [0.12, 0.2, 0.32];
  /** A box from its near left corner on the land, with this size. */
  const house = (
    [x, y, z]: Point,
    [long, high, wide]: Point,
    tint: Colour,
    lean = 0,
  ) => {
    const plate = (up: number, over: number): [Point, Point, Point, Point] => [
      [x - over, up, z + wide + over],
      [x + long + over, up, z + wide + over],
      [x + long + over, up, z - over],
      [x - over, up, z - over],
    ];
    block(plate(y, 0), plate(y + high, lean), { tint });
  };
  /** A tile on the wall that faces the reader. */
  const pane = (x: number, left: Pair, right: Pair, look: Vertex) =>
    tile(
      [
        [x, left[1], left[0]],
        [x, left[1], right[0]],
        [x, right[1], right[0]],
        [x, right[1], left[0]],
      ],
      [look, look, look, look],
    );

  // Three hangars behind the place for aeroplanes, their doors to the reader.
  [-20.6, -15.9, -11.2].forEach((left, index) => {
    const [near, wide, wall] = [47.5, 4.2, 1.15];
    house([near, 0, left], [6, wall, wide], WALL);
    const arc = (along: number, flat = 1) =>
      range(17).map((i): Point => {
        const angle = (i / 16) * Math.PI;
        return [
          along,
          wall + 1.15 * Math.sin(angle) * flat,
          left + wide / 2 - (wide / 2) * Math.cos(angle),
        ];
      });
    loft([arc(near), arc(near + 6)], () => ({ tint: ROOF }));
    loft([arc(near), arc(near, 0)], () => ({ tint: WALL }));
    // The doors: one is open and has light inside.
    const open = index === 1;
    for (const part of range(4)) {
      const from = left + 0.35 + part * 0.88;
      pane(near - 0.03, [from, 0], [from + 0.84, 1.5], {
        tint: open ? DARK : STEEL,
        lamp: open ? 0.85 : 0,
      });
    }
    pane(near - 0.03, [left + 1.4, 1.72], [left + 2.8, 1.92], {
      tint: GLASS,
      lamp: 0.7,
    });
  });

  // The control tower on the other side of the runway, with its low house.
  const [far, side] = [50, 7.2];
  house([far, 0, side], [3, 1.3, 5.4], WALL);
  for (const part of range(6)) {
    pane(
      far - 0.03,
      [side + 0.35 + part * 0.85, 0.5],
      [side + 0.95 + part * 0.85, 0.95],
      { tint: GLASS, lamp: part % 4 === 1 ? 0 : 0.8 },
    );
  }
  house([far + 0.6, 1.3, side + 1.1], [1.1, 3.7, 1.1], PEARL);
  house([far + 0.35, 5, side + 0.85], [1.6, 0.25, 1.6], STEEL);
  // Glass all around, wider at the top.
  house([far + 0.4, 5.25, side + 0.9], [1.5, 0.75, 1.5], GLASS, 0.22);
  const cabin = far + 0.4;
  pane(cabin - 0.17, [side + 0.8, 5.4], [side + 2.5, 5.85], {
    tint: GLASS,
    lamp: 0.75,
  });
  house([far + 0.1, 6, side + 0.6], [2.1, 0.16, 2.1], PEARL);
  house([far + 1.1, 6.16, side + 1.6], [0.07, 1.1, 0.07], ORANGE);
  return new Float32Array(out);
};

/** Vertices of a container, its middle is at zero. */
export const buildContainer = (): Float32Array<ArrayBuffer> => {
  const { out, tile, block } = createMesh();
  const [x, y, z] = [BOX.length / 2, BOX.height / 2, BOX.width / 2];
  const plate = (up: number): [Point, Point, Point, Point] => [
    [-x, up, z],
    [x, up, z],
    [x, up, -z],
    [-x, up, -z],
  ];
  block(plate(-y), plate(y), { uv: EDGE, label: 1 });
  // The name on both long sides.
  for (const side of [1, -1]) {
    const face = side * (z + 0.004);
    tile(
      [
        [-x * side, -y, face],
        [x * side, -y, face],
        [x * side, y, face],
        [-x * side, y, face],
      ],
      [
        { uv: inCell(0, 0.01, 0.98), label: 1 },
        { uv: inCell(0, 0.99, 0.98), label: 1 },
        { uv: inCell(0, 0.99, 0.02), label: 1 },
        { uv: inCell(0, 0.01, 0.02), label: 1 },
      ],
    );
  }

  return new Float32Array(out);
};

/** Vertices of the parachute and its lines, for a container at zero. */
export const buildParachute = (): Float32Array<ArrayBuffer> => {
  const { out, loft, tile } = createMesh();
  const [x, y, z] = [BOX.length / 2, BOX.height / 2, BOX.width / 2];
  // Every other stripe has the colour of the container.
  const { radius, rim, top, gores } = CANOPY;
  const parts = 3;
  const around = gores * parts;
  loft(
    range(8).map((ring) => {
      const rise = (ring / 7) * (Math.PI / 2);
      return range(around + 1).map((step): Point => {
        const angle = (step / around) * Math.PI * 2;
        const bulge = Math.abs(Math.sin((angle * gores) / 2));
        const size = radius * Math.cos(rise) ** 0.8 * (1 + 0.045 * bulge);
        return [
          size * Math.cos(angle),
          rim + (top - rim) * Math.sin(rise) + (ring === 0 ? 0.07 * bulge : 0),
          size * Math.sin(angle),
        ];
      });
    }),
    (_, step) =>
      Math.floor(step / parts) % 2
        ? { uv: EDGE, label: 1, cloth: 1, lamp: Math.floor(step / parts) }
        : { cloth: 1, lamp: Math.floor(step / parts) },
  );

  // Lines from the edge of the canopy to the corners of the container.
  for (const gore of range(gores)) {
    const angle = (gore / gores) * Math.PI * 2;
    const high: Point = [
      radius * Math.cos(angle),
      rim,
      radius * Math.sin(angle),
    ];
    const low: Point = [
      Math.sign(high[0] || 1) * (x - 0.04),
      y,
      Math.sign(high[2] || 1) * (z - 0.04),
    ];
    for (const [w, d] of [
      [0.009, 0],
      [0, 0.009],
    ]) {
      const rope = { tint: PEARL };
      tile(
        [
          [low[0] - w, low[1], low[2] - d],
          [low[0] + w, low[1], low[2] + d],
          [high[0] + w, high[1], high[2] + d],
          [high[0] - w, high[1], high[2] - d],
        ],
        [
          rope,
          rope,
          { ...rope, cloth: 1, lamp: gore },
          { ...rope, cloth: 1, lamp: gore },
        ],
      );
    }
  }
  return new Float32Array(out);
};

/** Splits a long name in two lines of similar length. */
const toLines = (text: string) => {
  const words = text.split(" ");
  if (text.length < 11 || words.length < 2) return [text];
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

/** Paints the texture with these names on the containers. */
export const paintCargo = (
  cargo: readonly string[],
  name: string,
): HTMLCanvasElement | null => {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS;
  canvas.height = ATLAS;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const { width, height } = CELL;
  const corner = (cell: number) =>
    [(cell % COLUMNS) * width, Math.floor(cell / COLUMNS) * height] as const;
  const font = (size: number) =>
    `750 ${size}px "Hanken Grotesk Variable", system-ui, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";

  cargo.slice(0, LABELS).forEach((text, cell) => {
    const paint = PAINT[cell % PAINT.length];
    const [x, y] = corner(cell);
    context.fillStyle = paint.box;
    context.fillRect(x, y, width, height);
    // Folded steel.
    for (let line = 26; line < width - 26; line += 9) {
      context.fillStyle = "rgba(0, 0, 0, 0.09)";
      context.fillRect(x + line, y + 12, 3, height - 24);
      context.fillStyle = "rgba(255, 255, 255, 0.07)";
      context.fillRect(x + line + 4, y + 12, 2, height - 24);
    }
    context.strokeStyle = "rgba(0, 0, 0, 0.24)";
    context.lineWidth = 6;
    context.strokeRect(x + 3, y + 3, width - 6, height - 6);

    const lines = toLines(text);
    let size = lines.length > 1 ? 50 : 60;
    context.font = font(size);
    const widest = Math.max(
      ...lines.map((line) => context.measureText(line).width),
    );
    size = Math.min(size, (size * (width - 30)) / widest);
    context.font = font(size);
    context.fillStyle = paint.text;
    lines.forEach((line, index) => {
      const shift = (index - (lines.length - 1) / 2) * size * 0.98;
      context.fillText(line, x + width / 2, y + height / 2 + shift + 2);
    });
  });

  const [nameX, nameY] = corner(NAME_CELL);
  context.fillStyle = "#ffffff";
  context.fillRect(nameX, nameY, width * 2, height);
  context.fillStyle = "#12386f";
  context.font = font(47);
  context.fillText(name, nameX + width, nameY + height / 2 + 1, 500);

  const [markX, markY] = corner(MARK_CELL);
  context.fillStyle = "#123875";
  context.fillRect(markX, markY, width, height);
  context.fillStyle = "#ffffff";
  context.beginPath();
  for (const [x, y, radius] of [
    [78, 78, 26],
    [116, 56, 36],
    [164, 70, 30],
    [186, 84, 20],
  ]) {
    context.moveTo(markX + x + radius, markY + y);
    context.arc(markX + x, markY + y, radius, 0, Math.PI * 2);
  }
  context.rect(markX + 78, markY + 74, 108, 30);
  context.fill();

  const [flatX, flatY] = corner(FLAT_CELL);
  context.fillStyle = "#ffffff";
  context.fillRect(flatX, flatY, width, height);
  return canvas;
};
