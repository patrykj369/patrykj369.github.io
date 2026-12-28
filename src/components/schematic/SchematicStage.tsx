import { useEffect, useRef, type RefObject } from "react";
import { projects, type ProjectSlug } from "../../data/projects";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { unproject, type Camera } from "../../schematic/camera";
import { useSchematic } from "../../schematic/context";
import { SchematicEngine } from "../../schematic/engine";
import type { GroupId } from "../../schematic/world";
import { KeyPlan } from "./KeyPlan";

const anchorOf = (group: GroupId) =>
  projects.some(({ slug }) => slug === group)
    ? group
    : group === "education"
      ? "academic"
      : group === "certifications" || group === "courses"
        ? "credentials"
        : "experience";

interface SchematicStageProps {
  nameRef: RefObject<HTMLHeadingElement | null>;
}

/** The drawing behind the page, with the camera driven by scroll. */
export const SchematicStage = ({ nameRef }: SchematicStageProps) => {
  const { world, selection, select, course } = useSchematic();
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sideRef = useRef<HTMLDivElement | null>(null);
  const bandRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<SVGPolygonElement | null>(null);
  const engineRef = useRef<SchematicEngine | null>(null);
  const latest = useRef({ world, select });

  useEffect(() => {
    latest.current = { world, select };
  }, [world, select]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const name = nameRef.current;
    if (!canvas || !name || !latest.current.world) return;

    const engine = new SchematicEngine({
      canvas,
      name,
      world: latest.current.world,
      reducedMotion,
      onFrame: (camera: Camera, width, height) => {
        const corners = [
          [0, 0],
          [width, 0],
          [width, height],
          [0, height],
        ].map(([x, y]) =>
          unproject(camera, x, y)
            .map((value) => value.toFixed(1))
            .join(),
        );
        viewRef.current?.setAttribute("points", corners.join(" "));
      },
      onLayout: ({ side, band, bandHeight, start }) => {
        if (sideRef.current) sideRef.current.style.opacity = String(side);
        if (bandRef.current) {
          bandRef.current.style.opacity = String(band);
          bandRef.current.style.height = `${bandHeight + 84}px`;
        }
        // The first view shows everything, a plan of it would add nothing.
        const plan = viewRef.current?.ownerSVGElement;
        if (plan) plan.style.opacity = String(1 - start);
      },
      onPickPart: (id) => {
        const [slug, resource] = id.split(":");
        latest.current.select(slug as ProjectSlug, resource);
      },
      onPickGroup: (group) => {
        window.location.hash = anchorOf(group);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [nameRef, reducedMotion]);

  useEffect(() => {
    if (world) engineRef.current?.setWorld(world);
  }, [world]);

  useEffect(() => {
    engineRef.current?.setSelection(selection);
  }, [selection]);

  useEffect(() => {
    engineRef.current?.setCourse(course);
  }, [course]);

  return (
    <>
      <canvas ref={canvasRef} className="stage" aria-hidden="true" />
      <div ref={sideRef} className="scrim scrim--side" aria-hidden="true" />
      <div ref={bandRef} className="scrim scrim--band" aria-hidden="true" />
      <KeyPlan viewRef={viewRef} />
    </>
  );
};
