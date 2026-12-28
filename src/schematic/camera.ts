/**
 * Axonometric camera. World x runs right, y runs towards the viewer and z runs
 * up. A pitch of 90 degrees looks straight down, which gives a flat plan.
 */
export interface Camera {
  x: number;
  y: number;
  /** Pixels per world unit. */
  scale: number;
  /** Radians. */
  yaw: number;
  pitch: number;
  /** Where the point x, y lands on the screen, in pixels. */
  screenX: number;
  screenY: number;
}

export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  height: number;
}

/** Part of the screen reserved for the drawing, in pixels. */
export interface Frame {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type Point = [x: number, y: number];

export const radians = (degrees: number) => (degrees * Math.PI) / 180;

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const lerp = (from: number, to: number, t: number) =>
  from + (to - from) * t;

export const smoothstep = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};

/** Coefficients of the projection. It is affine, so six numbers are enough. */
export const matrixOf = (camera: Camera) => {
  const { x, y, scale, yaw, pitch, screenX, screenY } = camera;
  const a = Math.cos(yaw) * scale;
  const b = Math.sin(yaw) * Math.sin(pitch) * scale;
  const c = -Math.sin(yaw) * scale;
  const d = Math.cos(yaw) * Math.sin(pitch) * scale;
  return {
    a,
    b,
    c,
    d,
    lift: Math.cos(pitch) * scale,
    e: screenX - a * x - c * y,
    f: screenY - b * x - d * y,
  };
};

export type Matrix = ReturnType<typeof matrixOf>;

export const project = (m: Matrix, x: number, y: number, z = 0): Point => [
  m.a * x + m.c * y + m.e,
  m.b * x + m.d * y + m.f - m.lift * z,
];

/** Point on the ground under a screen position. */
export const unproject = (camera: Camera, px: number, py: number): Point => {
  const { x, y, scale, yaw, pitch, screenX, screenY } = camera;
  const right = (px - screenX) / scale;
  const near = (py - screenY) / (scale * Math.sin(pitch));
  return [
    x + right * Math.cos(yaw) + near * Math.sin(yaw),
    y - right * Math.sin(yaw) + near * Math.cos(yaw),
  ];
};

/** Camera that shows the bounds as large as the frame allows. */
export const fit = (
  bounds: Bounds,
  yawDegrees: number,
  pitchDegrees: number,
  frame: Frame,
): Camera => {
  const x = (bounds.x0 + bounds.x1) / 2;
  const y = (bounds.y0 + bounds.y1) / 2;
  const unit: Camera = {
    x,
    y,
    scale: 1,
    yaw: radians(yawDegrees),
    pitch: radians(pitchDegrees),
    screenX: 0,
    screenY: 0,
  };
  const matrix = matrixOf(unit);
  const corners = [bounds.x0, bounds.x1].flatMap((cx) =>
    [bounds.y0, bounds.y1].flatMap((cy) =>
      [0, bounds.height].map((cz) => project(matrix, cx, cy, cz)),
    ),
  );
  const xs = corners.map(([px]) => px);
  const ys = corners.map(([, py]) => py);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  const scale = Math.min(
    (frame.right - frame.left) / (right - left),
    (frame.bottom - frame.top) / (bottom - top),
  );

  return {
    ...unit,
    scale,
    screenX: (frame.left + frame.right) / 2 - (scale * (left + right)) / 2,
    screenY: (frame.top + frame.bottom) / 2 - (scale * (top + bottom)) / 2,
  };
};

const CURVATURE = 1.15;

/**
 * Flight between two cameras. It climbs before a long distance and descends on
 * arrival, so the visitor never loses track of the whole drawing.
 * After van Wijk and Nuij, "Smooth and efficient zooming and panning".
 */
export const flight = (from: Camera, to: Camera, span: number) => {
  const w0 = span / from.scale;
  const w1 = span / to.scale;
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const squared = CURVATURE * CURVATURE;
  let length: number;
  let at: (t: number) => { travelled: number; width: number };

  if (distance < 1e-3) {
    length = Math.abs(Math.log(w1 / w0)) / CURVATURE;
    at = (t) => ({ travelled: t, width: w0 * (w1 / w0) ** t });
  } else {
    const rate = (w: number, other: number, sign: number) => {
      const b =
        (other * other - w * w + sign * squared * squared * distance ** 2) /
        (2 * w * squared * distance);
      return Math.log(Math.sqrt(b * b + 1) - b);
    };
    const r0 = rate(w0, w1, 1);
    const r1 = rate(w1, w0, -1);
    length = (r1 - r0) / CURVATURE;
    at = (t) => {
      const s = CURVATURE * t * length + r0;
      return {
        travelled:
          ((w0 / squared) * (Math.cosh(r0) * Math.tanh(s) - Math.sinh(r0))) /
          distance,
        width: (w0 * Math.cosh(r0)) / Math.cosh(s),
      };
    };
  }

  return {
    length,
    at: (t: number): Camera => {
      if (t <= 0) return from;
      if (t >= 1) return to;
      const { travelled, width } = at(t);
      return {
        x: lerp(from.x, to.x, travelled),
        y: lerp(from.y, to.y, travelled),
        scale: span / width,
        yaw: lerp(from.yaw, to.yaw, t),
        pitch: lerp(from.pitch, to.pitch, t),
        screenX: lerp(from.screenX, to.screenX, t),
        screenY: lerp(from.screenY, to.screenY, t),
      };
    },
  };
};
