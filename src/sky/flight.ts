import { crashAt, startCrash, type Crash } from "./crash";
import {
  BOX,
  BURNING,
  DROP_HEIGHT,
  LABELS,
  OUTLINE,
  PLANE_LENGTH,
  RAMP,
  wingEnd,
} from "./plane";
import { createSmoke } from "./smoke";

type Point = readonly [number, number, number];

/** How the eye sees the sky: distance of the window, angle up. */
export const EYE = { lens: 1.15, tilt: 0.13 };

/** Heights of the flight, from above the clouds down to the land. */
export const HEIGHT = {
  start: 0.62,
  /** Under the clouds, over the first and the last project. */
  first: -5,
  last: -25,
  /** The eye at the end of the page. */
  end: -37.7,
  ground: -40,
};
/** Below this height the eye is under the clouds. */
const CLOUDS = -3;

/** A place in the window for the aeroplane, and how it drops the cargo. */
export interface Berth {
  /** From the middle of the window to the right and up, in its heights. */
  side: number;
  up: number;
  depth: number;
  /** Seconds between two containers. At 0 it drops none, and over the land it
   * waits outside of the window. */
  every: number;
  /** Speed of the containers to the left, down and towards the reader. */
  wind: Point;
  /** How far they spread to the right, below the aeroplane. */
  spread: number;
  /** Over the land it flies past the window and drops cargo between these. */
  zone?: readonly [number, number];
}

export interface Body {
  place: Point;
  /** Turns around the vertical, the long and the side axis. */
  course: number;
  roll: number;
  pitch: number;
}

interface Load {
  cargo: readonly string[];
  /** Which name of the cargo it is. */
  label: number;
}

export interface Drop extends Body, Load {
  id: number;
  /** How open the parachute is, 0 to 1. */
  open: number;
  fade: number;
}

/** What the engines leave behind when the aeroplane is in a hurry. */
export interface Trail extends Body {
  /** Its length. */
  stretch: number;
  fade: number;
}

/** A container without its parachute, in the air or on the land. */
export interface Loose extends Body, Load {
  shadow: boolean;
  fade: number;
}

/** What is left of a parachute, from whole at 0 to gone at 1. */
export interface Torn extends Body, Load {
  part: number;
}

export interface FlightView {
  /** What the aeroplane has on board. */
  cargo: readonly string[];
  /** Null while a damaged one is on its way down. */
  plane: Body | null;
  /** The aeroplane after it hit a tower, and the piece that it lost. */
  wreck: (Body & { fade: number }) | null;
  scrap: Body | null;
  /** Smoke, dust and the air behind the wings, see `createSmoke`. */
  soft: Float32Array<ArrayBuffer>;
  drops: Drop[];
  loose: Loose[];
  torn: Torn[];
  trails: Trail[];
}

/** The window and the reader at one moment. */
export interface Moment {
  aspect: number;
  /** Height of the eye. */
  altitude: number;
  seconds: number;
  elapsed: number;
  /** Where the reader looks, as in `toWindow`. */
  look: readonly [number, number];
  /** Where the reader steers, each from -1 to 1. */
  steer: readonly [number, number];
  /** Starts the flight again from the left. */
  fresh: boolean;
  /** Where the runway starts. */
  strip: readonly [number, number];
}

interface Falling extends Load {
  id: number;
  number: number;
  from: Point;
  berth: Berth;
  age: number;
}

interface Plunge extends Load {
  place: [number, number, number];
  speed: [number, number, number];
  course: number;
  roll: number;
  pitch: number;
  spin: number;
  /** Seconds that it slid down from others. */
  slid: number;
  /** Let go by the reader: it stays in the window and comes down level. */
  calm?: boolean;
  /** Knocked away: it tumbles over the land and turns while it does. */
  twist?: number;
  /** Where it slides when it came down inside of others. */
  way?: readonly [0 | 2, number];
}

interface Resting extends Load {
  place: [number, number, number];
  course: number;
  /** Half a turn when it lies on its roof. */
  pitch: number;
  /** Speed down, when the one below it was taken away. */
  sinking: number;
  /** Cut loose by the reader, so it stays longer. */
  cut: boolean;
  age: number;
  leaving: number;
}

/** The container in the hand of the reader. */
interface Held extends Load {
  place: [number, number, number];
  speed: [number, number, number];
  course: number;
  roll: number;
  pitch: number;
  /** Where the pointer is, and from there to the middle of the container. */
  hand: readonly [number, number];
  offset: readonly [number, number];
  /** Its depth when it was taken. */
  base: number;
  /** Lowest place in the window, above the footer. */
  floor: number;
}

/** It flies away from the reader, so the open ramp is on the near side. */
const COURSE = -0.46;
const BANK = -0.2;
/** Seconds to fly out of the window, to fly in, to fly past, and between. */
const OUT = 0.9;
const IN = 2.6;
/** Seconds of a dash: the way out, the empty sky, the end of its trails. */
const DASH = 1.3;
const AWAY = 0.5;
const VANISH = 1.6;
const PAST = 16;
const PAUSE = 2.5;
/** Seconds of the way past when it is just outside of the window. */
const NEAR = PAST * 0.1;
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
const GRAVITY = 7;
const TEAR = 1;
/** The most containers that lie on the land: dropped and cut loose. */
const RESTING = { dropped: 5, cut: 14 };
/** Middle of a container that lies on the land. */
const LEVEL = HEIGHT.ground + BOX.height / 2;
/** Further than this part from the middle of the lower one it slides down. */
const STEADY = 0.55;
/** Where cut containers lie: sideways in heights of the window, depth. */
const YARD = {
  wide: [
    [0.42, 13],
    [0.56, 14.5],
    [0.3, 14.2],
    [0.5, 16],
    [0.36, 15.8],
    [0.62, 12.8],
  ],
  tall: [
    [-0.03, 16.5],
    [-0.15, 17.5],
    [0.07, 18],
    [-0.07, 19.5],
    [-0.19, 19.5],
  ],
} as const;

/** Containers on each other that the aeroplane cannot fly over any more. */
const TOWER = 5;
/** From the middle of the aeroplane to its nose, along the window and away. */
const NOSE = [2.75, -1.35] as const;
/** How fast the air passes the wings, in lengths per second. */
const AIR = 4.6;
/** Seconds that a wreck burns, and until it is taken away. */
const BURN = 13;
const CLEARED = 28;
/** Nearest and furthest place where knocked containers stay. */
const FIELD = { wide: [-11.6, -23], tall: [-15.6, -24] } as const;

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));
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

/** Where a point of the aeroplane is in the sky. */
const pointOf = (plane: Body, point: Point): Point => {
  const [x, y, z] = turned(point, plane);
  const [left, up, near] = plane.place;
  return [left + x, up + y, near + z];
};

/** Where a place is in the window: from its middle, in its heights. */
export const toWindow = (
  [x, y, z]: Point,
  altitude: number,
  look: readonly [number, number],
) => {
  const scale = EYE.lens / Math.max(1, -z);
  return {
    x: (x - look[0] * 0.6) * scale - look[0] * 0.05,
    y: (y - altitude) * scale - EYE.tilt,
    scale,
  };
};

const falling = ({ id, cargo, label, number, from, berth, age }: Falling) => {
  const { wind, spread } = berth;
  const [aside, near] = LANES[number % LANES.length];
  const spreading = clamp(age / 4.5) ** 0.8;
  const brake = 1 - Math.exp(-age * 1.5);
  // The parachute stops the fall, then the container sways under it.
  const sway = Math.exp(-age * 0.35) * 0.34 + 0.07;
  const swing = Math.sin(age * 1.7 + number * 2.1) * sway * brake;
  return {
    id,
    cargo,
    label,
    open: clamp((age - 0.25) / 0.9) ** 0.7,
    fade: 1,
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
  } satisfies Drop;
};

/** How far a point is from a line between two others, in the window. */
const distance = (
  [x, y]: readonly [number, number],
  from: { x: number; y: number },
  to: { x: number; y: number },
) => {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const part = clamp(
    ((x - from.x) * dx + (y - from.y) * dy) / Math.max(1e-6, dx * dx + dy * dy),
  );
  return Math.hypot(x - from.x - dx * part, y - from.y - dy * part);
};

/** Deep in the clouds, or outside of the window. */
const gone = (place: Point, { aspect, altitude }: Moment) => {
  if (altitude > CLOUDS && place[1] < SUNK) return true;
  const { x, y, scale } = toWindow(place, altitude, [0, 0]);
  return x + 1.2 * scale < -aspect / 2 || Math.abs(y) > 0.5 + 2.6 * scale;
};

/** One aeroplane that brings cargo, drops it and comes back with the next. */
export const createFlight = () => {
  let air: Falling[] = [];
  let plunging: Plunge[] = [];
  let resting: Resting[] = [];
  let torn: Torn[] = [];
  let cut = new Set<number>();
  let cargo: readonly string[] | null = null;
  let berthNow: Berth | null = null;
  let pose = { side: 0, up: 0, depth: 0 };
  let flown = 0;
  let leaving = false;
  let dropped = 0;
  let sinceDrop = 0;
  let ids = 0;
  let yard = 0;
  let held: Held | null = null;
  let bank = 0;
  let nose = 0;
  let turning = 0;
  let lifting = 0;
  /** Seconds since the reader sent it away, or null. */
  let dash: number | null = null;
  let trails: Trail[] = [];
  let seen: Body | null = null;
  let shown: Drop[] = [];
  /** How far it turned from its way to meet a tower: down and nearer. */
  let aim = [0, 0];
  let noseAt = -Infinity;
  let crash: Crash | null = null;
  let wreck: { body: Body; age: number } | null = null;
  let scrap: { body: Body; speed: [number, number, number] } | null = null;
  const smoke = createSmoke();
  let knocks = 0;

  const reach = (aspect: number) =>
    ((aspect / 2 + 0.5) * pose.depth) / EYE.lens + PLANE_LENGTH / 2;

  const planeAt = (
    { aspect, altitude, seconds }: Moment,
    ahead: number,
    entering: number,
    past: number | null,
  ): Body => {
    const { lens, tilt } = EYE;
    const far = reach(aspect);
    const middle = (pose.side * pose.depth) / lens;
    const across =
      past === null
        ? middle + ahead * far - entering * (far + middle)
        : mix(-far, far, past);
    return {
      place: [
        across,
        altitude +
          ((pose.up + tilt) * pose.depth) / lens +
          Math.sin(seconds * 0.6) * 0.05 +
          ahead * 0.9 -
          entering * 1.1,
        -pose.depth - ahead * 2 + entering * pose.depth * 0.36,
      ],
      course: COURSE - entering * 0.12,
      roll: BANK + bank + Math.sin(seconds * 0.47) * 0.02 - entering * 0.28,
      pitch: 0.05 + Math.sin(seconds * 0.38 + 1) * 0.012 + ahead * 0.16 + nose,
    };
  };

  /** Sends the aeroplane forward, out of the window in `DASH` seconds. */
  const rush = (plane: Body, age: number, aspect: number) => {
    const part = clamp(age / DASH);
    const body = {
      ...plane,
      course: mix(plane.course, -0.3, clamp(part * 2.5)),
      roll: mix(plane.roll, 0.06, clamp(part * 2)),
      pitch: plane.pitch + 0.07 * clamp(part * 2),
    };
    const [x, y, z] = turned([1, 0, 0], body);
    const edge = (aspect / 2 + 0.05) / EYE.lens;
    const way =
      (edge * -plane.place[2] + PLANE_LENGTH * 0.7 - plane.place[0]) /
      Math.max(0.15, x + z * edge);
    // It gathers strength first, so the start is felt.
    const back = 0.35 * Math.sin(Math.PI * clamp(part / 0.36));
    const forward = way * part ** 3.2;
    const [left, up, near] = plane.place;
    const moved = forward - back;
    return {
      body: {
        ...body,
        place: [left + x * moved, up + y * moved, near + z * moved] as const,
      },
      forward,
    };
  };

  /** Height of the middle of a container that lies here. */
  const restAt = (x: number, z: number) =>
    resting.reduce(
      (top, { place, leaving: left }) =>
        left === 0 &&
        Math.abs(place[0] - x) < BOX.length * 0.8 &&
        Math.abs(place[2] - z) < BOX.width * 1.1
          ? Math.max(top, place[1] + BOX.height)
          : top,
      LEVEL,
    );

  /** What is below a container at this height, and how high it would lie. */
  const supportAt = ([x, y, z]: Point, self?: Resting) => {
    let top = LEVEL;
    let on: Resting[] = [];
    for (const item of resting) {
      const high = item.place[1] + BOX.height;
      if (
        item === self ||
        item.leaving > 0 ||
        high > y + 0.2 ||
        high < top - 0.05 ||
        Math.abs(item.place[0] - x) >= BOX.length ||
        Math.abs(item.place[2] - z) >= BOX.width * 1.05
      ) {
        continue;
      }
      on = high > top + 0.05 ? [item] : [...on, item];
      top = Math.max(top, high);
    }
    return { top, on };
  };

  /** Where a container slides that cannot stay here, or null when it can. */
  const slopeAt = ([x, y, z]: Point, on: readonly Resting[]) => {
    const offsets = (items: readonly Resting[]) =>
      items.map(({ place }) => ({
        x: (x - place[0]) / BOX.length,
        z: (z - place[2]) / BOX.width,
      }));
    const outwards = (from: { x: number; z: number }) =>
      Math.abs(from.x) > Math.abs(from.z)
        ? ([0, Math.sign(from.x)] as const)
        : ([2, Math.sign(from.z) || 1] as const);
    if (on.length > 0) {
      const below = offsets(on);
      const steady =
        below.some(
          (off) => Math.max(Math.abs(off.x), Math.abs(off.z)) <= STEADY,
        ) ||
        (below.some((off) => off.x > 0) && below.some((off) => off.x < 0));
      return steady ? null : outwards(below[0]);
    }
    // On the land there is no place inside of another container.
    const [beside] = offsets(
      resting.filter(
        ({ place, leaving: left }) =>
          left === 0 && Math.abs(place[1] - y) < BOX.height * 0.8,
      ),
    ).filter((off) => Math.abs(off.x) < 1 && Math.abs(off.z) < 1);
    return beside ? outwards(beside) : null;
  };

  const rest = (
    load: Load,
    x: number,
    z: number,
    course: number,
    by: boolean,
    height?: number,
    pitch = 0,
  ) => {
    resting.push({
      cargo: load.cargo,
      label: load.label,
      place: [x, height ?? restAt(x, z), z],
      course,
      pitch,
      sinking: 0,
      cut: by,
      age: 0,
      leaving: 0,
    });
    // The oldest ones make place.
    const same = resting.filter((item) => item.cut === by && !item.leaving);
    if (same.length > (by ? RESTING.cut : RESTING.dropped)) {
      same[0].leaving = 0.001;
    }
  };

  /** A container that fell out of sight lies at the end of the page. */
  const deliver = (load: Load, aspect: number) => {
    const places = aspect < 1 ? YARD.tall : YARD.wide;
    const [side, depth] = places[yard % places.length];
    const turn = Math.sin(yard * 2.4);
    yard += 1;
    const x = (Math.min(side, aspect / 2 - 0.08) * depth) / EYE.lens;
    rest(load, x, -depth, turn * 0.3, true);
  };

  /** One step of a fall. False once it lies on the land or on another one. */
  const plunge = (item: Plunge, elapsed: number, moment: Moment) => {
    const { place, speed, calm } = item;
    const before: Point = [...place];
    // Out of the hand it drops faster, so stacking does not mean waiting.
    const pull = GRAVITY * (calm ? 1.7 : 1);
    speed[1] = Math.max(-24, speed[1] - pull * elapsed);
    for (const axis of [0, 1, 2] as const) {
      place[axis] += speed[axis] * elapsed;
    }
    item.pitch += item.spin * elapsed;
    item.roll += item.spin * 0.4 * elapsed;
    if (calm) {
      const level = Math.exp(-elapsed / 0.12);
      item.pitch *= level;
      item.roll *= level;
      const { x, scale } = toWindow(place, moment.altitude, [0, 0]);
      const edge = moment.aspect / 2 - 0.04;
      if (Math.abs(x) > edge) {
        place[0] = (Math.sign(x) * edge) / scale;
        speed[0] *= -0.4;
      }
    }
    const { top, on } = supportAt([place[0], before[1], place[2]]);
    if (place[1] > top) {
      if (!gone(place, moment)) return true;
      deliver(item, moment.aspect);
      return false;
    }
    place[1] = top;
    if (speed[1] < -2.4) {
      // One bounce, then it lies flat.
      speed[1] *= -0.27;
      speed[0] *= 0.5;
      item.spin *= -0.35;
      return true;
    }
    const slope = slopeAt(place, on);
    if (slope && item.slid < 1.5) {
      const [axis, way] = slope;
      item.slid += elapsed;
      speed[1] = 0;
      speed[axis] = way * 1.8;
      return true;
    }
    rest(item, place[0], place[2], item.course, true, top);
    return false;
  };

  /** The shortest way out of the containers that lie here on the land. */
  const wayOut = (x: number, z: number) => {
    const taken = resting.filter(
      ({ place, leaving: left }) =>
        left === 0 && place[1] < LEVEL + BOX.height * 0.8,
    );
    const free = (left: number, near: number) =>
      taken.every(
        ({ place }) =>
          Math.abs(place[0] - left) >= BOX.length * 1.04 ||
          Math.abs(place[2] - near) >= BOX.width * 1.12,
      );
    if (free(x, z)) return null;
    for (let far = 0.1; far < 6; far += 0.1) {
      if (free(x, z - far)) return [2, -1] as const;
      if (free(x, z + far)) return [2, 1] as const;
      if (free(x + far, z)) return [0, 1] as const;
      if (free(x - far, z)) return [0, -1] as const;
    }
    return null;
  };

  /** How high the middle of a container is when it lies turned like this. */
  const liftOf = (pitch: number) =>
    (Math.abs(Math.sin(pitch)) * BOX.length +
      Math.abs(Math.cos(pitch)) * BOX.height -
      BOX.height) /
    2;

  /** One step of a container that was knocked away. False once it lies. */
  const tumble = (item: Plunge, elapsed: number, moment: Moment) => {
    const { place, speed } = item;
    const before = place[1] - liftOf(item.pitch);
    speed[1] -= GRAVITY * 1.25 * elapsed;
    for (const axis of [0, 1, 2] as const) {
      place[axis] += speed[axis] * elapsed;
    }
    item.pitch += item.spin * elapsed;
    item.course += (item.twist ?? 0) * elapsed;
    item.roll *= Math.exp(-elapsed * 2);
    // It stays where the reader can take it again.
    const [near, far] = FIELD[moment.aspect < 1 ? "tall" : "wide"];
    if (place[2] > near || place[2] < far) {
      place[2] = clamp(place[2], far, near);
      speed[2] *= -0.3;
    }
    const { x, scale } = toWindow(place, moment.altitude, [0, 0]);
    const edge = moment.aspect / 2 - 0.05;
    if (Math.abs(x) > edge) {
      place[0] = (Math.sign(x) * edge) / scale;
      speed[0] *= -0.35;
    }

    const lift = liftOf(item.pitch);
    const { top, on } = supportAt([place[0], before, place[2]]);
    if (place[1] > top + lift) return true;
    place[1] = top + lift;
    if (speed[1] < -1.6) {
      if (speed[1] < -4 && top === LEVEL) {
        const floor: Point = [place[0], HEIGHT.ground + 0.1, place[2]];
        smoke.puff("dust", floor, [speed[0] * 0.3, 0.3, 0.2], 2);
      }
      speed[1] *= -0.34;
      speed[0] *= 0.72;
      speed[2] *= 0.72;
      item.spin = item.spin * 0.6 - speed[0] * 0.5;
      item.twist = (item.twist ?? 0) * 0.5;
      return true;
    }
    // On an edge it tips over to the side where it lies flat.
    speed[1] = 0;
    const slower = Math.exp(-elapsed * 3.2);
    speed[0] *= slower;
    speed[2] *= slower;
    item.twist = (item.twist ?? 0) * slower;
    item.spin -= Math.sin(2 * item.pitch) * 26 * elapsed;
    item.spin *= Math.exp(-elapsed * 4.5);
    const turns = Math.round(item.pitch / Math.PI);
    const off = Math.abs(item.pitch - turns * Math.PI);
    if (off > 0.035 || Math.abs(item.spin) > 0.6) return true;
    const inside = on.length === 0 ? wayOut(place[0], place[2]) : null;
    if (inside) item.way ??= inside;
    else item.way = undefined;
    const slope = item.way ?? slopeAt([place[0], top, place[2]], on);
    if (slope && item.slid < 3) {
      const [axis, way] = slope;
      item.slid += elapsed;
      speed[axis] = way * 2.2;
      return true;
    }
    if (Math.hypot(speed[0], speed[2]) > 0.3) return true;
    const { course } = item;
    const lies = turns % 2 === 0 ? 0 : Math.PI;
    rest(item, place[0], place[2], course, true, top, lies);
    return false;
  };

  /** A number from -1 to 1 that is always different. */
  const chance = () => {
    knocks += 1;
    const wave = Math.sin(knocks * 78.233) * 43758.5453;
    return (wave - Math.floor(wave)) * 2 - 1;
  };

  /** Knocks a container off its place, with a force from 0 to 1 or more. */
  const knock = (item: Resting, push: Point, force: number) => {
    resting = resting.filter((other) => other !== item);
    plunging.push({
      cargo: item.cargo,
      label: item.label,
      place: item.place,
      speed: [
        push[0] * force + chance() * 1.3 * force,
        push[1] * force + chance() * 0.9 * force,
        push[2] * force + chance() * 2.6 * force,
      ],
      course: item.course,
      roll: 0.3 * chance() * force,
      pitch: item.pitch,
      spin: -(1.4 + 5.5 * force) * (0.65 + 0.35 * chance()),
      slid: 0,
      twist: 2.2 * chance() * force,
    });
  };

  /** The tower that is next on the way of the nose, or null. */
  const towerAhead = (nose: number) => {
    const least = LEVEL + (TOWER - 1) * BOX.height - 0.1;
    let next: Resting | null = null;
    for (const item of resting) {
      const [x, y] = item.place;
      if (item.leaving > 0 || y < least || x - BOX.length / 2 < nose) continue;
      const near = next ? x - next.place[0] : -Infinity;
      if (!next || near < -BOX.length || (y > next.place[1] && near < 1.2)) {
        next = item;
      }
    }
    return next;
  };

  /** The tower falls apart, and the aeroplane has to go down. */
  const collide = (plane: Body, tower: Point, speed: number, on: Moment) => {
    const [x, , z] = tower;
    const height = plane.place[1];
    const nose = pointOf(plane, [3, 0, 0]);
    for (const item of [...resting]) {
      const [left, up, near] = item.place;
      if (item.leaving > 0) continue;
      if (Math.abs(left - x) > 2 || Math.abs(near - z) > 1.4) continue;
      const above = up - height;
      const hit = Math.exp(-((above / 0.95) ** 2));
      // What stood on the ones that were hit comes down with less speed.
      const force =
        above > 0
          ? 0.42 + 0.75 * hit
          : 0.25 + 0.9 * hit * clamp((up - LEVEL) / 0.5, 0.3);
      knock(item, [4.4, 2.9 - 1.5 * clamp(above), -0.5], force);
    }
    smoke.puff("dust", nose, [1.4, 0.8, 0.4], 9);
    smoke.puff("spark", nose, [2.4, 1.4, 0.6], 16);
    smoke.puff("fire", pointOf(plane, BURNING), [1.6, 0.5, 0.2], 9);
    crash = startCrash(plane, speed * 0.85, on.strip, HEIGHT.ground);
    if (wreck) wreck.age = Math.max(wreck.age, CLEARED);
    const end = pointOf(plane, wingEnd(1));
    scrap = {
      body: { ...plane, place: end },
      speed: [2.6, 3.4, -2],
    };
    dash = null;
  };

  /** One step of everything that a crash leaves behind. */
  const burn = (elapsed: number) => {
    if (scrap) {
      const { body, speed } = scrap;
      speed[1] -= GRAVITY * elapsed;
      const [x, y, z] = body.place;
      const floor = HEIGHT.ground + 0.08;
      const next = y + speed[1] * elapsed;
      const lies = next <= floor;
      if (lies) {
        speed[1] = speed[1] < -2 ? speed[1] * -0.3 : 0;
        speed[0] *= 0.6;
        speed[2] *= 0.6;
      }
      scrap.body = {
        place: [
          x + speed[0] * elapsed,
          Math.max(floor, next),
          z + speed[2] * elapsed,
        ],
        course: body.course + (lies ? 0 : 2.4 * elapsed),
        roll: lies ? body.roll * 0.6 : body.roll + 6 * elapsed,
        pitch: lies ? body.pitch * 0.6 : body.pitch + 3.1 * elapsed,
      };
    }
    if (crash) {
      crash.age += elapsed;
      const { body, rush: fast, still } = crashAt(crash);
      const down = crash.age > crash.air;
      const fire = pointOf(body, BURNING);
      smoke.puff("smoke", fire, [0.3, 0.3, 0.3], elapsed * 24);
      smoke.puff("fire", fire, [0, 0.2, 0], elapsed * 7);
      if (down) {
        const first = crash.age - elapsed <= crash.air;
        const part = fast / 5;
        for (const [along, side] of [
          [-0.4, 0.4],
          [0.7, -0.4],
        ]) {
          const under = pointOf(body, [along, -0.6, side]);
          const back: Point = [0.2, 0.5, 0.9 * part];
          smoke.puff("dust", under, back, first ? 9 : elapsed * 19 * part);
          smoke.puff("spark", under, [0.4, 1.3, 1.5], elapsed * 26 * part);
        }
      }
      // It takes containers with it that lie on its way.
      if (body.place[1] < HEIGHT.ground + 1.4) {
        for (const item of [...resting]) {
          const [x, y, z] = item.place;
          const [left, , near] = body.place;
          if (
            item.leaving === 0 &&
            y < HEIGHT.ground + 2 &&
            Math.hypot(x - left, z - near) < 1.9 &&
            fast > 0.8
          ) {
            const away = x < left ? -2.6 : 2.6;
            knock(item, [away, 2.2, -1.5], 0.35 + 0.1 * fast);
          }
        }
      }
      if (still) {
        wreck = { body, age: 0 };
        crash = null;
        // The next aeroplane is already on its way.
        flown = PAST;
      }
      return body;
    }
    if (!wreck) return null;
    wreck.age += elapsed;
    const left = clamp((BURN - wreck.age) / BURN);
    const fire = pointOf(wreck.body, BURNING);
    smoke.puff("smoke", fire, [0.25, 1.3, 0.1], elapsed * 15 * left ** 0.6);
    smoke.puff("fire", fire, [0, 0.4, 0], elapsed * 8 * clamp(left * 2 - 1));
    if (wreck.age > CLEARED + 1.5) {
      wreck = null;
      scrap = null;
    }
    return null;
  };

  /** Containers without support come down. */
  const settle = (elapsed: number) => {
    for (const item of [...resting].sort((a, b) => a.place[1] - b.place[1])) {
      const { top } = supportAt(item.place, item);
      if (item.place[1] > top + 0.005) {
        item.sinking += GRAVITY * elapsed;
        item.place[1] = Math.max(top, item.place[1] - item.sinking * elapsed);
      } else {
        item.sinking = 0;
      }
    }
  };

  /** Moves the held container to the pointer. */
  const carry = (item: Held, moment: Moment, elapsed: number) => {
    const { altitude, aspect, look } = moment;
    const { lens, tilt } = EYE;
    const edge = aspect / 2 - 0.04;
    const side = clamp(item.hand[0] + item.offset[0], -edge, edge);
    const up = clamp(item.hand[1] + item.offset[1], item.floor, 0.44);
    let depth = item.base;
    // Lower than the land at its depth, it comes closer over the land.
    const low = toWindow([0, LEVEL, depth], altitude, look).y;
    if (up < low) depth = (-lens * (LEVEL - altitude)) / (up + tilt);
    // Over another container it moves above it, so it is easy to stack.
    let highest = -Infinity;
    for (const { place, leaving: left } of resting) {
      const below = toWindow(place, altitude, look);
      const over =
        left === 0 &&
        up > below.y &&
        Math.abs(side - below.x) < BOX.length * STEADY * below.scale;
      if (over && below.y > highest) {
        highest = below.y;
        depth = place[2];
      }
    }
    const scale = lens / -depth;
    const x = (side + look[0] * 0.05) / scale + look[0] * 0.6;
    const y = Math.max(
      (up + tilt) / scale + altitude,
      supportAt([x, Infinity, depth]).top,
    );
    const share = 1 - Math.exp(-elapsed / 0.05);
    const wanted = [x, y, depth] as const;
    for (const axis of [0, 1, 2] as const) {
      const step = (wanted[axis] - item.place[axis]) * share;
      item.place[axis] += step;
      if (elapsed > 0) {
        item.speed[axis] = mix(item.speed[axis], step / elapsed, share);
      }
    }
    // It hangs from the hand, so it swings behind it.
    item.pitch = mix(item.pitch, clamp(item.speed[0] * 0.05, -0.4, 0.4), share);
    item.roll = mix(item.roll, clamp(item.speed[2] * 0.05, -0.3, 0.3), share);
  };

  const shadowOf = (item: Load & Body, fade: number): Loose => {
    const { top } = supportAt([item.place[0], item.place[1], item.place[2]]);
    const surface = top - BOX.height / 2 + 0.02;
    const height = item.place[1] - top;
    return {
      ...item,
      ...{ roll: 0, pitch: 0, shadow: true },
      place: [item.place[0], surface, item.place[2]],
      fade: fade * (1 - 0.75 * clamp(height / 4)),
    };
  };

  /** Containers in the air near the land, with their shadows on it. */
  const airborne = (): Loose[] =>
    [...plunging, ...(held ? [held] : [])].flatMap((item) => {
      const body = { ...item, shadow: false, fade: 1 };
      return item.place[1] < HEIGHT.ground + 8
        ? [shadowOf(item, 0.45), body]
        : [body];
    });

  /** The container on the land, or on its way to it, under a point. */
  const looseAt = (
    x: number,
    y: number,
    { altitude, look }: Pick<Moment, "altitude" | "look">,
    least: number,
  ) => {
    const near = plunging.filter(({ place }) => place[1] < HEIGHT.ground + 8);
    let best: Resting | Plunge | null = null;
    let nearest = Infinity;
    for (const item of [...resting.filter(({ leaving: l }) => !l), ...near]) {
      const box = toWindow(item.place, altitude, look);
      const across = Math.abs(x - box.x) - BOX.length * 0.52 * box.scale;
      const along = Math.abs(y - box.y) - BOX.height * 0.55 * box.scale;
      const off = Math.max(across, along, 0);
      // Inside of more than one it is the nearest one to the reader.
      const rank = off > 0 ? 1 + off : -item.place[2] / 1000;
      if (off <= least && rank < nearest) {
        best = item;
        nearest = rank;
      }
    }
    return best;
  };

  const lying = (): Loose[] =>
    resting.flatMap(
      ({ cargo: load, label, place, leaving: left, ...turns }) => {
        const { course, pitch } = turns;
        const body = { cargo: load, label, course, roll: 0, pitch };
        const fade = 1 - clamp(left / 0.8);
        const surface = place[1] - BOX.height / 2 + 0.02;
        const floor: Point = [place[0], surface, place[2]];
        return [
          { ...body, pitch: 0, place: floor, shadow: true, fade: fade * 0.45 },
          { ...body, place, shadow: false, fade },
        ];
      },
    );

  return {
    /** A still picture, with containers on their way down. */
    still: (
      berth: Berth,
      load: readonly string[],
      moment: Moment,
    ): FlightView => {
      pose = berth;
      const past = berth.zone
        ? 0.5 + berth.zone[1] / (moment.aspect + 1)
        : null;
      const plane = planeAt({ ...moment, seconds: 0 }, 0, 0, past);
      const [x, y, z] = pointOf(plane, RAMP);
      // Past the window, older ones were dropped further to the left.
      const speed = berth.zone ? (2 * reach(moment.aspect)) / PAST : 0;
      const drops: Drop[] = [];
      for (let number = 0; berth.every > 0 && number < 12; number += 1) {
        const age = (number + 0.62) * berth.every;
        const drop = falling({
          id: number,
          cargo: load,
          label: number % Math.min(load.length, LABELS),
          number,
          berth,
          age,
          from: [x - speed * age, y, z],
        });
        if (gone(drop.place, moment)) break;
        if (drop.place[1] < HEIGHT.ground + 0.4) break;
        if (!cut.has(number)) drops.push(drop);
      }
      cargo = load;
      shown = drops;
      // In a still picture the aeroplane is no target.
      seen = null;
      if (held) carry(held, moment, Infinity);
      return {
        cargo: load,
        plane,
        drops,
        loose: [...lying(), ...airborne()],
        torn: [],
        trails: [],
        ...{ wreck: null, scrap: null, soft: new Float32Array(0) },
      };
    },

    /** One step of the flight. */
    fly: (
      berth: Berth,
      load: readonly string[],
      moment: Moment,
    ): FlightView => {
      const { aspect, altitude, elapsed, steer, fresh } = moment;
      const passing = berth.zone !== undefined;
      if (fresh || !cargo || passing !== (berthNow?.zone !== undefined)) {
        air = [];
        torn = [];
        trails = [];
        dash = null;
        crash = null;
        wreck = null;
        scrap = null;
        aim = [0, 0];
        smoke.clear();
        cargo = load;
        pose = berth;
        // The first pass over the land starts almost at once.
        flown = passing ? NEAR : 0;
        leaving = false;
        dropped = 0;
        sinceDrop = 0;
      }
      if (passing && berthNow?.every === 0) pose = berth;
      berthNow = berth;
      if (load !== cargo && !leaving && dash === null) {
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
      if (passing && flown > PAST + PAUSE) flown = 0;
      // It never starts to cross the text that is on its way up.
      const outside = flown <= NEAR + elapsed || flown > PAST;
      if (passing && berth.every === 0 && outside) flown = NEAR;
      if (dash !== null) {
        dash += elapsed;
        if (dash > DASH + AWAY) {
          // Back from the left, with the cargo that belongs here by now.
          dash = null;
          flown = passing ? NEAR : 0;
          sinceDrop = 0;
          if (load !== cargo) dropped = 0;
          cargo = load;
          pose = berth;
        }
      }
      const ease = 1 - Math.exp(-elapsed / 1.1);
      pose = {
        side: mix(pose.side, berth.side, ease),
        up: mix(pose.up, berth.up, ease),
        depth: mix(pose.depth, berth.depth, ease),
      };

      // The reader steers the whole aeroplane, which is stiff: to the sides it
      // leans on a wing, up and down it lifts the nose. Smoothed twice, so it
      // starts and stops as softly as something heavy.
      const step = 1 - Math.exp(-elapsed / 0.2);
      turning = mix(turning, 0.3 * steer[0], step);
      lifting = mix(lifting, 0.13 * steer[1], step);
      bank = mix(bank, turning, step);
      nose = mix(nose, lifting, step);

      const ahead = leaving ? clamp(flown / OUT) ** 2 : 0;
      const entering = leaving || passing ? 0 : (1 - clamp(flown / IN)) ** 3;
      const past = passing ? clamp(flown / PAST) : null;
      let plane = planeAt(moment, ahead, entering, past);
      /** Its speed on the way past, and how the air passes it. */
      const cruise = passing ? (2 * reach(aspect)) / PAST : 0;
      const [forward, , aside] = turned([1, 0, 0], plane);
      // Behind a wing the air also sinks a little.
      const wind: Point = [cruise - forward * AIR, -0.42, -aside * AIR];

      // It turns to a tower on its way, and does not see it in time.
      const tower = passing && !crash ? towerAhead(noseAt) : null;
      const turn = 1 - Math.exp(-elapsed / 0.8);
      const wanted = tower
        ? [
            Math.min(0, tower.place[1] - 0.2 - plane.place[1]),
            tower.place[2] - NOSE[1] - plane.place[2],
          ]
        : [0, 0];
      aim = aim.map((value, index) => mix(value, wanted[index], turn));
      const [x, y, z] = plane.place;
      plane = { ...plane, place: [x, y + aim[0], z + aim[1]] };
      trails = trails.filter((trail) => {
        trail.fade -= (elapsed / VANISH) * 0.8;
        return trail.fade > 0;
      });
      let hurry: Trail | null = null;
      if (dash !== null) {
        const { body, forward } = rush(plane, dash, aspect);
        plane = body;
        hurry = {
          ...body,
          stretch: Math.max(0.01, forward),
          fade: 0.8 * clamp(dash / DASH / 0.4),
        };
        // Once it is out of sight only the trails stay, and melt away.
        if (dash >= DASH && dash - elapsed < DASH) trails.push(hurry);
        if (dash >= DASH) hurry = null;
      }
      const before = noseAt;
      noseAt = plane.place[0] + NOSE[0];
      if (tower && noseAt > before && !outside) {
        const [left, top, near] = tower.place;
        const met =
          left - BOX.length / 2 <= noseAt &&
          Math.abs(plane.place[2] + NOSE[1] - near) < 1.2 &&
          top > plane.place[1] - 0.8;
        if (met) collide(plane, tower.place, cruise, moment);
      }
      const damaged = burn(elapsed);
      if (damaged) {
        plane = damaged;
        noseAt = -Infinity;
      }
      seen = leaving || dash !== null || damaged ? null : plane;

      sinceDrop += elapsed;
      const from = pointOf(plane, RAMP);
      const at = toWindow(from, moment.altitude, [0, 0]);
      const ready = berth.zone
        ? at.x > Math.max(berth.zone[0], -aspect / 2 + 0.08) &&
          at.x < Math.min(berth.zone[1], aspect / 2 - 0.08)
        : !leaving;
      // The first ones leave while the aeroplane still flies in.
      const wait =
        passing || dropped > 2
          ? berth.every
          : dropped === 0
            ? IN * 0.6
            : berth.every * 0.6;
      const calm = dash === null && !damaged;
      if (ready && calm && berth.every > 0 && sinceDrop > wait) {
        ids += 1;
        air.push({
          id: ids,
          cargo,
          label: dropped % Math.min(cargo.length, LABELS),
          number: dropped,
          berth,
          age: 0,
          from,
        });
        dropped += 1;
        sinceDrop = 0;
      }

      shown = [];
      air = air.filter((item) => {
        item.age += elapsed * (item.cargo === load ? 1 : HURRY);
        const drop = falling(item);
        if (gone(drop.place, moment)) return false;
        const [x, y, z] = drop.place;
        if (y <= restAt(x, z)) {
          rest(drop, x, z, drop.course, false);
          torn.push({ ...drop, part: 0.25 });
          return false;
        }
        // While the page goes down they rise. They never cover the text there.
        if (!passing && altitude < CLOUDS) {
          const rise = toWindow(drop.place, altitude, [0, 0]).y - berth.up;
          drop.fade = 1 - clamp((rise - 0.05) / 0.09);
          if (drop.fade === 0) return false;
        }
        shown.push(drop);
        return true;
      });

      plunging = plunging.filter((item) =>
        item.twist === undefined
          ? plunge(item, elapsed, moment)
          : tumble(item, elapsed, moment),
      );
      settle(elapsed);
      if (held) carry(held, moment, elapsed);

      torn = torn.filter((item) => {
        item.part += elapsed / TEAR;
        return item.part < 1;
      });
      resting = resting.filter((item) => {
        item.age += elapsed;
        if (item.leaving > 0) item.leaving += elapsed;
        return item.leaving < 0.8;
      });

      // The ends of the wings draw lines in the air. Their height is from the
      // eye, so they stay with the aeroplane while the page moves.
      const ends = [1, -1].map((side): Point => {
        const [left, up, near] = pointOf(plane, wingEnd(side));
        return [left, up - altitude, near];
      });
      smoke.step(elapsed, damaged ? null : ends, wind);

      const melted = wreck ? clamp((wreck.age - CLEARED) / 1.5) : 0;
      const ruin = damaged ?? wreck?.body;
      return {
        cargo,
        plane: damaged ? null : plane,
        wreck: ruin ? { ...ruin, fade: 1 - melted } : null,
        scrap: scrap?.body ?? null,
        soft: smoke.corners(altitude),
        drops: shown,
        loose: [...lying(), ...airborne()],
        torn,
        trails: hurry ? [...trails, hurry] : trails,
      };
    },

    /** The container or the aeroplane under a point of the window, or null. */
    find: (
      x: number,
      y: number,
      moment: Pick<Moment, "altitude">,
      look: readonly [number, number],
      /** Least size of a target, so a finger can hit it. */
      least: number,
    ): number | "plane" | null => {
      let best: number | null = null;
      let nearest = -Infinity;
      for (const { id, place } of shown) {
        const box = toWindow(place, moment.altitude, look);
        const wide = Math.max(least, BOX.length * 0.55 * box.scale);
        const inside =
          Math.abs(x - box.x) < wide &&
          y > box.y - Math.max(least * 0.8, BOX.height * 0.6 * box.scale) &&
          y < box.y + DROP_HEIGHT * box.scale;
        if (inside && place[2] > nearest) {
          best = id;
          nearest = place[2];
        }
      }
      if (best !== null || !seen) return best;
      const plane = seen;
      const near = OUTLINE.some(([from, to, half]) => {
        const start = toWindow(pointOf(plane, from), moment.altitude, look);
        const end = toWindow(pointOf(plane, to), moment.altitude, look);
        const reach = Math.max(least * 0.7, half * start.scale);
        return distance([x, y], start, end) < reach;
      });
      return near ? "plane" : null;
    },

    /** The aeroplane speeds up, leaves the window and comes back. */
    dash: () => {
      if (!seen) return;
      dash = 0;
      seen = null;
    },

    /** Whether a container that can be taken is under a point of the window. */
    touches: (
      x: number,
      y: number,
      moment: Pick<Moment, "altitude" | "look">,
      least: number,
    ) => looseAt(x, y, moment, least) !== null,

    /** Takes the container under a point. False when there is none. */
    take: (
      x: number,
      y: number,
      moment: Pick<Moment, "altitude" | "look">,
      least: number,
      /** How far it rises from the pointer, and how low it can go. */
      { rise, floor }: { rise: number; floor: number },
    ) => {
      const item = looseAt(x, y, moment, least);
      if (!item) return false;
      const middle = toWindow(item.place, moment.altitude, moment.look);
      resting = resting.filter((other) => other !== item);
      plunging = plunging.filter((other) => other !== item);
      held = {
        cargo: item.cargo,
        label: item.label,
        place: item.place,
        speed: [0, 0, 0],
        course: item.course,
        roll: "roll" in item ? item.roll : 0,
        pitch: "pitch" in item ? item.pitch : 0,
        hand: [x, y],
        offset: [middle.x - x, middle.y - y + rise],
        base: item.place[2],
        floor,
      };
      return true;
    },

    /** Moves the hand with the container. */
    move: (x: number, y: number) => {
      if (held) held.hand = [x, y];
    },

    /** Opens the hand. The container falls, and keeps some of its speed. */
    release: (moment: Moment, still: boolean) => {
      if (!held) return;
      const { speed, ...load } = held;
      // Put down it falls straight, only a real throw keeps its speed.
      const thrown = !still && Math.hypot(speed[0], speed[1]) > 2;
      const [x, y] = thrown ? speed : [0, 0];
      held = null;
      const item: Plunge = {
        ...load,
        slid: 0,
        speed: [clamp(x * 0.6, -4, 4), clamp(y * 0.5, -3, 3), 0],
        spin: 0,
        calm: true,
      };
      if (!still) {
        plunging.push(item);
        return;
      }
      for (let step = 0; step < 400; step += 1) {
        if (!plunge(item, 0.02, moment)) break;
      }
      for (let step = 0; step < 100; step += 1) settle(0.02);
    },

    /** Tears the parachute of one container, which then falls to the land. */
    cut: (id: number, aspect: number, still: boolean) => {
      const drop = shown.find((item) => item.id === id);
      if (!drop) return;
      if (still) {
        cut = new Set(cut).add(id);
        deliver(drop, aspect);
        return;
      }
      air = air.filter((item) => item.id !== id);
      shown = shown.filter((item) => item !== drop);
      torn.push({ ...drop, part: 0 });
      plunging.push({
        cargo: drop.cargo,
        label: drop.label,
        place: [...drop.place],
        speed: [-0.3, 0.9, 0.2],
        course: drop.course,
        roll: drop.roll,
        pitch: drop.pitch,
        spin: id % 2 ? 1.5 : -1.7,
        slid: 0,
      });
    },
  };
};

export type Flight = ReturnType<typeof createFlight>;
