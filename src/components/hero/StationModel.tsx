import { Fragment, type ComponentType } from "react";
import { HALF_TILE, isoPoint, isoProject } from "../../lib/iso";
import { IsoBox, IsoPlane, IsoRack } from "../scene/IsoShapes";
import type { StationId } from "./pipeline";

/** Side of the square under every station, in tiles. */
const PLATFORM = 3.5;

type Point3 = [x: number, y: number, z: number];

const path = (points: Point3[]) =>
  points.map(([x, y, z]) => isoPoint(x, y, z)).join(" ");

interface LineProps {
  points: Point3[];
  stroke: string;
  width?: number;
  dash?: string;
}

const Line = ({ points, stroke, width = 1.5, dash }: LineProps) => (
  <polyline
    points={path(points)}
    fill="none"
    stroke={stroke}
    strokeWidth={width}
    strokeDasharray={dash}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

interface PanelProps {
  /** Left and right edge along the x axis. */
  from: number;
  to: number;
  /** Position of the face that is turned to the viewer. */
  face: number;
  bottom: number;
  top: number;
}

/** Dark display area on the front face of an upright screen. */
const Display = ({ from, to, face, bottom, top }: PanelProps) => (
  <polygon
    points={path([
      [from, face, top],
      [to, face, top],
      [to, face, bottom],
      [from, face, bottom],
    ])}
    fill="#04101f"
    stroke="rgba(133,196,255,0.45)"
  />
);

/** Laptop with source code, a shell prompt and a branch history in front. */
const CodeModel = () => {
  const face = -0.68;
  const lines: [start: number, end: number, color: string][] = [
    [-1.2, -0.45, "#9f7aea"],
    [-0.9, 0.5, "#85c4ff"],
    [-0.9, 0.05, "#2dd4bf"],
    [-0.6, 0.9, "#c2d1e4"],
    [-0.9, 0.3, "#85c4ff"],
  ];
  const branch: Point3[] = [
    [-0.75, 1.42, 0],
    [-0.3, 1.14, 0],
    [0.45, 1.14, 0],
    [0.9, 1.42, 0],
  ];
  const commits: [Point3, string][] = [
    [[-1.3, 1.42, 0], "#2f8cff"],
    [branch[0], "#2f8cff"],
    [[0.08, 1.14, 0], "#2dd4bf"],
    [branch[3], "#2f8cff"],
  ];

  return (
    <>
      <IsoBox
        x={0}
        y={-0.76}
        z={5}
        width={2.9}
        depth={0.16}
        height={72}
        tone="slate"
      />
      <Display from={-1.36} to={1.36} face={face} bottom={10} top={73} />
      {lines.map(([start, end, color], index) => (
        <Line
          key={index}
          points={[
            [start, face, 65 - index * 9],
            [end, face, 65 - index * 9],
          ]}
          stroke={color}
          width={3.4}
        />
      ))}
      <Line
        points={[
          [-1.2, face, 22],
          [-1, face, 18],
          [-1.2, face, 14],
        ]}
        stroke="#a3ff73"
        width={2.6}
      />
      <Line
        points={[
          [-0.85, face, 14],
          [-0.5, face, 14],
        ]}
        stroke="#a3ff73"
        width={2.6}
      />
      <IsoBox x={0} y={0.15} width={2.9} depth={1.66} height={6} tone="slate" />
      {[-0.4, -0.12, 0.16].map((row) => (
        <Line
          key={row}
          points={[
            [-1.2, row, 6],
            [1.2, row, 6],
          ]}
          stroke="#7f9cbf"
          width={4}
          dash="0.1 8"
        />
      ))}
      <Line
        points={[
          [-0.35, 0.68, 6],
          [0.35, 0.68, 6],
        ]}
        stroke="#0b1829"
        width={9}
      />
      <Line
        points={[
          [-1.3, 1.42, 0],
          [1.4, 1.42, 0],
        ]}
        stroke="#2f8cff"
        width={2.4}
      />
      <Line points={branch} stroke="#2dd4bf" width={2.4} />
      {commits.map(([[x, y], color]) => {
        const center = isoProject(x, y, 0, HALF_TILE);
        return (
          <circle
            key={`${x}:${y}`}
            cx={center.x}
            cy={center.y}
            r={4}
            fill="#050b14"
            stroke={color}
            strokeWidth={2.4}
          />
        );
      })}
    </>
  );
};

interface ContainerProps {
  x: number;
  y: number;
  z?: number;
  width: number;
  tone: "azure" | "cyan" | "slate";
}

/** Shipping container with a ribbed side. */
const ShippingContainer = ({ x, y, z = 0, width, tone }: ContainerProps) => {
  const depth = 0.85;
  const height = 27;
  const ribs = Math.round(width / 0.2) - 1;

  return (
    <>
      <IsoBox
        x={x}
        y={y}
        z={z}
        width={width}
        depth={depth}
        height={height}
        tone={tone}
      />
      {Array.from({ length: ribs }, (_, index) => {
        const rib = x - width / 2 + ((index + 1) * width) / (ribs + 1);
        return (
          <Line
            key={index}
            points={[
              [rib, y + depth / 2, z + 4],
              [rib, y + depth / 2, z + height - 4],
            ]}
            stroke="rgba(4,16,31,0.5)"
            width={2}
          />
        );
      })}
    </>
  );
};

/** Gantry crane that puts a container on the stack. */
const BuildModel = () => (
  <>
    <IsoBox
      x={-1.5}
      y={-0.5}
      width={0.2}
      depth={0.2}
      height={104}
      tone="slate"
    />
    <ShippingContainer x={0} y={-0.5} width={2.1} tone="azure" />
    <ShippingContainer x={0} y={-0.5} z={42} width={2.1} tone="cyan" />
    {[-0.75, 0.75].map((x) => (
      <Line
        key={x}
        points={[
          [x, -0.5, 69],
          [0, -0.5, 104],
        ]}
        stroke="#c2d1e4"
        width={1.6}
      />
    ))}
    <IsoBox
      x={1.5}
      y={-0.5}
      width={0.2}
      depth={0.2}
      height={104}
      tone="slate"
    />
    <IsoBox
      x={0}
      y={-0.5}
      z={104}
      width={3.3}
      depth={0.3}
      height={9}
      tone="azure"
    />
    <ShippingContainer x={-0.35} y={0.95} width={2.1} tone="slate" />
  </>
);

/** Racks built from a plan: the last one is still only a drawing. */
const InfrastructureModel = () => {
  const [x0, x1, y0, y1] = [0.3, 1.4, 0.3, 1.4];
  const height = 58;
  const top: Point3[] = [
    [x0, y0, height],
    [x1, y0, height],
    [x1, y1, height],
    [x0, y1, height],
    [x0, y0, height],
  ];

  return (
    <>
      {[-1.4, -0.7, 0, 0.7, 1.4].map((step) => (
        <Fragment key={step}>
          <Line
            points={[
              [step, -1.7, 0],
              [step, 1.7, 0],
            ]}
            stroke="rgba(133,196,255,0.28)"
            width={1}
          />
          <Line
            points={[
              [-1.7, step, 0],
              [1.7, step, 0],
            ]}
            stroke="rgba(133,196,255,0.28)"
            width={1}
          />
        </Fragment>
      ))}
      <IsoRack
        x={-0.8}
        y={-0.8}
        width={1.1}
        depth={1.1}
        height={86}
        tone="violet"
      />
      <IsoRack
        x={0.85}
        y={-0.8}
        width={1.1}
        depth={1.1}
        height={72}
        tone="azure"
      />
      <IsoRack
        x={-0.8}
        y={0.85}
        width={1.1}
        depth={1.1}
        height={58}
        tone="azure"
      />
      <polygon
        points={path([
          [x0, y1, height],
          [x0, y0, height],
          [x1, y0, height],
          [x1, y0, 0],
          [x1, y1, 0],
          [x0, y1, 0],
        ])}
        fill="rgba(45,212,191,0.13)"
      />
      <Line points={top} stroke="#2dd4bf" width={1.8} dash="5 5" />
      {[
        [x0, y1],
        [x1, y1],
        [x1, y0],
      ].map(([x, y]) => (
        <Line
          key={`${x}:${y}`}
          points={[
            [x, y, height],
            [x, y, 0],
          ]}
          stroke="#2dd4bf"
          width={1.8}
          dash="5 5"
        />
      ))}
      <Line
        points={[
          [x0, y1, 0],
          [x1, y1, 0],
          [x1, y0, 0],
        ]}
        stroke="#2dd4bf"
        width={1.8}
        dash="5 5"
      />
    </>
  );
};

/** Overlapping spheres, which look the same from every side: x, y, radius. */
const PUFFS = [
  [-39, -101, 20],
  [41, -100, 18],
  [-13, -117, 28],
  [21, -111, 24],
] as const;

/** Cloud above the data centre that carries it. */
const CloudModel = () => (
  <>
    <IsoRack
      x={-0.8}
      y={-0.8}
      width={1.2}
      depth={1.2}
      height={40}
      tone="azure"
    />
    <IsoRack x={0.8} y={-0.8} width={1.2} depth={1.2} height={40} tone="cyan" />
    <IsoRack x={-0.8} y={0.8} width={1.2} depth={1.2} height={40} tone="cyan" />
    <IsoRack x={0.8} y={0.8} width={1.2} depth={1.2} height={40} tone="azure" />
    {[
      [-48, -40],
      [0, -16],
      [48, -40],
    ].map(([x, y]) => (
      <g key={x}>
        <path
          d={`M${x} ${y}V-86`}
          stroke="#b9dbff"
          strokeWidth={2.4}
          strokeDasharray="4 5"
        />
        <ellipse cx={x} cy={y} rx={6} ry={3} fill="#e6f3ff" />
      </g>
    ))}
    <rect x={-59} y={-104} width={118} height={23} rx={11.5} fill="#1a62c0" />
    {PUFFS.map(([x, y, radius]) => (
      <circle key={x} cx={x} cy={y} r={radius} fill="#1a62c0" />
    ))}
    <rect x={-55} y={-106} width={108} height={18} rx={9} fill="#4a9dff" />
    {PUFFS.map(([x, y, radius]) => (
      <circle key={x} cx={x - 2} cy={y - 2} r={radius - 3.5} fill="#4a9dff" />
    ))}
    {PUFFS.slice(2).map(([x, y, radius]) => (
      <circle
        key={x}
        cx={x - 5}
        cy={y - 7}
        r={radius * 0.6}
        fill="#8cc4ff"
        opacity={0.55}
      />
    ))}
    <path
      d="M0-93V-123M-12-112 0-124 12-112"
      fill="none"
      stroke="#fff"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </>
);

/** Wall display with a chart, and a bar chart that stands in front of it. */
const ObservabilityModel = () => {
  const face = -0.62;
  const trend: Point3[] = [
    [-1.4, face, 34],
    [-1.05, face, 46],
    [-0.7, face, 40],
    [-0.35, face, 62],
    [0, face, 52],
    [0.4, face, 74],
    [0.75, face, 60],
    [1.4, face, 80],
  ];

  return (
    <>
      <IsoBox
        x={0}
        y={-0.7}
        width={3.2}
        depth={0.16}
        height={98}
        tone="slate"
      />
      <Display from={-1.5} to={1.5} face={face} bottom={14} top={93} />
      {[34, 52, 70].map((level) => (
        <Line
          key={level}
          points={[
            [-1.4, face, level],
            [1.4, face, level],
          ]}
          stroke="rgba(133,196,255,0.22)"
          width={1}
        />
      ))}
      <polygon
        points={path([[-1.4, face, 18], ...trend, [1.4, face, 18]])}
        fill="rgba(45,212,191,0.24)"
      />
      <Line points={trend} stroke="#2dd4bf" width={3} />
      <Line
        points={[
          [-1.4, face, 26],
          [-0.6, face, 30],
          [0.1, face, 25],
          [0.8, face, 36],
          [1.4, face, 32],
        ]}
        stroke="#ffb454"
        width={2.4}
      />
      {[20, 34, 26, 44].map((height, index) => (
        <IsoBox
          key={height}
          x={-1.05 + index * 0.7}
          y={0.75}
          width={0.46}
          depth={0.8}
          height={height}
          tone={index === 3 ? "cyan" : "azure"}
        />
      ))}
    </>
  );
};

const MODELS: Record<StationId, ComponentType> = {
  code: CodeModel,
  build: BuildModel,
  infrastructure: InfrastructureModel,
  cloud: CloudModel,
  observability: ObservabilityModel,
};

/** Model centred on the scene origin. */
export const StationModel = ({ id }: { id: StationId }) => {
  const Model = MODELS[id];
  return <Model />;
};

export const StationPlatform = () => (
  <IsoPlane
    x={-PLATFORM / 2}
    y={-PLATFORM / 2}
    width={PLATFORM}
    depth={PLATFORM}
    stroke="rgba(72,165,255,0.6)"
    fill="#0a1b31"
  />
);
