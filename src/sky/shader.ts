export const vertexShader = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

/**
 * A sea of clouds seen from an aeroplane, and the land when the eye is below
 * it. One ray per pixel walks through the cloud layer and collects light.
 * Noise comes from a small texture, which keeps the walk affordable on
 * integrated graphics.
 */
export const fragmentShader = `
precision highp float;
uniform sampler2D grain;
uniform vec2 size;
uniform float time;
uniform float altitude;
uniform vec2 look;
uniform vec2 drift;
// Distance up to which only the clouds are wanted, 0 for the whole sky.
uniform float front;
uniform float tilt;
// Level of the land, how far the flight went over it, place of the runway.
uniform float ground;
uniform vec2 glide;
uniform vec2 strip;
uniform vec3 sun, sunColour, horizon, middle, zenith, shade, body, haze;
uniform float disc, glow, stars;

const float TOP = 0.42;
const float LOW = -3.0;

float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 at = i.xy + vec2(37.0, 17.0) * i.z + f.xy;
  vec2 pair = texture2D(grain, (at + 0.5) / 256.0).yx;
  return mix(pair.x, pair.y, f.z);
}

float chance(vec2 cell) {
  vec3 mixed = fract(vec3(cell.xyx) * vec3(0.1031, 0.103, 0.0973));
  mixed += dot(mixed, mixed.yzx + 33.33);
  return fract((mixed.x + mixed.y) * mixed.z);
}

float swell(vec3 p) {
  float level = noise(vec3(p.xz * 0.15 + vec2(4.0, 0.0) + drift * 0.27, 1.5)) * 1.9 - 2.36;
  // From below the layer is thicker and has a soft bottom.
  return altitude < LOW ? min(level + 0.55 - p.y, (p.y - LOW) * 1.3 - 0.4) : level - p.y;
}

float cloud(vec3 p) {
  float base = swell(p);
  if (base < -1.35) return 0.0;
  vec3 q = p * 0.55 + vec3(drift.x, -time * 0.008, drift.y);
  float f = 0.5 * noise(q);
  q = q * 2.03 + 11.3; f += 0.25 * noise(q);
  q = q * 2.11 + 5.7; f += 0.13 * noise(q);
  q = q * 2.07 + 3.1; f += 0.07 * noise(q);
  q = q * 2.13 + 7.9; f += 0.04 * noise(q);
  return clamp(f * 3.3 - 1.55 + base, 0.0, 1.0);
}

float softCloud(vec3 p) {
  vec3 q = p * 0.55 + vec3(drift.x, -time * 0.008, drift.y);
  float f = 0.5 * noise(q);
  q = q * 2.03 + 11.3; f += 0.25 * noise(q);
  return clamp((f + 0.12) * 3.3 - 1.55 + swell(p), 0.0, 1.0);
}

vec3 heaven(vec3 ray, vec3 light) {
  float h = max(ray.y, 0.0);
  vec3 colour = mix(horizon, middle, smoothstep(0.0, 0.2, h));
  colour = mix(colour, zenith, smoothstep(0.12, 0.6, h));
  float facing = max(dot(ray, light), 0.0);
  // The moon has an edge and spots, the sun is only light.
  float moon = smoothstep(0.5, 0.7, stars);
  colour += sunColour * (glow * pow(facing, 18.0) + (0.8 - 0.55 * moon) * pow(facing, disc));
  if (moon > 0.0) {
    vec2 off = ray.xy / max(0.01, -ray.z) + sun.xy / sun.z;
    float spots = noise(vec3(off * 100.0, 3.0));
    colour = mix(colour, vec3(0.88, 0.93, 1.0) * (0.72 + 0.32 * spots), moon * (1.0 - smoothstep(0.022, 0.025, length(off))));
  }
  if (stars > 0.0) {
    vec2 field = ray.xy / (0.4 - ray.z) * 190.0;
    vec2 cell = floor(field);
    float seed = chance(cell);
    float seen = step(0.978, seed);
    vec2 spot = 0.5 + 0.28 * vec2(fract(seed * 917.0) - 0.5, fract(seed * 331.0) - 0.5);
    float near = smoothstep(0.34, 0.0, length(fract(field) - spot));
    colour += stars * seen * near * (0.25 + 0.75 * fract(seed * 71.0))
      * smoothstep(0.03, 0.3, h) * vec3(0.8, 0.9, 1.0);
  }
  return colour;
}

/** A strip of this half width around a line, soft over one pixel. */
float band(float off, float wide, float pixel) {
  return smoothstep(wide + pixel, wide - pixel, abs(off));
}

/** Fields, woods and a river, with towns after dark and an airport at the end. */
vec3 land(vec3 eye, vec3 ray, vec3 light, vec3 air) {
  float t = (ground - eye.y) / min(ray.y, -0.0004);
  vec3 p = eye + ray * t;
  vec2 g = p.xz + glide;
  // Size of one pixel on the land, across and along the view.
  vec2 dot2 = vec2(1.0, 1.0 / max(-ray.y, 0.002)) * t / (size.y * 1.15);

  vec2 q = mat2(0.94, 0.34, -0.34, 0.94) * g / 7.0;
  q += 0.5 * vec2(noise(vec3(q * 0.6, 3.0)), noise(vec3(q * 0.6, 9.0)));
  vec2 field = floor(q), inner = fract(q);
  float kind = chance(field), tone = chance(field + 31.0);
  vec3 wood = vec3(0.09, 0.17, 0.12);
  vec3 colour = kind < 0.45 ? vec3(0.24, 0.38, 0.18) : kind < 0.72 ? vec3(0.52, 0.49, 0.25) : kind < 0.88 ? vec3(0.36, 0.29, 0.2) : wood;
  colour *= 0.8 + 0.4 * tone;
  vec2 edge = min(inner, 1.0 - inner) * 7.0;
  colour = mix(colour, wood, smoothstep(0.4, 0.12, min(edge.x, edge.y)) * 0.8);
  colour = mix(colour, vec3(0.3, 0.33, 0.19), smoothstep(1.0, 9.0, dot2.y));
  colour = mix(colour, wood, smoothstep(0.55, 0.62, noise(vec3(g * 0.05, 1.0))));
  // Finer grain where a pixel is small enough to show it.
  float grass = 0.5 * noise(vec3(p.xz * 2.3, 4.0));
  float finer = smoothstep(0.17, 0.05, dot2.y), finest = smoothstep(0.05, 0.015, dot2.y);
  grass += 0.28 * (finer > 0.0 ? mix(0.5, noise(vec3(p.xz * 8.7, 6.0)), finer) : 0.5);
  grass += 0.22 * (finest > 0.0 ? mix(0.5, noise(vec3(p.xz * 31.0, 2.0)), finest) : 0.5);
  colour *= 0.66 + 0.68 * grass;
  vec3 shine = body * 1.15 + horizon * 0.3 + sunColour * 0.5 * (max(light.y, 0.0) + 0.16);
  vec3 lit = colour * shine;
  // One river per wide strip of land, it winds towards the horizon.
  float bed = g.x + 46.0 * noise(vec3(g.y * 0.021, 0.5, 5.0)) + 9.0 * noise(vec3(g.y * 0.09, 4.5, 5.0));
  float river = abs(mod(bed, 170.0) - 85.0);
  float close = smoothstep(16.0, 5.0, eye.y - ground);
  lit = mix(lit, mix(middle, horizon, 0.7) * 0.9, smoothstep(2.3 + dot2.x, 2.0 - dot2.x, river) * (1.0 - close));

  // Towns. None of them is next to the airport.
  float quiet = 1.0;
  vec2 way = vec2(-0.2873, -0.9578);
  vec2 off = p.xz - strip;
  float along = dot(off, way), across = dot(off, vec2(-way.y, way.x));
  if (close > 0.0) quiet = 1.0 - close * smoothstep(170.0, 90.0, length(vec2(across, along - 30.0)));
  vec2 street = floor(g / 1.4);
  float town = smoothstep(0.52, 0.7, noise(vec3(g * 0.035, 2.0)));
  vec2 lampSize = max(vec2(0.07), dot2 * 0.9);
  float lamp = smoothstep(1.0, 0.0, length((fract(g / 1.4) - 0.5) * 1.4 / lampSize));
  lamp *= step(1.0 - 0.55 * town - 0.01, chance(street + 7.0)) * min(1.0, 0.45 / lampSize.y);
  lit += stars * lamp * quiet * vec3(1.0, 0.74, 0.42);

  // The airport where the flight ends.
  if (close > 0.0) {
    vec2 soft = max(dot2, vec2(0.012));
    // Mown grass, in wide lanes along the runway.
    float inside = smoothstep(-31.0, -30.4, across) * smoothstep(13.6, 13.0, across)
      * smoothstep(-14.0, -13.4, along) * smoothstep(190.0, 170.0, along);
    float lane = smoothstep(-0.25, 0.25, sin(across * 1.9));
    vec3 turf = vec3(0.2, 0.33, 0.16) * (0.9 + 0.2 * lane * smoothstep(1.1, 0.2, soft.x));
    lit = mix(lit, turf * (0.66 + 0.68 * grass) * shine, inside * close);

    // Taxiway, its links to the runway, and the place in front of the hangars.
    vec3 stone = body * 1.2 + horizon * 0.4 + sunColour * 0.12;
    float grit = 0.75 * noise(vec3(p.xz * 5.0, 8.0)) + 0.25 * (finest > 0.0 ? noise(vec3(p.xz * 40.0, 5.0)) : 0.5);
    float starts = smoothstep(-6.0, -5.8, along);
    float taxi = band(across + 9.4, 1.15, soft.x) * starts;
    float link = min(abs(along - 9.0), min(abs(along - 36.0), abs(along - 72.0)));
    float links = band(link, 1.15, soft.y) * band(across + 6.0, 3.6, soft.x);
    float apron = band(along - 33.0, 13.0, soft.y) * band(across + 15.6, 5.6, soft.x);
    float paved = max(taxi, max(links, apron));
    float joints = apron * max(band(fract(along / 2.6) - 0.5, 0.012, soft.y * 0.4), band(fract(across / 2.6) - 0.5, 0.012, soft.x * 0.4));
    vec3 slab = (0.17 + 0.06 * grit + 0.05 * apron) * (1.0 - 0.28 * joints) * stone;
    lit = mix(lit, slab, paved * close);
    vec3 yellow = vec3(0.86, 0.66, 0.2) * (body * 0.9 + horizon * 0.45 + sunColour * 0.25);
    float guide = band(across + 9.4, 0.045, soft.x) * starts * min(1.0, 0.06 / soft.x);
    guide = max(guide, band(link, 0.045, soft.y) * band(across + 6.0, 3.4, soft.x) * min(1.0, 0.06 / soft.y));
    lit = mix(lit, yellow, guide * close * 0.8);
    vec2 blue = vec2(abs(across + 9.4) - 1.35, (fract(along / 2.2) - 0.5) * 2.2);
    float sideLamp = smoothstep(1.0, 0.1, length(blue / max(vec2(0.07), dot2 * 1.3))) * starts * (1.0 - links) * (1.0 - apron);
    lit += sideLamp * close * stars * vec3(0.25, 0.5, 1.2);

    float begins = smoothstep(-0.2, 0.2, along);
    float road = band(across, 2.6, soft.x) * begins;
    vec3 asphalt = (0.115 + 0.055 * grit) * stone;
    // Rubber where the wheels come down.
    float worn = band(across, 1.15, 0.5) * smoothstep(3.0, 7.0, along) * smoothstep(34.0, 14.0, along);
    asphalt *= 1.0 - worn * (0.22 + 0.3 * noise(vec3(across * 7.0, along * 0.22, 3.0)));
    lit = mix(lit, asphalt, road * close);
    float stripe = band(across, 0.1, soft.x) * step(fract(along / 4.0), 0.55) * step(3.0, along);
    stripe += band(abs(across) - 2.35, 0.06, soft.x);
    stripe += step(0.6, along) * step(along, 2.2) * step(abs(across), 2.0) * smoothstep(0.3, 0.2, abs(fract(across / 0.5) - 0.5));
    // Marks of the touchdown zone.
    stripe += band(abs(across) - 1.05, 0.28, soft.x) * (band(along - 12.0, 1.5, soft.y) + band(along - 24.0, 1.1, soft.y) + band(along - 36.0, 1.1, soft.y));
    vec3 white = vec3(0.85) * (body * 0.9 + horizon * 0.45 + sunColour * 0.25);
    lit = mix(lit, white, clamp(stripe, 0.0, 1.0) * begins * close * 0.85);
    vec2 bulb = vec2(abs(across) - 2.95, (fract(along / 2.6) - 0.5) * 2.6);
    float glare = smoothstep(1.0, 0.1, length(bulb / max(vec2(0.1), dot2 * 1.7)));
    lit += glare * begins * close * (0.25 + 1.25 * stars) * vec3(1.0, 0.84, 0.56);
  }
  return mix(lit, mix(haze, air, 0.65), 1.0 - exp(-0.0044 * t));
}

/** Hills on the horizon, higher as the eye comes down. */
vec3 hills(vec3 behind, vec3 ray) {
  float rise = smoothstep(34.0, 2.0, altitude - ground);
  float turn = ray.x / -ray.z + glide.x * 0.0012;
  float far = 0.012 + 0.075 * noise(vec3(turn * 5.0 + 3.0, 0.5, 6.0)) + 0.012 * noise(vec3(turn * 26.0, 3.5, 2.0));
  float near = 0.004 + 0.05 * noise(vec3(turn * 8.0 + 40.0, 9.5, 4.0)) + 0.012 * noise(vec3(turn * 70.0, 1.5, 3.0));
  vec3 slope = vec3(0.16, 0.24, 0.17) * (body + horizon * 0.3);
  float pixel = 1.2 / size.y;
  // Mist lies at their feet.
  float foot = 0.45 * smoothstep(0.03, 0.0, ray.y);
  behind = mix(behind, mix(slope, haze, 0.74 + 0.5 * foot), smoothstep(pixel, -pixel, ray.y - far * rise));
  return mix(behind, mix(slope, haze, 0.42 + foot), smoothstep(pixel, -pixel, ray.y - near * rise));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * size) / size.y;
  vec3 eye = vec3(look.x * 0.6, altitude, 0.0);
  vec3 ray = normalize(vec3(uv.x + look.x * 0.05, uv.y + tilt, -1.15));
  vec3 light = normalize(sun);
  bool below = altitude < LOW;
  vec3 sky = heaven(ray, light);
  if (below) sky = ray.y < 0.0 ? land(eye, ray, light, sky) : hills(sky, ray);

  // Where the ray enters and leaves the cloud layer.
  float a = (TOP - eye.y) / ray.y, b = (LOW - eye.y) / ray.y;
  float enter = max(min(a, b), 0.0), leave = min(max(a, b), below ? 70.0 : 48.0);

  if (front > 0.0) leave = min(leave, front / -ray.z);

  vec3 colour = vec3(0.0);
  float cover = 0.0;
  if (leave > enter) {
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float t = enter + jitter * max(0.07, 0.022 * enter);
    for (int i = 0; i < 80; i++) {
      if (t > leave || cover > 0.98) break;
      vec3 p = eye + ray * t;
      float stride = below ? max(0.05, (leave - enter) / 40.0) : max(0.07, 0.024 * t);
      float density = cloud(p);
      if (density > 0.01) {
        float open = clamp((density - softCloud(p + light * 0.6)) * 1.15 + 0.42, 0.0, 1.0);
        float height = smoothstep(-2.3, 0.15, p.y);
        vec3 lit = mix(shade, body, height) + sunColour * open * open * (0.35 + 0.65 * height)
          * (0.75 + 0.6 * pow(max(dot(ray, light), 0.0), 6.0));
        if (below) lit += (horizon * 0.16 + sunColour * 0.3 * open) * (1.0 - height);
        lit = mix(lit, haze, 1.0 - exp(-(below ? 0.0006 : 0.0032) * t * t));
        float alpha = 1.0 - exp(-density * stride * 9.0);
        colour += lit * alpha * (1.0 - cover);
        cover += alpha * (1.0 - cover);
      }
      t += stride * (density > 0.01 ? 1.0 : 1.5);
    }
  }
  float far = eye.y > TOP ? smoothstep(0.0, 0.02, -ray.y) : below ? smoothstep(62.0, 24.0, enter) : 1.0;
  colour = mix(front > 0.0 ? colour / max(cover, 0.001) : sky, colour / max(cover, 0.001), cover * far);
  // Bright light rolls off softly instead of clipping.
  vec3 over = max(colour - 0.82, 0.0);
  colour = min(colour, 0.82) + 0.18 * (1.0 - exp(-over / 0.18));
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  colour += dither / 255.0;
  gl_FragColor = front > 0.0 ? vec4(colour, 1.0) * cover * far : vec4(colour, 1.0);
}`;

/** Puts the clouds, drawn small, on the whole canvas. */
export const spreadShader = `
precision mediump float;
uniform sampler2D clouds;
uniform vec2 canvas;
void main() { gl_FragColor = texture2D(clouds, gl_FragCoord.xy / canvas); }`;

/** The aeroplane and its cargo, seen by the same eye as the clouds. */
export const bodyVertexShader = `
precision highp float;
attribute vec3 place, normal, tint;
attribute vec4 extra;
attribute vec2 cell;
uniform vec3 spot, turns;
uniform vec2 look, canvas, label;
uniform float altitude, tilt, lens, open, burst, stretch, shadow;
varying vec3 facing, paint, seen;
varying vec2 at;
varying float cloth, lamp, back;

vec3 turn(vec3 v) {
  vec3 c = cos(turns), s = sin(turns);
  v = vec3(v.x, v.y * c.y - v.z * s.y, v.y * s.y + v.z * c.y);
  v = vec3(v.x * c.z - v.y * s.z, v.x * s.z + v.y * c.z, v.z);
  return vec3(v.x * c.x - v.z * s.x, v.y, v.x * s.x + v.z * c.x);
}

void main() {
  // A closed parachute is a thin bundle just above the container.
  vec3 folded = vec3(place.x * 0.08, 0.32 + (place.y - 0.32) * 0.45, place.z * 0.08);
  vec3 p = mix(place, mix(folded, place, open), extra.y);
  // A trail grows behind the engines. Pieces of a torn parachute fly apart.
  p.x -= extra.w * stretch;
  float piece = (extra.z + 0.5) * 0.5236;
  p += burst * extra.y * vec3(cos(piece) * 1.5, 0.75 - 0.9 * burst, sin(piece) * 1.5);
  p.y += burst * (1.0 - extra.y) * 0.8;
  p.y *= 1.0 - shadow;
  seen = turn(p) + spot - vec3(look.x * 0.6, altitude, 0.0);
  float w = -seen.z;
  vec2 uv = seen.xy * lens - w * vec2(look.x * 0.05, tilt);
  gl_Position = vec4(uv.x * 2.0 * canvas.y / canvas.x, uv.y * 2.0, w * 1.016 - 2.016, w);
  facing = turn(normal);
  paint = tint;
  at = cell + label * extra.x;
  cloth = extra.y;
  lamp = extra.z * (1.0 - extra.y);
  back = extra.w;
}`;

export const bodyFragmentShader = `
precision highp float;
uniform sampler2D atlas, veil;
uniform vec2 canvas;
uniform vec3 sun, sunColour, horizon, middle, body, haze;
uniform float stars, altitude, fade, shadow, stretch, readable;
uniform vec2 deep;
varying vec3 facing, paint, seen;
varying vec2 at;
varying float cloth, lamp, back;

void main() {
  vec3 skin = texture2D(atlas, at).rgb * paint;
  vec3 n = normalize(facing);
  vec3 light = normalize(sun);
  // Both sides of a parachute are seen, and the sun shines through it.
  float inside = cloth * step(0.0, dot(n, seen));
  n *= 1.0 - 2.0 * inside;
  // Light of the sky from above, of the clouds from below, of the sun behind.
  vec3 around = mix(body, mix(middle, horizon, 0.72), 0.5 + 0.5 * n.y);
  float key = max(dot(n, light), 0.0) + 0.3 * cloth * max(-dot(n, light), 0.0);
  float side = max(n.z, 0.0);
  vec3 lit = around * 0.6 + sunColour * (1.1 * key + 0.62 * side) + 0.06;
  lit *= 1.0 - 0.3 * inside;
  // The moon is weak, so names stay readable after dark.
  lit += readable * stars * vec3(0.54, 0.46, 0.36) * (0.45 + 0.55 * side);
  vec3 colour = skin * lit;
  colour = mix(colour, vec3(1.0, 0.8, 0.48), lamp * smoothstep(0.1, 0.8, stars));
  colour = mix(colour, haze, 0.36 * (1.0 - exp(-0.0032 * dot(seen, seen))));
  vec3 over = max(colour - 0.82, 0.0);
  colour = min(colour, 0.82) + 0.18 * (1.0 - exp(-over / 0.18));
  // Deep in the clouds nothing is seen any more.
  float left = smoothstep(deep.x, deep.y, seen.y + altitude) * fade;
  colour *= 1.0 - shadow;
  // A trail is as soft as a cloud, and it is thinner further back.
  if (stretch > 0.0) {
    float thick = abs(dot(normalize(facing), normalize(seen)));
    left *= thick * thick * smoothstep(0.0, 0.03, back) * (1.0 - back);
  }
  vec4 clouds = texture2D(veil, gl_FragCoord.xy / canvas);
  gl_FragColor = vec4(clouds.rgb + colour * (1.0 - clouds.a), 1.0) * left;
}`;

/** Smoke, dust and the air behind the wings: soft pieces that face the eye. */
export const softVertexShader = `
precision highp float;
attribute vec3 place;
attribute vec2 middle;
attribute vec4 matter;
uniform vec2 look, canvas;
uniform float altitude, tilt, lens;
varying vec2 at;
varying vec4 stuff;

void main() {
  vec3 seen = place - vec3(look.x * 0.6, altitude, 0.0);
  float w = -seen.z;
  vec2 uv = seen.xy * lens - w * vec2(look.x * 0.05, tilt);
  gl_Position = vec4(uv.x * 2.0 * canvas.y / canvas.x, uv.y * 2.0, w * 1.016 - 2.016, w);
  at = middle;
  stuff = matter;
}`;

export const softFragmentShader = `
precision highp float;
uniform sampler2D grain;
uniform vec3 sunColour, horizon, body;
uniform float stars, presence;
varying vec2 at;
varying vec4 stuff;

void main() {
  float left = max(0.0, 1.0 - dot(at, at));
  float seed = stuff.w;
  // Smoke has lumps, the air behind a wing is even.
  if (seed >= 0.0) {
    vec2 spot = at * 0.007 + vec2(seed, fract(seed * 7.3));
    float lumps = 0.65 * texture2D(grain, spot).x + 0.35 * texture2D(grain, spot * 2.3).y;
    left = clamp(left * 1.5 - lumps * 0.75, 0.0, 1.0);
  }
  vec3 light = body * 0.55 + horizon * 0.35 + sunColour * 0.22 + stars * vec3(0.16, 0.17, 0.2);
  vec3 colour = stuff.x * light * (0.8 + 0.3 * at.y);
  vec3 fire = mix(vec3(0.95, 0.3, 0.07), vec3(1.0, 0.82, 0.45), left);
  colour = mix(colour, fire, clamp(stuff.y, 0.0, 1.0));
  float thick = left * stuff.z * presence;
  gl_FragColor = vec4(colour * thick, thick);
}`;
