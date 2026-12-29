type Point = readonly [number, number, number];

/** A soft round piece of smoke, dust or fire. */
interface Puff {
  place: [number, number, number];
  speed: [number, number, number];
  age: number;
  life: number;
  size: number;
  /** How much larger it is at its end. */
  growth: number;
  /** From soot at 0 to white at 1. */
  tone: number;
  /** How much it shines at first, like fire. */
  heat: number;
  thickness: number;
  /** Speed up, or down when it is negative. */
  lift: number;
  seed: number;
}

type Kind = "smoke" | "dust" | "fire" | "spark";

const KINDS: Record<
  Kind,
  Omit<Puff, "place" | "speed" | "age" | "seed"> & { spread: number }
> = {
  smoke: {
    ...{ life: 3, size: 0.22, growth: 1.35, tone: 0.17, heat: 0.7 },
    ...{ thickness: 0.6, lift: 1.5, spread: 0.35 },
  },
  dust: {
    ...{ life: 1.7, size: 0.2, growth: 1.15, tone: 0.72, heat: 0 },
    ...{ thickness: 0.34, lift: 0.25, spread: 1.1 },
  },
  fire: {
    ...{ life: 0.7, size: 0.3, growth: 0.75, tone: 0.3, heat: 1 },
    ...{ thickness: 0.8, lift: 0.9, spread: 1.6 },
  },
  spark: {
    ...{ life: 0.6, size: 0.05, growth: -0.03, tone: 1, heat: 3 },
    ...{ thickness: 1, lift: -7, spread: 3.2 },
  },
};
/** The most pieces in the air at once. */
const MOST = 150;

/** Air that the end of a wing leaves behind: points with their age. */
interface Stream {
  points: { place: [number, number, number]; age: number }[];
}
/** Seconds until a stream is gone, and between two of its points. */
const LIFE = 2.3;
const STEP = 0.045;

/** Floats per corner: place 3, middle 2, tone, heat, thickness, seed. */
export const SOFT_STRIDE = 9;

/** Everything soft that flies behind the aeroplane. */
export const createSmoke = () => {
  let puffs: Puff[] = [];
  let streams: Stream[] = [{ points: [] }, { points: [] }];
  let count = 0;

  const chance = () => {
    count += 1;
    const wave = Math.sin(count * 12.9898) * 43758.5453;
    return (wave - Math.floor(wave)) * 2 - 1;
  };

  return {
    clear: () => {
      puffs = [];
      streams = [{ points: [] }, { points: [] }];
    },

    /** Lets some pieces out here, on average this many. */
    puff: (kind: Kind, place: Point, speed: Point, many: number) => {
      const { spread, ...look } = KINDS[kind];
      const whole = Math.floor(many + (chance() + 1) / 2);
      for (let index = 0; index < whole; index += 1) {
        const size = look.size * (1 + 0.35 * chance());
        puffs.push({
          ...look,
          size,
          life: look.life * (1 + 0.3 * chance()),
          place: [
            place[0] + chance() * size * 0.6,
            place[1] + chance() * size * 0.4,
            place[2] + chance() * size * 0.6,
          ],
          speed: [
            speed[0] + chance() * spread,
            speed[1] + Math.abs(chance()) * spread * 0.6,
            speed[2] + chance() * spread,
          ],
          age: 0,
          seed: (chance() + 1) / 2,
        });
      }
      if (puffs.length > MOST) puffs = puffs.slice(-MOST);
    },

    /** One step. The air behind the wings moves with this speed. */
    step: (elapsed: number, ends: readonly Point[] | null, air: Point) => {
      puffs = puffs.filter((item) => {
        item.age += elapsed;
        const slower = Math.exp(-elapsed * 1.4);
        item.speed[1] += item.lift * elapsed;
        for (const axis of [0, 1, 2] as const) {
          item.speed[axis] *= slower;
          item.place[axis] += item.speed[axis] * elapsed;
        }
        return item.age < item.life;
      });
      streams.forEach(({ points }, index) => {
        for (const point of points) {
          point.age += elapsed;
          for (const axis of [0, 1, 2] as const) {
            point.place[axis] += air[axis] * elapsed;
          }
        }
        while (points.length > 0 && points[points.length - 1].age > LIFE) {
          points.pop();
        }
        if (!ends) return;
        const [x, y, z] = ends[index];
        // The aeroplane came back from the other side of the window.
        if (points[0] && Math.abs(points[0].place[0] - x) > 8)
          points.length = 0;
        // The first point stays at the wing until the next one is due.
        if (points.length > 1 && points[1].age < STEP) {
          points[0] = { place: [x, y, z], age: 0 };
        } else {
          points.unshift({ place: [x, y, z], age: 0 });
        }
      });
    },

    /** Corners of triangles that face the reader. Heights of the streams are
     * from the eye, so they follow the page. */
    corners: (altitude: number): Float32Array<ArrayBuffer> => {
      const out: number[] = [];
      const quad = (
        corners: readonly (readonly number[])[],
        looks: readonly (readonly number[])[],
      ) => {
        for (const corner of [0, 1, 2, 0, 2, 3]) {
          out.push(...corners[corner], ...looks[corner]);
        }
      };
      for (const { points } of streams) {
        const sides = points.map(({ place: [x, y, z], age }, index) => {
          const before = points[Math.max(0, index - 1)].place;
          const after = points[Math.min(points.length - 1, index + 1)].place;
          const [near, far] = [Math.max(1, -before[2]), Math.max(1, -after[2])];
          const across = after[0] / far - before[0] / near;
          const along = after[1] / far - before[1] / near;
          const size = Math.hypot(across, along) || 1;
          const part = age / LIFE;
          const half = 0.022 + 0.1 * part ** 0.8;
          const [left, up] = [
            (-along / size) * half,
            (across / size) * half,
          ] as const;
          const thickness =
            0.85 * Math.min(1, part / 0.04) * Math.max(0, 1 - part) ** 1.4;
          return { x, y: y + altitude, z, left, up, thickness };
        });
        for (let index = 1; index < sides.length; index += 1) {
          const [a, b] = [sides[index - 1], sides[index]];
          quad(
            [
              [a.x + a.left, a.y + a.up, a.z],
              [a.x - a.left, a.y - a.up, a.z],
              [b.x - b.left, b.y - b.up, b.z],
              [b.x + b.left, b.y + b.up, b.z],
            ],
            [
              [0, 1, 1, 0, a.thickness, -1],
              [0, -1, 1, 0, a.thickness, -1],
              [0, -1, 1, 0, b.thickness, -1],
              [0, 1, 1, 0, b.thickness, -1],
            ],
          );
        }
      }
      for (const item of [...puffs].sort((a, b) => a.place[2] - b.place[2])) {
        const part = item.age / item.life;
        const half = item.size + item.growth * part ** 0.6;
        const [x, y, z] = item.place;
        const heat =
          item.heat * Math.max(0, 1 - part * (item.lift < 0 ? 1 : 3));
        const thickness =
          item.thickness * Math.min(1, part / 0.06) * (1 - part) ** 1.2;
        const corners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const;
        quad(
          corners.map(([left, up]) => [x + left * half, y + up * half, z]),
          corners.map(([left, up]) => [
            ...[left, up, item.tone, heat, thickness, item.seed],
          ]),
        );
      }
      return new Float32Array(out);
    },
  };
};
