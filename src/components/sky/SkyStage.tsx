import { useEffect, useRef, useState } from "react";
import { projects } from "../../data/projects";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import type { Theme } from "../../hooks/useTheme";
import { blendPalettes, palettes, type Hour } from "../../sky/palettes";
import { createSky } from "../../sky/sky";

/** Pixels per frame, and the least that still looks like clouds. */
const BUDGET = { wide: 620_000, narrow: 260_000, least: 100_000 };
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

const clamp = (value: number) => Math.min(1, Math.max(0, value));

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
    hour: hours[theme] as Hour,
    ...edges(slug),
  }));
  const last = places[places.length - 1];
  const inProjects =
    // The mist opens once the heading above is in the deep part of the sky.
    clamp((height * 0.62 - places[0].top) / (height * 0.25)) *
    clamp((last.bottom - height * 0.5) / (height * 0.4));
  const arrival = clamp((height * 0.5 - edges("contact").top) / (height * 0.8));

  let hour = places.findLast(({ top }) => top < height * 0.6)?.hour;
  hour ??= dive < 1 ? ends[theme].home : places[0].hour;
  if (last.bottom < height * 0.4) hour = ends[theme].contact;

  return {
    hour,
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
    let budget = window.innerWidth < 760 ? BUDGET.narrow : BUDGET.wide;
    let working = sky !== null;
    let state = readScroll(theme);
    let frame = 0;
    let drawnAt = 0;
    let slow = 0;
    let scrolledAt = -Infinity;
    let altitude = 0.62;
    let travel = window.scrollY;
    let look: [number, number] = [0, 0];
    let target: [number, number] = [0, 0];

    const veiled = () => state.veil > VEIL * 0.9;

    // Behind the mist and in motion nobody sees detail, so it is not drawn.
    const pixels = (now: number) => {
      if (veiled()) return Math.min(budget, BUDGET.least);
      if (still || now - scrolledAt > SETTLE) return budget;
      return Math.max(Math.min(budget, BUDGET.least), budget * MOVING);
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
      sky.draw(
        {
          palette: lightRef.current,
          time: 20 + (still ? 0 : now / 1000 + travel * 0.012),
          altitude: altitude + look[1] * 0.12,
          look,
        },
        Math.max(1, Math.round(width * scale)),
        Math.max(1, Math.round(height * scale)),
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

    setLive(working);
    onScroll();
    window.addEventListener("scroll", onMove, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", wake);
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      cancelAnimationFrame(frame);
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
