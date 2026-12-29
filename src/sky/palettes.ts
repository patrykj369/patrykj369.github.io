type Colour = readonly [number, number, number];

/** Light at one moment of the day. Colours are linear 0 to 1. */
export interface Palette {
  /** Direction towards the sun or the moon. */
  sun: Colour;
  sunColour: Colour;
  /** Sharpness of the disc and the strength of the glow around it. */
  disc: number;
  glow: number;
  horizon: Colour;
  middle: Colour;
  zenith: Colour;
  /** Cloud colour in the depths and near the top. */
  shade: Colour;
  body: Colour;
  haze: Colour;
  stars: number;
}

const day: Palette = {
  sun: [0.56, 0.06, -1],
  sunColour: [1, 0.8, 0.56],
  disc: 2600,
  glow: 0.24,
  horizon: [0.72, 0.85, 0.96],
  middle: [0.13, 0.38, 0.77],
  zenith: [0.015, 0.05, 0.14],
  shade: [0.05, 0.15, 0.34],
  body: [0.42, 0.6, 0.84],
  haze: [0.7, 0.83, 0.95],
  stars: 0,
};

const night: Palette = {
  ...day,
  sun: [0.52, 0.3, -1],
  sunColour: [0.62, 0.78, 1],
  disc: 5200,
  glow: 0.1,
  horizon: [0.1, 0.2, 0.38],
  middle: [0.025, 0.07, 0.18],
  zenith: [0.006, 0.016, 0.05],
  shade: [0.012, 0.03, 0.08],
  body: [0.08, 0.15, 0.3],
  haze: [0.09, 0.18, 0.34],
  stars: 1,
};

/** The light theme flies through a day, the dark one through a night. */
export const palettes = {
  day,
  dawn: {
    ...day,
    sun: [-0.5, 0.05, -1],
    sunColour: [1, 0.66, 0.5],
    glow: 0.3,
    horizon: [0.99, 0.82, 0.73],
    middle: [0.3, 0.45, 0.73],
    zenith: [0.05, 0.16, 0.38],
    shade: [0.18, 0.25, 0.45],
    body: [0.62, 0.64, 0.8],
    haze: [0.96, 0.82, 0.77],
  },
  noon: {
    ...day,
    sun: [0.3, 0.75, -1],
    sunColour: [1, 0.95, 0.88],
    glow: 0.1,
    horizon: [0.62, 0.84, 0.97],
    middle: [0.06, 0.38, 0.78],
    zenith: [0.01, 0.15, 0.45],
    shade: [0.2, 0.36, 0.6],
    body: [0.62, 0.77, 0.93],
    haze: [0.68, 0.85, 0.97],
  },
  golden: {
    ...day,
    sun: [0.42, 0.045, -1],
    sunColour: [1, 0.62, 0.26],
    glow: 0.36,
    horizon: [0.99, 0.74, 0.46],
    middle: [0.32, 0.4, 0.58],
    zenith: [0.05, 0.13, 0.33],
    shade: [0.16, 0.14, 0.28],
    body: [0.62, 0.46, 0.5],
    haze: [0.98, 0.75, 0.52],
  },
  dusk: {
    ...day,
    sun: [-0.35, 0.02, -1],
    sunColour: [1, 0.5, 0.3],
    disc: 9000,
    glow: 0.24,
    horizon: [0.9, 0.52, 0.4],
    middle: [0.17, 0.23, 0.46],
    zenith: [0.015, 0.05, 0.16],
    shade: [0.04, 0.08, 0.2],
    body: [0.27, 0.32, 0.52],
    haze: [0.84, 0.5, 0.42],
    stars: 0.35,
  },
  twilight: {
    ...day,
    // The sun is down, so its disc is smaller than a pixel.
    sun: [-0.4, -0.05, -1],
    sunColour: [0.86, 0.5, 0.5],
    disc: 5_000_000,
    glow: 0.16,
    horizon: [0.34, 0.36, 0.56],
    middle: [0.055, 0.15, 0.37],
    zenith: [0.008, 0.03, 0.11],
    shade: [0.025, 0.06, 0.16],
    body: [0.15, 0.24, 0.44],
    haze: [0.29, 0.33, 0.52],
    stars: 0.45,
  },
  night,
  moonrise: {
    ...night,
    sun: [0.56, 0.055, -1],
    sunColour: [0.8, 0.88, 1],
    disc: 2600,
    glow: 0.2,
    horizon: [0.12, 0.24, 0.44],
    haze: [0.11, 0.22, 0.4],
    body: [0.11, 0.2, 0.37],
  },
  sunrise: {
    ...day,
    sun: [0.45, 0.05, -1],
    sunColour: [1, 0.68, 0.46],
    disc: 4000,
    glow: 0.36,
    horizon: [0.9, 0.62, 0.5],
    middle: [0.2, 0.35, 0.62],
    zenith: [0.025, 0.09, 0.26],
    shade: [0.09, 0.14, 0.29],
    body: [0.38, 0.38, 0.55],
    haze: [0.84, 0.6, 0.52],
    stars: 0.1,
  },
  evening: {
    ...night,
    sun: [-0.45, 0.01, -1],
    sunColour: [1, 0.46, 0.34],
    disc: 9000,
    glow: 0.2,
    horizon: [0.5, 0.32, 0.38],
    middle: [0.09, 0.14, 0.32],
    zenith: [0.01, 0.026, 0.09],
    shade: [0.025, 0.045, 0.13],
    body: [0.17, 0.2, 0.37],
    haze: [0.44, 0.3, 0.37],
    stars: 0.6,
  },
  midnight: {
    ...night,
    sun: [-0.5, 0.42, -1],
    horizon: [0.06, 0.2, 0.32],
    haze: [0.06, 0.19, 0.3],
    body: [0.06, 0.18, 0.3],
  },
  moonlit: {
    ...night,
    sun: [0.3, 0.2, -1],
    sunColour: [0.8, 0.88, 1],
    disc: 3000,
    glow: 0.26,
    horizon: [0.17, 0.31, 0.52],
    middle: [0.045, 0.12, 0.28],
    body: [0.17, 0.28, 0.47],
    haze: [0.16, 0.3, 0.5],
    stars: 0.7,
  },
  predawn: {
    ...night,
    sun: [0.45, 0.0, -1],
    sunColour: [1, 0.64, 0.46],
    disc: 9000,
    glow: 0.3,
    horizon: [0.62, 0.5, 0.55],
    middle: [0.13, 0.24, 0.47],
    zenith: [0.02, 0.055, 0.17],
    shade: [0.06, 0.1, 0.23],
    body: [0.27, 0.32, 0.5],
    haze: [0.56, 0.47, 0.54],
    stars: 0.4,
  },
  daybreak: {
    ...night,
    sun: [-0.42, 0.015, -1],
    sunColour: [1, 0.6, 0.46],
    disc: 9000,
    glow: 0.28,
    horizon: [0.84, 0.5, 0.48],
    middle: [0.19, 0.27, 0.53],
    zenith: [0.02, 0.065, 0.2],
    shade: [0.07, 0.11, 0.25],
    body: [0.34, 0.34, 0.52],
    haze: [0.76, 0.48, 0.48],
    stars: 0.2,
  },
} satisfies Record<string, Palette>;

export type Hour = keyof typeof palettes;

type Mutable = { -readonly [K in keyof Palette]: Palette[K] };

/** A palette on the way from one light to another. */
export const blendPalettes = (
  from: Palette,
  to: Palette,
  amount: number,
): Palette => {
  const mix = (a: number, b: number) => a + (b - a) * amount;
  const result: Mutable = { ...to };
  for (const key of Object.keys(to) as (keyof Palette)[]) {
    const a = from[key];
    const b = to[key];
    Object.assign(result, {
      [key]:
        typeof a === "number" || typeof b === "number"
          ? mix(a as number, b as number)
          : [mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2])],
    });
  }
  return result;
};
