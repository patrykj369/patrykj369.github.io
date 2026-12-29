import { useEffect, useRef, useState } from "react";
import { cargoOf } from "../../data/cargo";
import { projects } from "../../data/projects";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import type { Theme } from "../../hooks/useTheme";
import {
  createFlight,
  HEIGHT,
  type Berth,
  type Flight,
  type Moment,
} from "../../sky/flight";
import { blendPalettes, palettes, type Hour } from "../../sky/palettes";
import { createSky } from "../../sky/sky";

/** Pixels per frame, and the least that still looks like clouds. */
const BUDGET = { wide: 620_000, narrow: 260_000, least: 100_000 };
/** The same over the land. Without clouds a pixel is cheap, so it is sharp. */
const LAND = { wide: 3_700_000, narrow: 1_500_000 };
/** Pixels of the canvas with the aeroplane, sharp over the soft clouds. */
const CANVAS = 1_500_000;
/** Share of the pixels drawn while the page scrolls, so scrolling stays smooth. */
const MOVING = 0.3;
/** Milliseconds after the last scroll before the full detail returns. */
const SETTLE = 250;
/** Share of the mist that covers the sky behind plain text. */
const VEIL = 0.86;

const ends: Record<Theme, { home: Hour; contact: Hour }> = {
  light: { home: "day", contact: "night" },
  dark: { home: "moonrise", contact: "sunrise" },
};

type Berths = Record<"home" | "project" | "contact" | "end", Berth>;

/**
 * Over the land it flies past, high enough for a slow descent. It waits until
 * the text of the contact is in its place.
 */
const past = { side: 0, every: 0.9, wind: [0, 0.62, 0.02], spread: 0 } as const;

/** Where the aeroplane flies in a window of each form. */
const berths: Record<"wide" | "low" | "tall", Berths> = {
  wide: {
    home: {
      side: 0.66,
      up: -0.035,
      depth: 12.6,
      every: 1.9,
      wind: [0.8, 0.13, 0.08],
      spread: 0,
    },
    project: {
      side: -0.28,
      up: -0.09,
      depth: 16,
      every: 2.8,
      wind: [0.55, 0.16, 0.12],
      spread: 0,
    },
    contact: { ...past, up: -0.04, depth: 17, every: 0, zone: [0.2, 0.62] },
    end: { ...past, up: -0.04, depth: 17, zone: [0.2, 0.62] },
  },
  // A phone held sideways has little sky between the texts.
  low: {
    home: {
      side: 0.5,
      up: -0.04,
      depth: 20,
      every: 2,
      wind: [0.8, 0.2, 0.1],
      spread: 0,
    },
    project: {
      side: -0.5,
      up: -0.06,
      depth: 20,
      every: 2.8,
      wind: [0.55, 0.2, 0.12],
      spread: 0,
    },
    contact: { ...past, up: 0.06, depth: 20, every: 0, zone: [0.2, 0.9] },
    end: { ...past, up: 0.06, depth: 20, zone: [0.2, 0.9] },
  },
  tall: {
    home: {
      side: 0.12,
      up: -0.03,
      depth: 18,
      every: 2.8,
      wind: [0.1, 0.17, 0.4],
      spread: 1,
    },
    project: {
      side: 0.1,
      up: -0.1,
      depth: 17,
      every: 2.8,
      wind: [0.1, 0.18, 0.36],
      spread: 1,
    },
    contact: { ...past, up: 0.02, depth: 20, every: 0, zone: [0, 0] },
    end: { ...past, up: 0.02, depth: 20, every: 1.9, zone: [-0.2, 0.12] },
  },
};
/** Where the runway starts, for the same windows. */
const strips = { wide: [13.5, -9], low: [14, -9], tall: [4.4, -9] } as const;
/** Speed over the land, to the left and towards the reader. */
const GLIDE = [2.6, 0.7];
/** Speed of the clouds, to the left and towards the reader. */
const WIND = [0.24, 0.04];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Keeps the aeroplane inside of the window and, at the start, off the text. */
const fitted = (
  berth: Berth,
  form: keyof typeof berths,
  aspect: number,
  textEnd: number,
) => {
  const { depth } = berth;
  const side =
    form === "tall" ? berth.side : Math.min(berth.side, aspect / 2 - 0.3);
  if (form === "wide" && berth === berths.wide.project) {
    const under = 0.5 - textEnd - 1.75 / depth - 0.01;
    return { ...berth, side, up: Math.max(-0.21, Math.min(berth.up, under)) };
  }
  const text = document.querySelector(".home__title p");
  if (berth !== berths[form].home || !text) return { ...berth, side };
  const { right, bottom } = text.getBoundingClientRect();
  const height = window.innerHeight;
  const tail = side - 3.8 / depth;
  if ((right - window.innerWidth / 2) / height < tail)
    return { ...berth, side };
  const free = 0.5 - (bottom + window.scrollY) / height - 1.75 / depth - 0.02;
  return { ...berth, side, up: Math.max(-0.14, Math.min(berth.up, free)) };
};

/** What the reader looks at: which light, and how much mist is in front. */
const readScroll = (theme: Theme, still: boolean) => {
  const height = window.innerHeight || 1;
  const edges = (id: string) => {
    const box = document.getElementById(id)?.getBoundingClientRect();
    return { top: box?.top ?? Infinity, bottom: box?.bottom ?? Infinity };
  };
  // The descent ends when the first text comes in, however tall the start is.
  const start = document.getElementById("home")?.offsetHeight ?? 0;
  const dive = clamp(
    window.scrollY / Math.max(height * 0.4, start - height * 0.68),
  );
  const places = projects.map(({ slug, hours }) => ({
    slug,
    hour: hours[theme] as Hour,
    ...edges(slug),
  }));
  const last = places[places.length - 1];
  const arrival = clamp((height * 0.5 - edges("contact").top) / (height * 0.8));
  // On a narrow window the next heading follows the last project right away.
  const closing = window.innerWidth < 1024 ? 0.68 : 0.58;
  const inProjects =
    // The mist opens once the heading above is in the deep part of the sky.
    clamp((height * 0.58 - places[0].top) / (height * 0.16)) *
    clamp((last.bottom - height * closing) / (height * 0.32));
  // The start sinks into a layer of mist, which passes upwards. The land comes
  // out from below it. Between the texts of the projects it only thins out.
  const sunk = clamp((dive - 0.12) / 0.8);
  const lift = dive < 1 ? 1 - sunk : -arrival;
  const haze = VEIL * (1 - inProjects);
  const veil = VEIL * (1 - Math.max(1 - sunk, inProjects, arrival));
  /** Mist behind the header, for the same layer as in the stylesheet. */
  const above =
    still || inProjects > 0
      ? veil / VEIL
      : clamp((lift > 0 ? 0.64 - 1.6 * lift : 1.56 + 1.6 * lift) / 0.5);
  const tone = above > 0.55 ? "mist" : dive < 1 ? "sky" : "glass";

  // Down through the clouds, over the projects, and onto the land.
  const way = clamp(
    (height * 0.4 - places[0].top) / (last.bottom - places[0].top),
  );
  let altitude = HEIGHT.start - dive * 1.7 * (veil / VEIL);
  if (places[0].top < height * 0.64) {
    altitude = HEIGHT.first + (HEIGHT.last - HEIGHT.first) * way;
  }
  if (arrival > 0) {
    altitude = HEIGHT.end + (HEIGHT.last - HEIGHT.end) * (1 - arrival) ** 2;
  }

  const place = places.findLast(({ top }) => top < height * 0.6);
  let hour = place?.hour;
  // The aeroplane takes the cargo of a project before the reader gets there.
  let berth: keyof Berths = dive < 1 ? "home" : "project";
  let cargo = place?.slug ?? (dive < 1 ? null : places[0].slug);
  hour ??= dive < 1 ? ends[theme].home : places[0].hour;
  if (last.bottom < height * 0.4) {
    const rest = document.documentElement.scrollHeight - height;
    hour = ends[theme].contact;
    berth =
      rest - window.scrollY < height * (window.innerWidth < height ? 0.3 : 0.15)
        ? "end"
        : "contact";
    cargo = null;
  }

  // The name of a project stays under the header, the aeroplane under the name.
  const nameOf = (cargo && document.getElementById(cargo)) || null;
  const name = nameOf?.querySelector<HTMLElement>(".project__head");
  const header = document.querySelector<HTMLElement>(".site-header");
  const textEnd =
    ((header?.offsetHeight ?? 0) + (name?.offsetHeight ?? 0)) / height + 0.05;

  // On a narrow window the text of a project covers the whole aeroplane, and
  // only pieces of it would stick out at the sides.
  const sheet =
    window.innerWidth < 1024 && height > 480
      ? document.querySelector(`#${place?.slug ?? "none"} .sheet`)
      : null;
  const cover = sheet?.getBoundingClientRect();
  const covered =
    cover !== undefined &&
    cover.top < height * 0.5 &&
    cover.bottom > height * 0.72;

  return {
    ...{ hour, berth, cargo, dive, arrival, altitude },
    ...{ veil, haze, lift, tone, covered, textEnd },
  };
};

/**
 * The sky behind the whole page. Its light follows the scroll and the theme,
 * and scrolling pushes the flight forward.
 */
export const SkyStage = ({ theme }: { theme: Theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // Survives a change of theme, with the containers that already fell.
  const flightRef = useRef<Flight | null>(null);
  const [hour, setHour] = useState<Hour>(ends[theme].home);
  const [live, setLive] = useState(false);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  // The picture stays under the canvas, which fades in over it.
  const [picture] = useState(hour);
  // Survives a change of theme, so the sun sets instead of switching off.
  const lightRef = useRef(palettes[hour]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const root = document.documentElement;
    const sky = createSky(canvas);
    const size = window.innerWidth < 760 ? "narrow" : "wide";
    const start = BUDGET[size];
    let budget = start;
    let working = sky !== null;
    let state = readScroll(theme, still);
    let frame = 0;
    let drawnAt = 0;
    let slow = 0;
    let scrolledAt = -Infinity;
    let altitude = state.altitude;
    const glide: [number, number] = [0, 0];
    let travel = window.scrollY;
    let fontReady = false;
    let seenAt = -Infinity;
    let presence = 1;
    const flight = (flightRef.current ??= createFlight());
    let look: [number, number] = [0, 0];
    let target: [number, number] = [0, 0];

    /** The pointer that holds a container, and whether it was used for that. */
    let hand: number | null = null;
    let handled = false;

    const veiled = () => state.veil > VEIL * 0.9;

    // Behind the mist and in motion nobody sees detail, so it is not drawn.
    const pixels = (now: number) => {
      if (veiled()) return Math.min(budget, BUDGET.least);
      // From here down the window is below all the clouds.
      const low = altitude < HEIGHT.end + 1;
      const most = low ? (LAND[size] * budget) / start : budget;
      if (still || now - scrolledAt > SETTLE) return most;
      return Math.max(Math.min(budget, BUDGET.least), most * MOVING);
    };

    const formOf = (width: number, height: number) =>
      height < 480 ? "low" : width < height ? "tall" : "wide";

    const flightAt = (now: number, width: number, height: number) => {
      const form = formOf(width, height);
      const aspect = width / height;
      const berth = fitted(
        berths[form][state.berth],
        form,
        aspect,
        state.textEnd,
      );
      const cargo = cargoOf(state.cargo);
      const elapsed = now - seenAt;
      seenAt = now;
      // It follows the mouse, and noses down or up when the page moves.
      const gust = Math.min(1, Math.max(-1, (window.scrollY - travel) / 260));
      const moment: Moment = {
        aspect,
        altitude,
        look,
        seconds: now / 1000,
        elapsed: Math.min(elapsed, 100) / 1000,
        steer: [target[0] + gust * 0.25, target[1] - gust * 0.8],
        // After a while behind the mist it flies in again.
        fresh: elapsed > 1500,
        strip: strips[form],
      };
      return still
        ? flight.still(berth, cargo, moment)
        : flight.fly(berth, cargo, moment);
    };

    const draw = (now: number, elapsed: number) => {
      if (!sky) return;
      const { innerWidth: width, innerHeight: height } = window;
      const scale = Math.min(
        window.devicePixelRatio || 1,
        Math.sqrt(pixels(now) / Math.max(1, width * height)),
      );
      const ease = (seconds: number) =>
        still ? 1 : 1 - Math.exp(-Math.min(elapsed, 100) / 1000 / seconds);
      altitude += (state.altitude - altitude) * ease(0.18);
      travel += (window.scrollY - travel) * ease(0.25);
      if (!still && state.arrival === 0) {
        const passed = Math.min(elapsed, 100) / 1000;
        glide[0] += GLIDE[0] * passed;
        glide[1] -= GLIDE[1] * passed;
      }
      look = [
        look[0] + (target[0] - look[0]) * ease(0.6),
        look[1] + (target[1] - look[1]) * ease(0.6),
      ];
      lightRef.current = blendPalettes(
        lightRef.current,
        palettes[state.hour],
        ease(0.7),
      );
      presence = clamp(
        presence +
          (state.covered || veiled() ? -1 : 1) * (still ? 1 : elapsed / 300),
      );
      const seconds = still ? 0 : now / 1000;
      const view = {
        palette: lightRef.current,
        time: 20 + seconds + travel * 0.012,
        // The aeroplane flies to the right, so the clouds pass to the left.
        drift: [
          0.6 + seconds * WIND[0],
          -1 - seconds * WIND[1] - travel * 0.0006,
        ] as const,
        altitude,
        glide,
        strip: strips[formOf(width, height)],
        look,
        flight:
          !fontReady || presence === 0 ? null : flightAt(now, width, height),
        presence,
      };
      const toSize = (share: number) =>
        [
          Math.max(1, Math.round(width * share)),
          Math.max(1, Math.round(height * share)),
        ] as const;
      sky.draw(
        view,
        toSize(scale),
        toSize(
          Math.max(
            scale,
            Math.min(
              window.devicePixelRatio || 1,
              Math.sqrt(
                (CANVAS * budget) / start / Math.max(1, width * height),
              ),
            ),
          ),
        ),
      );
    };

    const tick = (now: number) => {
      frame = 0;
      if (!working || document.hidden) return;
      const elapsed = now - drawnAt;
      // A held container follows the hand closely.
      const interval = 1000 / (hand !== null ? 60 : veiled() ? 20 : 30);
      if (still || elapsed >= interval - 4) {
        // Give up detail first, then movement, when the computer is slow.
        slow =
          !still && hand === null && elapsed > interval + 25 && elapsed < 1000
            ? slow + 1
            : 0;
        if (slow > 8) {
          slow = 0;
          budget *= 0.6;
          if (budget < BUDGET.least) {
            working = false;
            setLive(false);
            return;
          }
        }
        drawnAt = now;
        draw(now, elapsed);
      }
      if (!still) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!frame && working && !document.hidden) {
        frame = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      state = readScroll(theme, still);
      root.style.setProperty("--dive", state.dive.toFixed(4));
      root.style.setProperty("--arrival", state.arrival.toFixed(4));
      root.style.setProperty("--veil", state.veil.toFixed(4));
      root.style.setProperty("--haze", state.haze.toFixed(4));
      root.style.setProperty("--lift", state.lift.toFixed(4));
      root.dataset.tone = state.tone;
      setHour(state.hour);
      wake();
    };
    const onMove = () => {
      scrolledAt = performance.now();
      onScroll();
      // The land goes out of sight, so the container stays there.
      if (state.arrival < 0.6) letGo();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still) return;
      target = [
        (event.clientX / window.innerWidth) * 2 - 1,
        1 - (event.clientY / window.innerHeight) * 2,
      ];
    };
    /** A place in the window: from its middle, in its heights. */
    const placeOf = ({ clientX, clientY }: MouseEvent) =>
      [
        (clientX - window.innerWidth / 2) / window.innerHeight,
        0.5 - clientY / window.innerHeight,
      ] as const;
    /** Whether the page has something of its own under the pointer. */
    const isCovered = ({ target: over }: Event) =>
      veiled() ||
      state.covered ||
      !working ||
      !(over instanceof Element) ||
      over.closest(
        "a, button, summary, .sheet, .site-header, [role='dialog'], dialog",
      ) !== null;
    /** What flies under the pointer. */
    const findAt = (event: MouseEvent, least: number) =>
      isCovered(event)
        ? null
        : flight.find(
            ...placeOf(event),
            { altitude },
            look,
            least / window.innerHeight,
          );
    const onAim = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || hand !== null) return;
      const lies =
        !isCovered(event) &&
        flight.touches(
          ...placeOf(event),
          { altitude, look },
          4 / window.innerHeight,
        );
      const found = lies ? null : findAt(event, 14);
      document.body.style.cursor = lies
        ? "grab"
        : found === null
          ? ""
          : "pointer";
    };

    // Containers on the land can be taken, carried and put on each other.
    const onTake = (event: PointerEvent) => {
      if (hand !== null) return;
      handled = false;
      if (event.button !== 0 || isCovered(event)) return;
      const height = window.innerHeight;
      const mouse = event.pointerType === "mouse";
      const footer = document.querySelector(".site-footer");
      const lowest = footer?.getBoundingClientRect().top ?? height;
      const taken = flight.take(
        ...placeOf(event),
        { altitude, look },
        (mouse ? 4 : 18) / height,
        {
          // A finger covers what is under it.
          rise: mouse ? 0.012 : 0.05,
          floor: 0.5 - Math.min(lowest, height) / height + 0.05,
        },
      );
      if (!taken) return;
      hand = event.pointerId;
      handled = true;
      root.dataset.holding = "";
      wake();
    };
    const onCarry = (event: PointerEvent) => {
      if (event.pointerId !== hand) return;
      flight.move(...placeOf(event));
      wake();
    };
    const letGo = () => {
      if (hand === null) return;
      hand = null;
      delete root.dataset.holding;
      document.body.style.cursor = "";
      flight.release(
        {
          ...{ altitude, look, seconds: 0, elapsed: 0, steer: [0, 0] },
          aspect: window.innerWidth / window.innerHeight,
          fresh: false,
          strip: strips.wide,
        },
        still,
      );
      wake();
    };
    const onRelease = (event: PointerEvent) => {
      if (event.pointerId === hand) letGo();
    };
    /** While a container is held the page does not scroll or select text. */
    const onGrip = (event: Event) => {
      if (hand !== null && event.cancelable) event.preventDefault();
    };

    const onClick = (event: MouseEvent) => {
      if (handled) return;
      const found = findAt(event, 24);
      if (found === null) return;
      if (found === "plane") flight.dash();
      else flight.cut(found, window.innerWidth / window.innerHeight, still);
      document.body.style.cursor = "";
      wake();
    };
    const onLost = () => {
      working = false;
      setLive(false);
    };

    // Paints the names for every project ahead, one at a time between frames.
    const cargoes = [null, ...projects.map(({ slug }) => slug)];
    let prepared = 0;
    let timer = 0;
    const prepareNext = () => {
      if (!working || prepared >= cargoes.length) return;
      sky?.prepare(cargoOf(cargoes[prepared]));
      prepared += 1;
      timer = window.setTimeout(prepareNext, 700);
    };

    setLive(working);
    // The names on the containers wait for their font, the clouds do not.
    void document.fonts
      ?.load('750 40px "Hanken Grotesk Variable"')
      .catch(() => undefined)
      .then(() => {
        fontReady = true;
        wake();
        prepareNext();
      });
    onScroll();
    window.addEventListener("scroll", onMove, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointermove", onAim, { passive: true });
    window.addEventListener("click", onClick);
    window.addEventListener("pointerdown", onTake, { passive: true });
    window.addEventListener("pointermove", onCarry, { passive: true });
    window.addEventListener("pointerup", onRelease);
    window.addEventListener("pointercancel", onRelease);
    window.addEventListener("mousedown", onGrip);
    // Only here, so touches elsewhere never wait for this script.
    const land = document.querySelectorAll("#contact, .site-footer");
    for (const part of land) {
      part.addEventListener("touchstart", onGrip, { passive: false });
    }
    document.addEventListener("visibilitychange", wake);
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("scroll", onMove);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointermove", onAim);
      window.removeEventListener("click", onClick);
      letGo();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", onTake);
      window.removeEventListener("pointermove", onCarry);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      window.removeEventListener("mousedown", onGrip);
      for (const part of land) part.removeEventListener("touchstart", onGrip);
      document.body.style.cursor = "";
      document.removeEventListener("visibilitychange", wake);
      canvas.removeEventListener("webglcontextlost", onLost);
    };
  }, [still, theme]);

  return (
    <div
      className="sky"
      aria-hidden="true"
      // Shown until the drawing starts, and instead of it when it cannot.
      style={{
        backgroundImage: `url(/images/sky/${live ? picture : hour}.webp)`,
      }}
    >
      <canvas ref={canvasRef} hidden={!live} />
      <div className="sky__shade" />
      <div className="sky__mist" />
    </div>
  );
};
