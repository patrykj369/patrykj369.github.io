import type { RefObject } from "react";
import { useSchematic } from "../../schematic/context";
import { TRUNK_Y } from "../../schematic/world";

interface KeyPlanProps {
  viewRef: RefObject<SVGPolygonElement | null>;
}

/** Small plan of the whole drawing with the part that is on the screen. */
export const KeyPlan = ({ viewRef }: KeyPlanProps) => {
  const { world } = useSchematic();
  if (!world) return null;

  return (
    <svg className="key-plan" viewBox="-4 16 132 134" aria-hidden="true">
      <path d={`M0 ${TRUNK_Y}H124V97H0`} className="key-plan__trunk" />
      {Object.entries(world.bounds).map(([id, { x0, x1, y0, y1 }]) => (
        <rect key={id} x={x0} y={y0} width={x1 - x0} height={y1 - y0} />
      ))}
      <polygon ref={viewRef} className="key-plan__view" />
    </svg>
  );
};
