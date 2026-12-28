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
  className?: string;
}

const MAX_PIXEL_RATIO = 1.75;

export const InfrastructureCanvas = ({
  anchorRef,
  active,
  clearings,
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
      });
      field.draw(elapsed, 0, reducedMotion);
    };

    const tick = (now: number) => {
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      elapsed += delta;
      field.draw(elapsed, delta);
      frame = requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      cancelAnimationFrame(frame);
      if (onScreen && !document.hidden && !reducedMotion) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const toLocal = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        field.setPointer(toLocal(event));
      }
    };
    const onPointerLeave = () => field.setPointer(null);
    const onPointerDown = (event: PointerEvent) => {
      const position = toLocal(event);
      field.addRipple(position.x, position.y, elapsed);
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
  }, [active, anchorRef, clearings, reducedMotion]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
};
