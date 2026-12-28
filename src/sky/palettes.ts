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
  night: {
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
  },
} satisfies Record<string, Palette>;

export type Hour = keyof typeof palettes;
