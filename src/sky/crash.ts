import type { Body } from "./flight";

type Point = readonly [number, number, number];

/** Direction of the runway over the land, away from the reader. */
export const RUNWAY = [-0.2873, -0.9578] as const;
/** From the start of the runway to the place where it stops. */
const STOP = 17;
/** Heading of the way down when there is no time to turn along the runway. */
const HASTE = -0.98;
/** Height of the middle of the aeroplane when it lies on its belly. */
const BELLY = 0.62;
/** Speed at the touchdown, and seconds until it stands still. */
const FAST = 4.5;
const SKID = 3.5;

export interface Crash {
  age: number;
  /** Where the aeroplane was when it hit the tower. */
  from: Body;
  /** Seconds in the air after that. */
  air: number;
  /** Corners of its way down: start, two in between, touchdown. */
  way: readonly [Point, Point, Point, Point];
  /** Its heading when it touches the ground. */
  heading: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const mix = (from: number, to: number, part: number) =>
  from + (to - from) * part;
const smooth = (value: number) => {
  const part = clamp(value);
  return part * part * (3 - 2 * part);
};

/** The way of a damaged aeroplane from here to the runway. */
export const startCrash = (
  from: Body,
  speed: number,
  strip: readonly [number, number],
  ground: number,
): Crash => {
  const [x, y, z] = from.place;
  // It stops on the runway. Far from it, it slides there over the grass, and
  // next to it, it first turns along the runway.
  const near = clamp((x - strip[0] + 11.5) / 5);
  const heading = mix(HASTE, Math.atan2(RUNWAY[1], RUNWAY[0]), near);
  const [ahead, aside] = [Math.cos(heading), Math.sin(heading)];
  const slide = (FAST * SKID) / 2;
  const down: Point = [
    strip[0] + RUNWAY[0] * STOP - ahead * slide,
    ground + BELLY,
    strip[1] + RUNWAY[1] * STOP - aside * slide,
  ];
  const far = Math.hypot(down[0] - x, down[2] - z);
  const air = Math.min(5.6, Math.max(3.5, far / 3.2));
  const third = air / 3;
  return {
    age: 0,
    from,
    air,
    way: [
      from.place,
      [x + speed * third, y + 0.45 * third, z],
      [
        down[0] - ahead * FAST * third,
        down[1] + 0.8 * third,
        down[2] - aside * FAST * third,
      ],
      down,
    ],
    heading,
  };
};

/** Where the aeroplane is now. `rush` is its speed over the runway. */
export const crashAt = ({ age, from, air, way, heading }: Crash) => {
  if (age < air) {
    const u = age / air;
    const v = 1 - u;
    const at = (axis: 0 | 1 | 2) =>
      v ** 3 * way[0][axis] +
      3 * v * v * u * way[1][axis] +
      3 * v * u * u * way[2][axis] +
      u ** 3 * way[3][axis];
    const speed = (axis: 0 | 1 | 2) =>
      (3 / air) *
      (v * v * (way[1][axis] - way[0][axis]) +
        2 * v * u * (way[2][axis] - way[1][axis]) +
        u * u * (way[3][axis] - way[2][axis]));
    const [ahead, rise, aside] = [speed(0), speed(1), speed(2)];
    const course = Math.atan2(aside, ahead);
    // It shakes after the blow, then fights for its balance.
    const shake = Math.exp(-age * 1.1);
    const body: Body = {
      place: [at(0), at(1), at(2)],
      course: mix(from.course, course, smooth(u * 1.5)),
      roll:
        mix(from.roll, 0.05, smooth(u * 1.1)) -
        0.34 * Math.sin(Math.PI * smooth(u)) +
        0.32 * Math.sin(age * 7) * shake +
        0.08 * Math.sin(age * 3.7) * v,
      pitch:
        mix(from.pitch, 0.1, smooth(u * 1.4 - 0.4)) +
        0.5 * Math.atan2(rise, Math.hypot(ahead, aside)) * v +
        0.2 * Math.sin(age * 5.2) * shake,
    };
    return { body, rush: 0, still: false };
  }
  const slid = Math.min(SKID, age - air);
  const [x, y, z] = way[3];
  const far = FAST * slid - (FAST / SKID / 2) * slid * slid;
  const part = slid / SKID;
  const loose = Math.exp(-slid * 1.9);
  const body: Body = {
    place: [
      x + Math.cos(heading) * far,
      y + 0.3 * Math.abs(Math.sin(slid * 4.6)) * loose,
      z + Math.sin(heading) * far,
    ],
    // The tail slides to the side, and it leans on the good wing at the end.
    course: heading + 0.5 * smooth(part * 1.1),
    roll: mix(0.05, -0.1, smooth(part)) + 0.09 * Math.sin(slid * 8) * loose,
    pitch: 0.1 * Math.exp(-slid * 2.6),
  };
  return { body, rush: FAST * (1 - part), still: age - air > SKID + 0.7 };
};
