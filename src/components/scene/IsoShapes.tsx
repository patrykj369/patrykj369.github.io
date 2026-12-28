import { HALF_TILE, isoPoint as point, isoProject } from "../../lib/iso";

export type IsoTone = "azure" | "cyan" | "violet" | "slate";

const TONES: Record<
  IsoTone,
  { top: string; left: string; right: string; light: string }
> = {
  azure: {
    top: "#2f8cff",
    left: "#1b5cb0",
    right: "#123f7d",
    light: "#b9dbff",
  },
  cyan: { top: "#2dd4bf", left: "#1b8a80", right: "#115e5a", light: "#c5fff5" },
  violet: {
    top: "#9f7aea",
    left: "#644aa0",
    right: "#443172",
    light: "#e6dbff",
  },
  slate: {
    top: "#2a415e",
    left: "#1a2c44",
    right: "#122036",
    light: "#9daec3",
  },
};

interface IsoBoxProps {
  x: number;
  y: number;
  width?: number;
  depth?: number;
  height: number;
  /** Elevation of the base. */
  z?: number;
  tone: IsoTone;
}

/** A box whose footprint is centred on the given tile. */
export const IsoBox = ({
  x,
  y,
  width = 1,
  depth = 1,
  height,
  z = 0,
  tone,
}: IsoBoxProps) => {
  const colors = TONES[tone];
  const [x0, x1] = [x - width / 2, x + width / 2];
  const [y0, y1] = [y - depth / 2, y + depth / 2];
  const top = z + height;

  return (
    <>
      <polygon
        fill={colors.left}
        points={`${point(x0, y1, top)} ${point(x1, y1, top)} ${point(x1, y1, z)} ${point(x0, y1, z)}`}
      />
      <polygon
        fill={colors.right}
        points={`${point(x1, y0, top)} ${point(x1, y1, top)} ${point(x1, y1, z)} ${point(x1, y0, z)}`}
      />
      <polygon
        fill={colors.top}
        points={`${point(x0, y0, top)} ${point(x1, y0, top)} ${point(x1, y1, top)} ${point(x0, y1, top)}`}
      />
      <polyline
        fill="none"
        stroke={colors.light}
        strokeOpacity={0.55}
        points={`${point(x0, y1, top)} ${point(x1, y1, top)} ${point(x1, y0, top)}`}
      />
    </>
  );
};

/** Server rack: a box with drive slots and status lights on its left face. */
export const IsoRack = (props: IsoBoxProps) => {
  const { x, y, width = 1, depth = 1, height, z = 0, tone } = props;
  const slots = Math.max(2, Math.floor(height / 13));
  const face = y + depth / 2;
  const [from, to] = [x - width / 2 + 0.14, x + width / 2 - 0.14];

  return (
    <>
      <IsoBox {...props} />
      {Array.from({ length: slots }, (_, slot) => {
        const level = z + height - 9 - slot * 13;
        const lamp = isoProject(to - 0.06, face, level, HALF_TILE);
        return (
          <g key={level}>
            <polyline
              points={`${point(from, face, level)} ${point(to - 0.24, face, level)}`}
              stroke="#04101f"
              strokeOpacity={0.6}
              strokeWidth={5}
            />
            <circle
              cx={lamp.x}
              cy={lamp.y}
              r={2}
              fill={TONES[tone].light}
              className="iso-lamp"
              style={{ animationDelay: `${slot * 0.7 + x * 0.4}s` }}
            />
          </g>
        );
      })}
    </>
  );
};

/** Database cylinder. */
export const IsoCylinder = ({
  x,
  y,
  width = 1,
  height,
  z = 0,
  tone,
}: IsoBoxProps) => {
  const colors = TONES[tone];
  const base = isoProject(x, y, z, HALF_TILE);
  const rx = width * HALF_TILE * 0.78;
  const ry = rx / 2;
  const arc = (level: number) =>
    `M${base.x - rx},${base.y - level} a${rx},${ry} 0 0 0 ${rx * 2},0`;

  return (
    <>
      <path
        fill={colors.left}
        d={`M${base.x - rx},${base.y - height} v${height} a${rx},${ry} 0 0 0 ${rx * 2},0 v${-height} z`}
      />
      <path
        fill={colors.right}
        d={`M${base.x + rx * 0.15},${base.y - height} V${base.y + ry * 0.99} A${rx},${ry} 0 0 0 ${base.x + rx},${base.y} v${-height} z`}
      />
      <path d={arc(height * 0.62)} fill="none" stroke={colors.top} />
      <path d={arc(height * 0.3)} fill="none" stroke={colors.top} />
      <ellipse
        cx={base.x}
        cy={base.y - height}
        rx={rx}
        ry={ry}
        fill={colors.top}
        stroke={colors.light}
        strokeOpacity={0.55}
      />
    </>
  );
};

interface IsoPlaneProps {
  x: number;
  y: number;
  width: number;
  depth: number;
  z?: number;
  stroke: string;
  fill: string;
  dashed?: boolean;
}

/** Flat zone (network, subnet) measured from its rear corner. */
export const IsoPlane = ({
  x,
  y,
  width,
  depth,
  z = 0,
  stroke,
  fill,
  dashed,
}: IsoPlaneProps) => (
  <polygon
    points={`${point(x, y, z)} ${point(x + width, y, z)} ${point(x + width, y + depth, z)} ${point(x, y + depth, z)}`}
    fill={fill}
    stroke={stroke}
    strokeWidth={1.5}
    strokeDasharray={dashed ? "6 5" : undefined}
  />
);
