/** Shared 2:1 isometric projection used by every scene on the page. */

export interface IsoPoint {
  x: number;
  y: number;
}

export const isoProject = (
  x: number,
  y: number,
  z: number,
  halfTile: number,
): IsoPoint => ({
  x: (x - y) * halfTile,
  y: ((x + y) * halfTile) / 2 - z,
});

export const isoUnproject = (
  screenX: number,
  screenY: number,
  halfTile: number,
): IsoPoint => ({
  x: (screenX / halfTile + (2 * screenY) / halfTile) / 2,
  y: ((2 * screenY) / halfTile - screenX / halfTile) / 2,
});

/** Stable pseudo random value in the 0..1 range for a grid cell. */
export const cellNoise = (x: number, y: number): number => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** Half of a tile width in SVG units, shared by all SVG scenes. */
export const HALF_TILE = 30;

/** Projected tile position formatted for SVG points and paths. */
export const isoPoint = (x: number, y: number, z = 0) => {
  const projected = isoProject(x, y, z, HALF_TILE);
  return `${projected.x.toFixed(1)},${projected.y.toFixed(1)}`;
};

/** Ground route that follows the grid: first along x, then along y. */
export const isoRoute = (
  from: { x: number; y: number },
  to: { x: number; y: number },
) =>
  `M${isoPoint(from.x, from.y)} L${isoPoint(to.x, from.y)} L${isoPoint(to.x, to.y)}`;
