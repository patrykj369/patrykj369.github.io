import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { palettes } from "../../sky/palettes";
import { createSky } from "../../sky/sky";

/** Part of the page seen above the clouds: the start or the end. */
type Scene = "day" | "night";

const FRAME_MS = 1000 / 30;
/** Pixels drawn per frame, and the least that still looks like clouds. */
const BUDGET = { wide: 620_000, narrow: 260_000, least: 110_000 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** How far the reader is from the clear sky, for each end of the page. */
const readScroll = () => {
  const height = window.innerHeight || 1;
  const contact = document.getElementById("contact");
  const top = contact?.getBoundingClientRect().top ?? Infinity;
  const night = top < height;
  return {
    scene: (night ? "night" : "day") as Scene,
    dive: night
      ? 1 - clamp((height * 0.5 - top) / (height * 0.8))
      : clamp(window.scrollY / (height * 0.7)),
  };
};

/**
 * The sky behind the page. It is drawn only while it can be seen: between the
 * start and the contact section the page stays inside the clouds.
 */
export const SkyStage = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scene, setScene] = useState<Scene>("day");
  const [live, setLive] = useState(false);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const root = document.documentElement;
    const sky = createSky(canvas);
    let budget = window.innerWidth < 760 ? BUDGET.narrow : BUDGET.wide;
    let working = sky !== null;
    let state = readScroll();
    let frame = 0;
    let drawnAt = 0;
    let slow = 0;
    let look: [number, number] = [0, 0];
    let target: [number, number] = [0, 0];

    const hidden = () => state.dive >= 1 || document.hidden;

    const draw = (now: number) => {
      if (!sky) return;
      // The canvas may still be hidden, its size is always the window.
      const { innerWidth: width, innerHeight: height } = window;
      const scale = Math.min(
        window.devicePixelRatio || 1,
        Math.sqrt(budget / Math.max(1, width * height)),
      );
      look = [
        look[0] + (target[0] - look[0]) * 0.05,
        look[1] + (target[1] - look[1]) * 0.05,
      ];
      sky.draw(
        {
          palette: palettes[state.scene],
          time: (state.scene === "night" ? 420 : 20) + (still ? 0 : now / 1000),
          altitude: 0.62 + look[1] * 0.12 - (still ? 0 : state.dive * 1.7),
          look,
        },
        Math.max(1, Math.round(width * scale)),
        Math.max(1, Math.round(height * scale)),
      );
    };

    const tick = (now: number) => {
      frame = 0;
      if (!working || hidden()) return;
      const elapsed = now - drawnAt;
      if (still || elapsed >= FRAME_MS - 4) {
        // Give up detail first, then movement, when the computer is slow.
        slow = !still && elapsed > 55 && elapsed < 1000 ? slow + 1 : 0;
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
        draw(now);
      }
      if (!still) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!frame && working && !hidden()) frame = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      state = readScroll();
      root.style.setProperty("--dive", state.dive.toFixed(4));
      root.dataset.tone = state.dive < 0.55 ? "sky" : "mist";
      setScene(state.scene);
      wake();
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
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", wake);
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", wake);
      canvas.removeEventListener("webglcontextlost", onLost);
    };
  }, [still]);

  return (
    <div className="sky" data-scene={scene} aria-hidden="true">
      <canvas ref={canvasRef} hidden={!live} />
      <div className="sky__mist" />
    </div>
  );
};
