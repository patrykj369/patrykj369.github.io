import { BOX, DROP_HEIGHT, LABELS, PLANE_LENGTH, RAMP } from "./plane";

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
  /** Seconds between two containers. None are dropped at 0. */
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
  plane: Body;
  /** How much the wings bend. */
  bend: number;
  drops: Drop[];
  loose: Loose[];
  torn: Torn[];
}

/** The window and the reader at one moment. */
export interface Moment {
  aspect: number;
  /** Height of the eye. */
  altitude: number;
  seconds: number;
  elapsed: number;
  /** Where the reader steers, each from -1 to 1. */
  steer: readonly [number, number];
  /** Starts the flight again from the left. */
  fresh: boolean;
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
}

interface Resting extends Load {
  place: Point;
  course: number;
  /** Cut loose by the reader, so it stays longer. */
  cut: boolean;
  age: number;
  leaving: number;
}

/** It flies away from the reader, so the open ramp is on the near side. */
const COURSE = -0.46;
const BANK = -0.2;
/** Seconds to fly out of the window, to fly in, to fly past, and between. */
const OUT = 0.9;
const IN = 2.6;
const PAST = 16;
const PAUSE = 2.5;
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

const rampOf = (plane: Body): Point => {
  const [x, y, z] = turned(RAMP, plane);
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
  let bank = 0;
  let nose = 0;
  let bend = 0;
  let shown: Drop[] = [];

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
      course: COURSE - entering * 0.12 + nose * 0.14,
      roll: BANK + bank + Math.sin(seconds * 0.47) * 0.035 - entering * 0.28,
      pitch:
        0.05 +
        Math.sin(seconds * 0.38 + 1) * 0.012 +
        ahead * 0.16 +
        nose * 0.05,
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
      HEIGHT.ground + BOX.height / 2,
    );

  const rest = (
    load: Load,
    x: number,
    z: number,
    course: number,
    by: boolean,
  ) => {
    resting.push({
      cargo: load.cargo,
      label: load.label,
      place: [x, restAt(x, z), z],
      course,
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

  const lying = (): Loose[] =>
    resting.flatMap(({ cargo: load, label, place, course, leaving: left }) => {
      const body = { cargo: load, label, course, roll: 0, pitch: 0 };
      const fade = 1 - clamp(left / 0.8);
      const floor: Point = [place[0], HEIGHT.ground + 0.02, place[2]];
      return [
        { ...body, place: floor, shadow: true, fade: fade * 0.45 },
        { ...body, place, shadow: false, fade },
      ];
    });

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
      const [x, y, z] = rampOf(plane);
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
      return { cargo: load, plane, bend: 0, drops, loose: lying(), torn: [] };
    },

    /** One step of the flight. */
    fly: (
      berth: Berth,
      load: readonly string[],
      moment: Moment,
    ): FlightView => {
      const { aspect, elapsed, steer, fresh } = moment;
      const passing = berth.zone !== undefined;
      if (fresh || !cargo || passing !== (berthNow?.zone !== undefined)) {
        air = [];
        torn = [];
        cargo = load;
        pose = berth;
        // The first pass over the land starts almost at once.
        flown = passing ? PAST * 0.12 : 0;
        leaving = false;
        dropped = 0;
        sinceDrop = 0;
      }
      berthNow = berth;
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
      if (passing && flown > PAST + PAUSE) flown = 0;
      const ease = 1 - Math.exp(-elapsed / 1.1);
      pose = {
        side: mix(pose.side, berth.side, ease),
        up: mix(pose.up, berth.up, ease),
        depth: mix(pose.depth, berth.depth, ease),
      };

      // The wings follow the reader. Their ends give way while they move.
      const wanted = -0.36 * steer[1] - 0.14 * steer[0];
      const step = 1 - Math.exp(-elapsed / 0.32);
      const before = bank;
      bank = mix(bank, wanted, step);
      nose = mix(nose, steer[0], step);
      const force = elapsed > 0 ? (bank - before) / elapsed : 0;
      bend = mix(
        bend,
        clamp(force * 0.55, -0.6, 0.6),
        1 - Math.exp(-elapsed / 0.12),
      );

      const ahead = leaving ? clamp(flown / OUT) ** 2 : 0;
      const entering = leaving || passing ? 0 : (1 - clamp(flown / IN)) ** 3;
      const past = passing ? clamp(flown / PAST) : null;
      const plane = planeAt(moment, ahead, entering, past);

      sinceDrop += elapsed;
      const from = rampOf(plane);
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
      if (ready && berth.every > 0 && sinceDrop > wait) {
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
        shown.push(drop);
        return true;
      });

      plunging = plunging.filter((item) => {
        const { place, speed } = item;
        speed[1] = Math.max(-24, speed[1] - GRAVITY * elapsed);
        for (const axis of [0, 1, 2] as const) {
          place[axis] += speed[axis] * elapsed;
        }
        item.pitch += item.spin * elapsed;
        item.roll += item.spin * 0.4 * elapsed;
        const floor = restAt(place[0], place[2]);
        if (place[1] <= floor) {
          if (speed[1] < -2.4) {
            // One bounce, then it lies flat.
            place[1] = floor;
            speed[1] *= -0.27;
            speed[0] *= 0.5;
            item.spin *= -0.35;
            return true;
          }
          rest(item, place[0], place[2], item.course, true);
          return false;
        }
        if (gone(place, moment)) {
          deliver(item, aspect);
          return false;
        }
        return true;
      });

      torn = torn.filter((item) => {
        item.part += elapsed / TEAR;
        return item.part < 1;
      });
      resting = resting.filter((item) => {
        item.age += elapsed;
        if (item.leaving > 0) item.leaving += elapsed;
        return item.leaving < 0.8;
      });

      return {
        cargo,
        plane,
        bend,
        drops: shown,
        loose: [
          ...lying(),
          ...plunging.map((item) => ({ ...item, shadow: false, fade: 1 })),
        ],
        torn,
      };
    },

    /** The container under a point of the window, or null. */
    find: (
      x: number,
      y: number,
      moment: Pick<Moment, "altitude">,
      look: readonly [number, number],
      /** Least size of a target, so a finger can hit it. */
      least: number,
    ): number | null => {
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
      return best;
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
      });
    },
  };
};

export type Flight = ReturnType<typeof createFlight>;
