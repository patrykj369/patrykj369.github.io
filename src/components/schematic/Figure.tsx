import { useEffect, useRef } from "react";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { clamp, flight, smoothstep } from "../../schematic/camera";
import { useSchematic } from "../../schematic/context";
import { baseLook, blendLooks, weights } from "../../schematic/look";
import { render } from "../../schematic/render";
import { poseOf, type Pose, type StepId } from "../../schematic/steps";

const DURATION_MS = 900;

interface FigureProps {
  step: StepId;
  className?: string;
}

/** One view of the drawing for narrow screens. Rests after it is built. */
export const Figure = ({ step, className }: FigureProps) => {
  const { world, selection } = useSchematic();
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poseRef = useRef<Pose | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !world) return;

    let frame = 0;
    let start = 0;
    let from: Pose | null = null;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    const target = (): Pose =>
      poseOf(step, {
        world,
        selection,
        compact: true,
        frame: {
          left: 14,
          top: 34,
          // Names of the plates stand to the right of them.
          right: canvas.clientWidth - (step.endsWith("-parts") ? 150 : 14),
          bottom: canvas.clientHeight - 14,
        },
      });

    const draw = (pose: Pose) => {
      const { clientWidth: width, clientHeight: height } = canvas;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      render(context, ratio, { world, ...pose, width, height, reveal: 1 });
      poseRef.current = pose;
    };

    const tick = (now: number) => {
      start ||= now;
      const t = smoothstep(clamp((now - start) / DURATION_MS));
      const to = target();
      // First view: the plan rises. Later: fly from part to part.
      const origin = from ?? {
        camera: { ...to.camera, pitch: Math.PI / 2 },
        look: { ...baseLook, flat: weights(Object.keys(world.bounds)) },
      };
      draw({
        camera: flight(origin.camera, to.camera, canvas.clientWidth).at(t),
        look: blendLooks(origin.look, to.look, t),
      });
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        from = poseRef.current;
        if (reducedMotion) draw(target());
        else frame = requestAnimationFrame(tick);
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    observer.observe(canvas);

    const redraw = () => {
      if (poseRef.current && !frame) draw(target());
    };
    window.addEventListener("resize", redraw);
    void document.fonts?.ready.then(redraw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", redraw);
    };
  }, [world, selection, step, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={`figure ${className ?? ""}`}
      aria-hidden="true"
    />
  );
};
