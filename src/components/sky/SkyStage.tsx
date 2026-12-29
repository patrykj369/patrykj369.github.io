import { useEffect, useRef, useState } from "react";
import { cargoOf } from "../../data/cargo";
import { projects } from "../../data/projects";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import type { Theme } from "../../hooks/useTheme";
import { createFlight, type Berth } from "../../sky/flight";
import { blendPalettes, palettes, type Hour } from "../../sky/palettes";
import { createSky } from "../../sky/sky";

/** Pixels per frame, and the least that still looks like clouds. */
const BUDGET = { wide: 620_000, narrow: 260_000, least: 100_000 };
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

type Berths = Record<"home" | "project" | "approach" | "contact", Berth>;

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
    approach: {
      side: 0.56,
      up: -0.04,
      depth: 15,
      every: 3.4,
      wind: [0.2, 0.19, 0.2],
      spread: 1,
    },
    contact: {
      side: 0.56,
      up: -0.04,
      depth: 15,
      every: 3.4,
      wind: [0.2, 0.19, 0.2],
      spread: 1,
    },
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
      wind: [0.2, 0.2, 0.2],
      spread: 1,
    },
    approach: {
      side: 0.6,
      up: -0.04,
      depth: 20,
      every: 2.8,
      wind: [0.2, 0.2, 0.1],
      spread: 1,
    },
    contact: {
      side: 0.6,
      up: -0.04,
      depth: 20,
      every: 2.8,
      wind: [0.2, 0.2, 0.1],
      spread: 1,
    },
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
    approach: {
      side: 0.1,
      up: -0.1,
      depth: 17,
      every: 2.8,
      wind: [0.1, 0.18, 0.36],
      spread: 1,
    },
    // It flies away to leave the place to the text.
    contact: {
      side: 0.9,
      up: 0.1,
      depth: 17,
      every: 0,
      wind: [0.1, 0.18, 0.3],
      spread: 0,
    },
  },
};
/** Speed of the clouds, to the left and towards the reader. */
const WIND = [0.24, 0.04];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Keeps the aeroplane inside of the window and, at the start, off the text. */
const fitted = (berth: Berth, form: keyof typeof berths, aspect: number) => {
  const { depth } = berth;
  const side =
    form === "tall" ? berth.side : Math.min(berth.side, aspect / 2 - 0.3);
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
const readScroll = (theme: Theme) => {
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

  const place = places.findLast(({ top }) => top < height * 0.6);
  let hour = place?.hour;
  // The aeroplane takes the cargo of a project before the reader gets there.
  let berth: keyof typeof berths.wide = dive < 1 ? "home" : "project";
  let cargo = place?.slug ?? (dive < 1 ? null : places[0].slug);
  hour ??= dive < 1 ? ends[theme].home : places[0].hour;
  if (last.bottom < height * 0.4) {
    hour = ends[theme].contact;
    berth = arrival > 0.35 ? "contact" : "approach";
    cargo = null;
  }

  return {
    hour,
    berth,
    cargo,
    dive,
    arrival,
    veil:
      VEIL *
      (1 - Math.max(1 - clamp((dive - 0.3) * 1.55), inProjects, arrival)),
  };
};

/**
 * The sky behind the whole page. Its light follows the scroll and the theme,
 * and scrolling pushes the flight forward.
 */
export const SkyStage = ({ theme }: { theme: Theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hour, setHour] = useState<Hour>(ends[theme].home);
  const [live, setLive] = useState(false);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  // Survives a change of theme, so the sun sets instead of switching off.
  const lightRef = useRef(palettes[hour]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const root = document.documentElement;
    const sky = createSky(canvas);
    const start = window.innerWidth < 760 ? BUDGET.narrow : BUDGET.wide;
    let budget = start;
    let working = sky !== null;
    let state = readScroll(theme);
    let frame = 0;
    let drawnAt = 0;
    let slow = 0;
    let scrolledAt = -Infinity;
    let altitude = 0.62;
    let travel = window.scrollY;
    let fontReady = false;
    let seenAt = -Infinity;
    const flight = createFlight();
    let look: [number, number] = [0, 0];
    let target: [number, number] = [0, 0];

    const veiled = () => state.veil > VEIL * 0.9;

    // Behind the mist and in motion nobody sees detail, so it is not drawn.
    const pixels = (now: number) => {
      if (veiled()) return Math.min(budget, BUDGET.least);
      if (still || now - scrolledAt > SETTLE) return budget;
      return Math.max(Math.min(budget, BUDGET.least), budget * MOVING);
    };

    const flightAt = (now: number, width: number, height: number) => {
      const form = height < 480 ? "low" : width < height ? "tall" : "wide";
      const cargo = cargoOf(state.cargo);
      const aspect = width / height;
      const berth = fitted(berths[form][state.berth], form, aspect);
      if (still) return flight.still(berth, cargo, aspect);
      const elapsed = now - seenAt;
      seenAt = now;
      return flight.fly(berth, cargo, {
        aspect,
        seconds: now / 1000,
        elapsed: Math.min(elapsed, 100) / 1000,
        // After a while behind the mist it flies in again.
        fresh: elapsed > 1500,
      });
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
      const wanted = still
        ? 0.62
        : 0.62 - state.dive * 1.7 * (state.veil / VEIL);
      altitude += (wanted - altitude) * ease(0.18);
      travel += (window.scrollY - travel) * ease(0.25);
      look = [
        look[0] + (target[0] - look[0]) * ease(0.6),
        look[1] + (target[1] - look[1]) * ease(0.6),
      ];
      lightRef.current = blendPalettes(
        lightRef.current,
        palettes[state.hour],
        ease(0.7),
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
        altitude: altitude + look[1] * 0.12,
        look,
        flight: veiled() || !fontReady ? null : flightAt(now, width, height),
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
      const interval = 1000 / (veiled() ? 20 : 30);
      if (still || elapsed >= interval - 4) {
        // Give up detail first, then movement, when the computer is slow.
        slow =
          !still && elapsed > interval + 25 && elapsed < 1000 ? slow + 1 : 0;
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
      state = readScroll(theme);
      root.style.setProperty("--dive", state.dive.toFixed(4));
      root.style.setProperty("--arrival", state.arrival.toFixed(4));
      root.style.setProperty("--veil", state.veil.toFixed(4));
      root.dataset.tone =
        state.veil > VEIL * 0.55 ? "mist" : state.dive < 1 ? "sky" : "glass";
      setHour(state.hour);
      wake();
    };
    const onMove = () => {
      scrolledAt = performance.now();
      onScroll();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still) return;
      target = [
        (event.clientX / window.innerWidth) * 2 - 1,
        1 - (event.clientY / window.innerHeight) * 2,
      ];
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
    document.addEventListener("visibilitychange", wake);
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("scroll", onMove);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", wake);
      canvas.removeEventListener("webglcontextlost", onLost);
    };
  }, [still, theme]);

  return (
    <div
      className="sky"
      aria-hidden="true"
      // Shown until the drawing starts, and instead of it when it cannot.
      style={
        live ? undefined : { backgroundImage: `url(/images/sky/${hour}.webp)` }
      }
    >
      <canvas ref={canvasRef} hidden={!live} />
      <div className="sky__shade" />
      <div className="sky__mist" />
    </div>
  );
};
