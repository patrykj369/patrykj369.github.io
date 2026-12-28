import { useEffect, useRef, type RefObject } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import type { IsoPoint } from "../../lib/iso";
import { InfrastructureField } from "./infrastructureField";

interface InfrastructureCanvasProps {
  /** Element that marks the centre of the scene, inside the same parent. */
  anchorRef?: RefObject<HTMLElement | null>;
  /** Starts the build animation. */
  active: boolean;
  /**
   * Tiles kept free of blocks. When given, the width of the anchor sets the
   * tile size, so the field shares its grid with the scene in front of it.
   */
  clearings?: IsoPoint[];
  /**
   * Keeps traffic and waves running. Without it the scene moves only while it
   * is being built or touched, and costs nothing in between.
   */
  ambient?: boolean;
  /** Share of the height that the mask hides at the top. */
  hiddenTop?: number;
  className?: string;
}

const MAX_PIXEL_RATIO = 1.5;

export const InfrastructureCanvas = ({
  anchorRef,
  active,
  clearings,
  ambient = false,
  hiddenTop = 0,
  className,
}: InfrastructureCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext("2d");

    if (!canvas || !host || !context || !active) {
      return;
    }

    const field = new InfrastructureField(context);
    let frame = 0;
    let elapsed = 0;
    let previous = 0;
    let onScreen = false;

    const layout = () => {
      const bounds = canvas.getBoundingClientRect();
      const anchor = anchorRef?.current?.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      canvas.width = Math.round(bounds.width * ratio);
      canvas.height = Math.round(bounds.height * ratio);
      field.resize(bounds.width, bounds.height, ratio, {
        originX: anchor
          ? anchor.left + anchor.width / 2 - bounds.left
          : bounds.width / 2,
        originY: anchor
          ? anchor.top + anchor.height / 2 - bounds.top
          : bounds.height / 2,
        halfTile: clearings && anchor ? anchor.width / 2 : undefined,
        clearings,
        top: hiddenTop > 0 ? bounds.height * hiddenTop : undefined,
        ambient,
      });
      field.draw(elapsed, 0, reducedMotion);
      wake();
    };

    const tick = (now: number) => {
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      elapsed += delta;
      frame = field.draw(elapsed, delta) ? requestAnimationFrame(tick) : 0;
    };

    /** Starts the loop unless it already runs or nobody can see it. */
    const wake = () => {
      if (frame === 0 && onScreen && !document.hidden && !reducedMotion) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const syncLoop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      wake();
    };

    const toLocal = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        field.setPointer(toLocal(event));
        wake();
      }
    };
    const onPointerLeave = () => {
      field.setPointer(null);
      wake();
    };
    const onPointerDown = (event: PointerEvent) => {
      const position = toLocal(event);
      field.addRipple(position.x, position.y, elapsed);
      wake();
    };

    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(layout);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      syncLoop();
    });

    layout();
    resizeObserver?.observe(host);
    visibilityObserver.observe(canvas);
    document.addEventListener("visibilitychange", syncLoop);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerleave", onPointerLeave);
    host.addEventListener("pointerdown", onPointerDown);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", syncLoop);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      host.removeEventListener("pointerdown", onPointerDown);
    };
  }, [active, ambient, anchorRef, clearings, hiddenTop, reducedMotion]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
};
