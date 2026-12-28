import type { Palette } from "./palettes";
import { fragmentShader, vertexShader } from "./shader";

export interface SkyView {
  palette: Palette;
  /** Seconds. */
  time: number;
  altitude: number;
  look: readonly [number, number];
}

const GRAIN = 256;

/** Two neighbouring layers of noise per texel, so one read gives both. */
const grainPixels = () => {
  let state = 7;
  const layer = Array.from({ length: GRAIN * GRAIN }, () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state >>> 24;
  });
  const pixels = new Uint8Array(GRAIN * GRAIN * 4);
  for (let y = 0; y < GRAIN; y += 1) {
    for (let x = 0; x < GRAIN; x += 1) {
      const next = ((y + 17) % GRAIN) * GRAIN + ((x + 37) % GRAIN);
      pixels.set(
        [layer[next], layer[y * GRAIN + x], 0, 255],
        (y * GRAIN + x) * 4,
      );
    }
  }
  return pixels;
};

export interface Sky {
  /** Draws one frame at the given size in pixels. */
  draw: (view: SkyView, width: number, height: number) => void;
}

/** Returns null when the browser cannot draw the clouds. */
export const createSky = (canvas: HTMLCanvasElement): Sky | null => {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    GRAIN,
    GRAIN,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    grainPixels(),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const places = new Map<string, WebGLUniformLocation | null>();
  const place = (name: string) => {
    if (!places.has(name)) {
      places.set(name, gl.getUniformLocation(program, name));
    }
    return places.get(name) ?? null;
  };

  return {
    draw: ({ palette, time, altitude, look }, width, height) => {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(place("size"), width, height);
      gl.uniform2f(place("look"), look[0], look[1]);
      for (const [name, value] of Object.entries({
        ...palette,
        time,
        altitude,
      })) {
        if (typeof value === "number") gl.uniform1f(place(name), value);
        else gl.uniform3f(place(name), value[0], value[1], value[2]);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
};
