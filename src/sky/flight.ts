import { DROP_HEIGHT, LABELS, PLANE_LENGTH, RAMP } from "./plane";

type Point = readonly [number, number, number];

/** How the eye sees the sky: distance of the window, height, angle up. */
export const EYE = { lens: 1.15, altitude: 0.62, tilt: 0.13 };

/** A place in the window for the aeroplane, and how it drops the cargo. */
export interface Berth {
  /** From the middle of the window to the right and up, in its heights. */
  side: number;
  up: number;
  depth: number;
  /** Seconds between two containers. None are dropped at 0. */
  every: number;
  /** Speed of the containers to the left, down and towards the reader. */
  wind: Point;
  /** How far they spread to the right, below the aeroplane. */
  spread: number;
}

export interface Body {
  place: Point;
  /** Turns around the vertical, the long and the side axis. */
  course: number;
  roll: number;
  pitch: number;
}

export interface Drop extends Body {
  cargo: readonly string[];
  /** Which name of the cargo it carries. */
  label: number;
  /** How open the parachute is, 0 to 1. */
  open: number;
}

export interface FlightView {
  /** What the aeroplane has on board. */
  cargo: readonly string[];
  plane: Body;
  drops: Drop[];
}

interface Falling {
  cargo: readonly string[];
  number: number;
  from: Point;
  berth: Berth;
  age: number;
}

/** It flies away from the reader, so the open ramp is on the near side. */
const COURSE = -0.46;
/** Seconds to fly out of the window and to fly in with new cargo. */
const OUT = 0.9;
const IN = 2.6;
/** Containers below this height are deep in the clouds. */
const SUNK = -2.8;
/** Places next to the path, so parachutes do not cover each other. */
const LANES = [
  [0, 0.5],
  [3.4, -0.8],
  [1.8, 1.1],
  [4.6, -0.1],
];
/** Old cargo falls faster, to make place for the names that belong here. */
const HURRY = 3.5;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const mix = (from: number, to: number, part: number) =>
  from + (to - from) * part;

/** Turns a point of the aeroplane the same way the shader does. */
const turned = ([x, y, z]: Point, { course, roll, pitch }: Body): Point => {
  const [y1, z1] = [
    y * Math.cos(roll) - z * Math.sin(roll),
    y * Math.sin(roll) + z * Math.cos(roll),
  ];
  const [x2, y2] = [
    x * Math.cos(pitch) - y1 * Math.sin(pitch),
    x * Math.sin(pitch) + y1 * Math.cos(pitch),
  ];
  return [
    x2 * Math.cos(course) - z1 * Math.sin(course),
    y2,
    x2 * Math.sin(course) + z1 * Math.cos(course),
  ];
};

const falling = ({ cargo, number, from, berth, age }: Falling): Drop => {
  const { wind, spread } = berth;
  const [aside, near] = LANES[number % LANES.length];
  const spreading = clamp(age / 4.5) ** 0.8;
  const brake = 1 - Math.exp(-age * 1.5);
  // The parachute stops the fall, then the container sways under it.
  const sway = Math.exp(-age * 0.35) * 0.34 + 0.07;
  const swing = Math.sin(age * 1.7 + number * 2.1) * sway * brake;
  return {
    cargo,
    label: number % Math.min(cargo.length, LABELS),
    open: clamp((age - 0.25) / 0.9) ** 0.7,
    place: [
      from[0] -
        wind[0] * age -
        0.55 * brake +
        aside * spread * spreading +
        swing * DROP_HEIGHT * 0.45,
      from[1] - wind[1] * age - 0.3 * brake,
      from[2] + wind[2] * age + near * spreading,
    ],
    course: -0.1 + 0.32 * Math.sin(number * 1.9) + 0.1 * Math.sin(age * 0.5),
    roll: 0.05 * Math.sin(age * 1.3 + number),
    pitch: swing,
  };
};

/** Deep in the clouds, or behind the left edge of the window. */
const gone = ({ place: [x, y, z] }: Drop, aspect: number) =>
  y < SUNK || (x + 1.2) * EYE.lens < (aspect / 2) * z;

/** One aeroplane that brings cargo, drops it and comes back with the next. */
export const createFlight = () => {
  let air: Falling[] = [];
  let cargo: readonly string[] | null = null;
  let pose = { side: 0, up: 0, depth: 0 };
  let flown = 0;
  let leaving = false;
  let dropped = 0;
  let sinceDrop = 0;

  const planeAt = (
    seconds: number,
    aspect: number,
    ahead: number,
    entering: number,
  ): Body => {
    const { lens, altitude, tilt } = EYE;
    const far = ((aspect / 2 + 0.5) * pose.depth) / lens + PLANE_LENGTH / 2;
    const run =
      ahead * far - entering * (far + (pose.side * pose.depth) / lens);
    return {
      place: [
        (pose.side * pose.depth) / lens + run,
        altitude +
          ((pose.up + tilt) * pose.depth) / lens +
          Math.sin(seconds * 0.6) * 0.05 +
          ahead * 0.9 -
          entering * 1.1,
        -pose.depth - ahead * 2 + entering * pose.depth * 0.36,
      ],
      course: COURSE - entering * 0.12,
      roll: -0.2 + Math.sin(seconds * 0.47) * 0.035 - entering * 0.28,
      pitch: 0.05 + Math.sin(seconds * 0.38 + 1) * 0.012 + ahead * 0.16,
    };
  };

  return {
    /** A still picture, with containers on their way down. */
    still: (
      berth: Berth,
      load: readonly string[],
      aspect: number,
    ): FlightView => {
      pose = berth;
      const plane = planeAt(0, aspect, 0, 0);
      const from = turned(RAMP, plane);
      const drops: Drop[] = [];
      for (let number = 0; berth.every > 0; number += 1) {
        const drop = falling({
          cargo: load,
          number,
          berth,
          age: (number + 0.62) * berth.every,
          from: [
            from[0] + plane.place[0],
            from[1] + plane.place[1],
            from[2] + plane.place[2],
          ],
        });
        if (gone(drop, aspect)) break;
        drops.push(drop);
      }
      return { cargo: load, plane, drops };
    },

    /** One step of the flight. `fresh` starts it again from the left. */
    fly: (
      berth: Berth,
      load: readonly string[],
      {
        aspect,
        seconds,
        elapsed,
        fresh,
      }: { aspect: number; seconds: number; elapsed: number; fresh: boolean },
    ): FlightView => {
      if (fresh || !cargo) {
        air = [];
        cargo = load;
        pose = berth;
        flown = 0;
        leaving = false;
        sinceDrop = 0;
      }
      if (load !== cargo && !leaving) {
        leaving = true;
        flown = 0;
      }
      flown += elapsed;
      if (leaving && flown > OUT) {
        leaving = false;
        flown = 0;
        sinceDrop = 0;
        dropped = 0;
        cargo = load;
        pose = berth;
      }
      const ease = 1 - Math.exp(-elapsed / 1.1);
      pose = {
        side: mix(pose.side, berth.side, ease),
        up: mix(pose.up, berth.up, ease),
        depth: mix(pose.depth, berth.depth, ease),
      };
      const ahead = leaving ? clamp(flown / OUT) ** 2 : 0;
      const entering = leaving ? 0 : (1 - clamp(flown / IN)) ** 3;
      const plane = planeAt(seconds, aspect, ahead, entering);

      sinceDrop += elapsed;
      // The first ones leave while the aeroplane still flies in.
      const wait =
        dropped === 0 ? IN * 0.6 : berth.every * (dropped < 3 ? 0.6 : 1);
      if (!leaving && berth.every > 0 && sinceDrop > wait) {
        const from = turned(RAMP, plane);
        air.push({
          cargo,
          number: dropped,
          berth,
          age: 0,
          from: [
            from[0] + plane.place[0],
            from[1] + plane.place[1],
            from[2] + plane.place[2],
          ],
        });
        dropped += 1;
        sinceDrop = 0;
      }
      const drops: Drop[] = [];
      air = air.filter((item) => {
        item.age += elapsed * (item.cargo === load ? 1 : HURRY);
        const drop = falling(item);
        if (gone(drop, aspect)) return false;
        drops.push(drop);
        return true;
      });
      return { cargo, plane, drops };
    },
  };
};
