import { clamp, lerp } from "./camera";

type Weights = Record<string, number>;

/** What the drawing emphasises. Every weight runs from 0 to 1. */
export interface Look {
  /** Groups that still lie flat, as an outline on the ground. */
  flat: Weights;
  /** Solids and plates in the accent colour. */
  accent: Weights;
  /** Groups with visible names of their parts. */
  labels: Weights;
  /** Groups with visible part numbers. */
  numbers: Weights;
  /** Solids taken apart into plates. */
  exploded: Weights;
  /** Names of the accented solids, used for skills. */
  evidence: number;
  /** How much of the main line has been travelled. */
  travelled: number;
  /** The name lettered on the ground. */
  name: number;
}

export const baseLook: Look = {
  flat: {},
  accent: {},
  labels: {},
  numbers: {},
  exploded: {},
  evidence: 0,
  travelled: 0,
  name: 0,
};

export const weights = (keys: string[], value = 1): Weights =>
  Object.fromEntries(keys.map((key) => [key, value]));

const blendWeights = (from: Weights, to: Weights, t: number): Weights => {
  const result: Weights = {};
  for (const key of [...Object.keys(from), ...Object.keys(to)]) {
    result[key] = lerp(from[key] ?? 0, to[key] ?? 0, t);
  }
  return result;
};

export const blendLooks = (from: Look, to: Look, t: number): Look => {
  if (t <= 0) return from;
  if (t >= 1) return to;
  return {
    flat: blendWeights(from.flat, to.flat, t),
    accent: blendWeights(from.accent, to.accent, t),
    labels: blendWeights(from.labels, to.labels, t),
    numbers: blendWeights(from.numbers, to.numbers, t),
    exploded: blendWeights(from.exploded, to.exploded, t),
    evidence: lerp(from.evidence, to.evidence, t),
    travelled: lerp(from.travelled, to.travelled, t),
    name: lerp(from.name, to.name, t),
  };
};

/** Names appear only when the camera is about to settle. */
export const settled = (weight = 0) => clamp(weight * 3.5 - 2.5);
