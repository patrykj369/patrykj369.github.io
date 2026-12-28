import type { CSSProperties, ReactNode } from "react";
import type { ExpertiseCategory } from "../../data/expertise";
import { IsoBox, IsoCylinder, IsoPlane, IsoRack } from "../scene/IsoShapes";
import { HALF_TILE, isoProject } from "../../lib/iso";

const AZURE_PLANE = { stroke: "#2f8cff", fill: "rgba(24,62,112,0.86)" };
const CYAN_PLANE = { stroke: "#2dd4bf", fill: "rgba(18,74,82,0.86)" };

const step = (x: number, y: number) => {
  const { x: dx, y: dy } = isoProject(x, y, 0, HALF_TILE);
  return { "--dx": `${dx}px`, "--dy": `${dy}px` } as CSSProperties;
};

/** Network layers of a cloud platform that separate on hover. */
const CloudScene = () => (
  <>
    <IsoPlane x={0} y={0} width={4} depth={4} {...AZURE_PLANE} />
    <g className="scene-layer" style={{ "--lift": "-12px" } as CSSProperties}>
      <IsoPlane x={0} y={0} z={30} width={4} depth={4} {...CYAN_PLANE} />
      <IsoBox x={1} y={3} z={30} height={12} tone="cyan" />
      <IsoBox x={3} y={3} z={30} height={12} tone="cyan" />
    </g>
    <g className="scene-layer" style={{ "--lift": "-26px" } as CSSProperties}>
      <IsoPlane x={0} y={0} z={74} width={4} depth={4} {...AZURE_PLANE} />
      <IsoBox x={1} y={1} z={74} height={18} tone="azure" />
      <IsoBox x={3} y={1} z={74} height={34} tone="azure" />
      <IsoBox x={2} y={3} z={74} height={24} tone="azure" />
    </g>
  </>
);

/** Containers travelling along a delivery line. */
const DeliveryScene = () => (
  <>
    <IsoPlane x={-0.6} y={1.1} width={7.2} depth={1.8} {...AZURE_PLANE} />
    <g className="scene-shift" style={step(2, 0)}>
      <IsoBox x={0.4} y={2} width={1.5} height={26} tone="slate" />
      <IsoBox x={2.4} y={2} width={1.5} height={26} tone="azure" />
      <IsoBox x={4.4} y={2} width={1.5} height={26} tone="cyan" />
    </g>
  </>
);

/** Racks with working status lights. */
const OperationsScene = () => (
  <>
    <IsoPlane x={-0.3} y={0.2} width={5.6} depth={3.2} {...AZURE_PLANE} />
    <IsoRack x={0.8} y={1.6} width={1.3} depth={1.6} height={84} tone="slate" />
    <IsoRack x={2.5} y={1.6} width={1.3} depth={1.6} height={84} tone="azure" />
    <IsoRack x={4.2} y={1.6} width={1.3} depth={1.6} height={84} tone="slate" />
  </>
);

/** A script block feeding data stores behind a protective wall. */
const AutomationScene = () => (
  <>
    <IsoPlane x={0} y={0} width={5} depth={4} {...CYAN_PLANE} />
    <IsoCylinder x={1} y={1} width={1.2} height={44} tone="cyan" />
    <IsoCylinder x={3.2} y={1} width={1.2} height={26} tone="cyan" />
    <g className="scene-layer" style={{ "--lift": "-14px" } as CSSProperties}>
      <IsoBox x={2.4} y={3} width={2.6} depth={1} height={34} tone="violet" />
      <g
        transform={`matrix(1 0.5 0 1 ${isoProject(1.3, 3.5, 12, HALF_TILE).x} ${isoProject(1.3, 3.5, 12, HALF_TILE).y})`}
        fill="none"
        stroke="#e6dbff"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 -10 l8 6 l-8 6 M22 3 h16" />
      </g>
    </g>
  </>
);

const scenes: Record<
  ExpertiseCategory["id"],
  { viewBox: string; content: ReactNode }
> = {
  cloud: { viewBox: "-130 -130 260 262", content: <CloudScene /> },
  cicd: { viewBox: "-110 -30 310 190", content: <DeliveryScene /> },
  ops: { viewBox: "-120 -90 300 240", content: <OperationsScene /> },
  automation: { viewBox: "-130 -60 290 205", content: <AutomationScene /> },
};

export const ExpertiseScene = ({ id }: Pick<ExpertiseCategory, "id">) => {
  const { viewBox, content } = scenes[id];
  return (
    <svg viewBox={viewBox} className="h-full w-full" aria-hidden="true">
      {content}
    </svg>
  );
};
