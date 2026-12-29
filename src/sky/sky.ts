import type { Palette } from "./palettes";
import { EYE, HEIGHT, type Body, type FlightView } from "./flight";
import { RUNWAY } from "./crash";
import {
  buildAirport,
  buildBoxShadow,
  buildContainer,
  buildParachute,
  buildPlane,
  buildPlaneShadow,
  buildScrap,
  buildTrails,
  labelAt,
  paintCargo,
  STRIDE,
} from "./plane";
import {
  bodyFragmentShader,
  bodyVertexShader,
  fragmentShader,
  softFragmentShader,
  softVertexShader,
  spreadShader,
  vertexShader,
} from "./shader";
import { SOFT_STRIDE } from "./smoke";

export interface SkyView {
  palette: Palette;
  /** Seconds. */
  time: number;
  /** How far the clouds have moved, in x and z. */
  drift: readonly [number, number];
  altitude: number;
  /** How far the flight went over the land, and where the runway starts. */
  glide: readonly [number, number];
  strip: readonly [number, number];
  look: readonly [number, number];
  /** Null when mist hides the aeroplane, then the canvas stays small. */
  flight: FlightView | null;
  /** How visible the flight is, 0 to 1. */
  presence: number;
}

type Size = readonly [number, number];
type Hull = Body & { fade?: number };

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
  /** Draws one frame: the clouds in one size, the canvas in another. */
  draw: (view: SkyView, clouds: Size, canvas: Size) => void;
  /** Paints the names of a cargo before it is needed. */
  prepare: (cargo: readonly string[]) => void;
}

/** Name on the aeroplane. */
const NAME = "patrykjablonski.cloud";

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
  const solid = createProgram(gl, bodyVertexShader, bodyFragmentShader);
  const soft = createProgram(gl, softVertexShader, softFragmentShader);
  if (!air || !spread || !solid || !soft) return null;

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
  const atlases = new Map<readonly string[], WebGLTexture | null>();
  const bindAtlas = (cargo: readonly string[]) => {
    gl.activeTexture(gl.TEXTURE3);
    const known = atlases.get(cargo);
    if (known) {
      gl.bindTexture(gl.TEXTURE_2D, known);
      return;
    }
    const picture = paintCargo(cargo, NAME);
    const texture = gl.createTexture();
    atlases.set(cargo, texture);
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

  const createShape = (vertices: Float32Array<ArrayBuffer>) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    return { buffer, count: vertices.length / STRIDE };
  };
  const planeShape = createShape(buildPlane());
  const planeShade = createShape(buildPlaneShadow());
  const boxShade = createShape(buildBoxShadow());
  const airportShape = createShape(buildAirport());
  // Built only for a reader who gets the aeroplane into a crash.
  let ruins: Record<"wreck" | "scrap", ReturnType<typeof createShape>> | null =
    null;
  const trailShape = createShape(buildTrails());
  const boxShape = createShape(buildContainer());
  const clothShape = createShape(buildParachute());

  const bindShape = ({ buffer }: { buffer: WebGLBuffer }) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    let offset = 0;
    for (const [name, size] of [
      ["place", 3],
      ["normal", 3],
      ["cell", 2],
      ["tint", 3],
      ["extra", 4],
    ] as const) {
      const index = solid.attribute(name);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, STRIDE * 4, offset);
      offset += size * 4;
    }
  };

  type Shape = ReturnType<typeof createShape>;
  let presence = 1;
  const drawBody = (
    { count }: Shape,
    { place, course, roll, pitch }: Body,
    {
      label = 0,
      open = 1,
      burst = 0,
      stretch = 0,
      shadow = 0,
      fade = 1,
      // Names stay readable after dark, buildings are only silhouettes.
      readable = 1,
    } = {},
  ) => {
    solid.set({
      spot: place,
      turns: [course, roll, pitch],
      label: labelAt(label),
      open,
      burst,
      stretch,
      shadow,
      readable,
      fade: fade * presence,
    });
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };

  const softBuffer = gl.createBuffer();
  /** Draws smoke and the air behind the wings, over everything solid. */
  const drawSoft = (corners: Float32Array<ArrayBuffer>) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, softBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.DYNAMIC_DRAW);
    let offset = 0;
    for (const [name, size] of [
      ["place", 3],
      ["middle", 2],
      ["matter", 4],
    ] as const) {
      const index = soft.attribute(name);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(
        ...([index, size, gl.FLOAT, false, SOFT_STRIDE * 4, offset] as const),
      );
      offset += size * 4;
    }
    gl.drawArrays(gl.TRIANGLES, 0, corners.length / SOFT_STRIDE);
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
      const { palette, time, drift, altitude, look, flight } = view;
      ({ presence } = view);
      // From above the clouds, or from below them.
      const above = altitude > -3;
      const { tilt, lens } = EYE;
      const [width, height] = flight ? whole : clouds;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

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
        ground: HEIGHT.ground,
        glide: view.glide,
        strip: view.strip,
        front: 0,
      });
      if (flight) bindClouds(clouds[0], clouds[1]);
      else gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, clouds[0], clouds[1]);
      fillWindow(air.attribute("corner"));
      if (!flight) return;

      // Clouds in front of the containers that are about to sink in them.
      bindVeil(clouds[0], clouds[1]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const low = above
        ? [...flight.drops, ...flight.loose].filter(
            ({ place }) => place[1] < 0.9 && place[1] > -4,
          )
        : [];
      if (low.length > 0) {
        const depths = low.map(({ place }) => -place[2]);
        const edges = low.map(({ place: [x, , z] }) => {
          const scale = (lens / Math.max(1, -z)) * clouds[1];
          const centre =
            clouds[0] / 2 +
            (x - look[0] * 0.6) * scale -
            look[0] * 0.05 * clouds[1];
          return [centre - 1.3 * scale, centre + 1.3 * scale];
        });
        const from = Math.max(0, Math.min(...edges.map(([left]) => left)));
        const to = Math.min(
          clouds[0],
          Math.max(...edges.map(([, right]) => right)),
        );
        if (to > from) {
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(
            Math.floor(from),
            0,
            Math.ceil(to - from),
            Math.ceil(clouds[1] * (0.52 - tilt)),
          );
          air.set({
            front: depths.reduce((sum, depth) => sum + depth, 0) / low.length,
          });
          fillWindow(air.attribute("corner"));
          gl.disable(gl.SCISSOR_TEST);
        }
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(spread.program);
      spread.unit("clouds", 1);
      spread.set({ canvas: whole });
      fillWindow(spread.attribute("corner"));

      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(solid.program);
      solid.unit("veil", 2);
      solid.unit("atlas", 3);
      solid.set({
        ...palette,
        canvas: whole,
        look,
        altitude,
        tilt,
        lens,
        // Between these heights the clouds hide everything.
        deep: above ? [-2.7, -1.5] : [HEIGHT.ground - 9, HEIGHT.ground - 8],
      });
      bindAtlas(flight.cargo);
      const { plane, wreck, scrap } = flight;
      const shadowOf = ({ place: [x, y, z], course, fade = 1 }: Hull) => {
        const height = y - HEIGHT.ground;
        if (height > 7) return;
        drawBody(
          planeShade,
          {
            place: [x, HEIGHT.ground + 0.03, z],
            ...{ course, roll: 0, pitch: 0 },
          },
          { shadow: 1, fade: 0.42 * fade * (1 - height / 7) ** 1.5 },
        );
      };
      // As near to the land as the picture of the runway.
      const near = 1 - (altitude - HEIGHT.ground - 5) / 11;
      if (near > 0) {
        const [x, z] = view.strip;
        const course = Math.atan2(RUNWAY[1], RUNWAY[0]);
        bindShape(airportShape);
        drawBody(
          airportShape,
          { place: [x, HEIGHT.ground, z], course, roll: 0, pitch: 0 },
          { fade: Math.min(1, near), readable: 0.12 },
        );
        bindShape(planeShade);
        if (plane) shadowOf(plane);
        if (wreck) shadowOf(wreck);
      }
      bindShape(planeShape);
      if (plane) drawBody(planeShape, plane);
      if (wreck) {
        ruins ??= {
          wreck: createShape(buildPlane(true)),
          scrap: createShape(buildScrap()),
        };
        bindShape(ruins.wreck);
        drawBody(ruins.wreck, wreck, wreck);
        if (scrap) {
          bindShape(ruins.scrap);
          drawBody(ruins.scrap, scrap, wreck);
        }
      }

      // The far ones first, so one that fades lets them through.
      const far = (a: Body, b: Body) => a.place[2] - b.place[2];
      bindShape(boxShade);
      for (const item of flight.loose) {
        if (item.shadow) drawBody(boxShade, item, { ...item, shadow: 1 });
      }
      bindShape(boxShape);
      for (const item of [...flight.loose].sort(far)) {
        if (item.shadow) continue;
        bindAtlas(item.cargo);
        drawBody(boxShape, item, { label: item.label, fade: item.fade });
      }
      for (const drop of [...flight.drops].sort(far)) {
        bindAtlas(drop.cargo);
        bindShape(boxShape);
        drawBody(boxShape, drop, { label: drop.label, fade: drop.fade });
        bindShape(clothShape);
        drawBody(clothShape, drop, drop);
      }
      bindShape(clothShape);
      for (const item of [...flight.torn].sort(far)) {
        bindAtlas(item.cargo);
        drawBody(clothShape, item, {
          label: item.label,
          burst: item.part,
          fade: 1 - item.part,
        });
      }
      if (flight.trails.length > 0) {
        bindShape(trailShape);
        gl.depthMask(false);
        for (const trail of flight.trails) drawBody(trailShape, trail, trail);
        gl.depthMask(true);
      }
      if (flight.soft.length > 0) {
        gl.useProgram(soft.program);
        soft.unit("grain", 0);
        soft.set({ ...palette, canvas: whole, look, altitude, tilt, lens });
        soft.set({ presence });
        gl.depthMask(false);
        drawSoft(flight.soft);
        gl.depthMask(true);
      }
      gl.disable(gl.BLEND);
    },
  };
};
