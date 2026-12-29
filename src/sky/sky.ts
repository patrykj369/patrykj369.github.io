import type { Palette } from "./palettes";
import {
  fragmentShader,
  shipFragmentShader,
  shipVertexShader,
  spreadShader,
  vertexShader,
} from "./shader";
import {
  buildShip,
  paintShip,
  shipHeight,
  shipLength,
  STRIDE,
  type ShipShape,
} from "./ship";

export interface ShipView {
  /** Where the ship is, in the space of the clouds. */
  place: readonly [number, number, number];
  /** Angle between the course and the right side of the window. */
  course: number;
  roll: number;
  pitch: number;
  /** Seconds since the loading started, and the height of cargo that leaves. */
  loaded: number;
  lift: number;
  cargo: readonly string[];
  shape: ShipShape;
}

export interface SkyView {
  palette: Palette;
  /** Seconds. */
  time: number;
  /** How far the clouds have moved, in x and z. */
  drift: readonly [number, number];
  altitude: number;
  look: readonly [number, number];
  /** Null when mist hides the ship, then the canvas stays small. */
  ship: ShipView | null;
}

type Size = readonly [number, number];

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
  /** Draws one frame: the clouds in one size, the canvas and ship in another. */
  draw: (view: SkyView, clouds: Size, canvas: Size) => void;
  /** Paints the names of a cargo before it is needed. */
  prepare: (shape: ShipShape, cargo: readonly string[]) => void;
}

/** Name on the hull. */
const SHIP_NAME = "patrykjablonski.cloud";

const createProgram = (
  gl: WebGLRenderingContext,
  vertex: string,
  fragment: string,
) => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    attribute: (name: string) => gl.getAttribLocation(program, name),
    /** Sets numbers, pairs and triples by name. The program must be in use. */
    set: (values: Record<string, number | readonly number[]>) => {
      for (const [name, value] of Object.entries(values)) {
        if (!places.has(name)) {
          places.set(name, gl.getUniformLocation(program, name));
        }
        const place = places.get(name) ?? null;
        if (typeof value === "number") gl.uniform1f(place, value);
        else if (value.length === 2) gl.uniform2f(place, value[0], value[1]);
        else gl.uniform3f(place, value[0], value[1], value[2]);
      }
    },
    /** Tells which texture unit a picture is in. */
    unit: (name: string, index: number) =>
      gl.uniform1i(gl.getUniformLocation(program, name), index),
  };
};

/** Returns null when the browser cannot draw the clouds. */
export const createSky = (canvas: HTMLCanvasElement): Sky | null => {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: true,
    depth: true,
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const air = createProgram(gl, vertexShader, fragmentShader);
  const spread = createProgram(gl, vertexShader, spreadShader);
  const vessel = createProgram(gl, shipVertexShader, shipFragmentShader);
  if (!air || !spread || !vessel) return null;

  const window = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, window);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );

  const smooth = () => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  gl.activeTexture(gl.TEXTURE0);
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
  smooth();

  /** A small picture that the next step reads from its own texture unit. */
  const createLayer = (unit: number) => {
    const texture = gl.createTexture();
    const frame = gl.createFramebuffer();
    let size = "";
    return (width: number, height: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (size !== `${width} ${height}`) {
        size = `${width} ${height}`;
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          width,
          height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          null,
        );
        smooth();
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0,
      );
    };
  };
  const bindClouds = createLayer(1);
  const bindVeil = createLayer(2);

  const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
  const atlases = new Map<string, WebGLTexture | null>();
  const bindAtlas = (shape: ShipShape, cargo: readonly string[]) => {
    const key = `${shape.bays} ${cargo.join()}`;
    gl.activeTexture(gl.TEXTURE3);
    const known = atlases.get(key);
    if (known) {
      gl.bindTexture(gl.TEXTURE_2D, known);
      return;
    }
    const picture = paintShip(shape, cargo, SHIP_NAME);
    const texture = gl.createTexture();
    atlases.set(key, texture);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (!picture) return;
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      picture,
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    if (anisotropy) {
      gl.texParameterf(
        gl.TEXTURE_2D,
        anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(
          8,
          gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number,
        ),
      );
    }
  };

  const meshes = new Map<ShipShape, { buffer: WebGLBuffer; count: number }>();
  const bindMesh = (shape: ShipShape) => {
    let mesh = meshes.get(shape);
    if (!mesh) {
      const vertices = buildShip(shape);
      mesh = { buffer: gl.createBuffer(), count: vertices.length / STRIDE };
      meshes.set(shape, mesh);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    let offset = 0;
    for (const [name, size] of [
      ["place", 3],
      ["normal", 3],
      ["cell", 2],
      ["tint", 3],
      ["extra", 2],
    ] as const) {
      const index = vessel.attribute(name);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, STRIDE * 4, offset);
      offset += size * 4;
    }
    return mesh.count;
  };

  const fillWindow = (corner: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, window);
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    prepare: bindAtlas,
    draw: (view, clouds, whole) => {
      const { palette, time, drift, altitude, look, ship } = view;
      const [width, height] = ship ? whole : clouds;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const tilt = 0.13;
      const heading = ship
        ? ([Math.cos(ship.course), Math.sin(ship.course)] as const)
        : ([1, 0] as const);

      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(air.program);
      air.unit("grain", 0);
      air.set({
        ...palette,
        size: clouds,
        look,
        time,
        drift,
        altitude,
        tilt,
        heading,
        ship: ship?.place ?? [0, 0, 0],
        reach: ship ? shipLength(ship.shape) / 2 : 0,
        front: 0,
      });
      if (ship) bindClouds(clouds[0], clouds[1]);
      else gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, clouds[0], clouds[1]);
      fillWindow(air.attribute("corner"));
      if (!ship) return;

      // Clouds in front of the ship, only where the ship is.
      const [x, y, z] = ship.place;
      const distance = Math.max(1, -z);
      const scale = (1.15 / distance) * clouds[1];
      const half =
        (shipLength(ship.shape) / 2 + 1) * (Math.abs(heading[0]) + 0.35);
      const centre =
        clouds[0] / 2 +
        (x - look[0] * 0.6) * scale -
        look[0] * 0.05 * clouds[1];
      const water = clouds[1] * (0.5 - tilt) + (y - altitude) * scale;
      bindVeil(clouds[0], clouds[1]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(
        Math.floor(centre - half * scale * 1.35),
        Math.floor(water - 3 * scale),
        Math.ceil(half * scale * 2.7),
        Math.ceil((shipHeight(ship.shape) + 5) * scale),
      );
      air.set({ front: 1 });
      fillWindow(air.attribute("corner"));
      gl.disable(gl.SCISSOR_TEST);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(spread.program);
      spread.unit("clouds", 1);
      spread.set({ canvas: whole });
      fillWindow(spread.attribute("corner"));

      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(vessel.program);
      bindAtlas(ship.shape, ship.cargo);
      vessel.unit("veil", 2);
      vessel.unit("atlas", 3);
      vessel.set({
        ...palette,
        canvas: whole,
        look,
        altitude,
        tilt,
        heading,
        ship: ship.place,
        roll: ship.roll,
        pitch: ship.pitch,
        lift: ship.lift,
        loaded: ship.loaded,
        count: Math.min(ship.cargo.length, ship.shape.bays * ship.shape.tiers),
      });
      gl.drawArrays(gl.TRIANGLES, 0, bindMesh(ship.shape));
    },
  };
};
