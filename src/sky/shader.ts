export const vertexShader = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

/**
 * A sea of clouds seen from an aeroplane. One ray per pixel walks through
 * the cloud layer and collects light. Noise comes from a small texture, which
 * keeps the walk affordable on integrated graphics.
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

float swell(vec3 p) {
  float level = noise(vec3(p.xz * 0.15 + vec2(4.0, 0.0) + drift * 0.27, 1.5)) * 1.9 - 2.36;
  return level - p.y;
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
  colour += sunColour * (glow * pow(facing, 18.0) + 0.8 * pow(facing, disc));
  if (stars > 0.0) {
    vec2 field = ray.xy / (0.4 - ray.z) * 190.0;
    vec2 cell = floor(field);
    vec3 mixed = fract(vec3(cell.xyx) * vec3(0.1031, 0.103, 0.0973));
    mixed += dot(mixed, mixed.yzx + 33.33);
    float seed = fract((mixed.x + mixed.y) * mixed.z);
    float seen = step(0.978, seed);
    vec2 spot = 0.5 + 0.28 * vec2(fract(seed * 917.0) - 0.5, fract(seed * 331.0) - 0.5);
    float near = smoothstep(0.34, 0.0, length(fract(field) - spot));
    colour += stars * seen * near * (0.25 + 0.75 * fract(seed * 71.0))
      * smoothstep(0.03, 0.3, h) * vec3(0.8, 0.9, 1.0);
  }
  return colour;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * size) / size.y;
  vec3 eye = vec3(look.x * 0.6, altitude, 0.0);
  vec3 ray = normalize(vec3(uv.x + look.x * 0.05, uv.y + tilt, -1.15));
  vec3 light = normalize(sun);
  vec3 sky = heaven(ray, light);

  // Where the ray enters and leaves the cloud layer.
  float a = (TOP - eye.y) / ray.y, b = (LOW - eye.y) / ray.y;
  float enter = max(min(a, b), 0.0), leave = min(max(a, b), 48.0);

  if (front > 0.0) leave = min(leave, front / -ray.z);

  vec3 colour = vec3(0.0);
  float cover = 0.0;
  if (leave > enter) {
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float t = enter + jitter * max(0.07, 0.022 * enter);
    for (int i = 0; i < 80; i++) {
      if (t > leave || cover > 0.98) break;
      vec3 p = eye + ray * t;
      float stride = max(0.07, 0.024 * t);
      float density = cloud(p);
      if (density > 0.01) {
        float open = clamp((density - softCloud(p + light * 0.6)) * 1.15 + 0.42, 0.0, 1.0);
        float height = smoothstep(-2.3, 0.15, p.y);
        vec3 lit = mix(shade, body, height) + sunColour * open * open * (0.35 + 0.65 * height)
          * (0.75 + 0.6 * pow(max(dot(ray, light), 0.0), 6.0));
        lit = mix(lit, haze, 1.0 - exp(-0.0032 * t * t));
        float alpha = 1.0 - exp(-density * stride * 9.0);
        colour += lit * alpha * (1.0 - cover);
        cover += alpha * (1.0 - cover);
      }
      t += stride * (density > 0.01 ? 1.0 : 1.5);
    }
  }
  float far = eye.y > TOP ? smoothstep(0.0, 0.02, -ray.y) : 1.0;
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
attribute vec3 place, normal, tint, extra;
attribute vec2 cell;
uniform vec3 spot, turns;
uniform vec2 look, canvas, label;
uniform float altitude, tilt, lens, open;
varying vec3 facing, paint, seen;
varying vec2 at;
varying float cloth, lamp;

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
  seen = turn(p) + spot - vec3(look.x * 0.6, altitude, 0.0);
  float w = -seen.z;
  vec2 uv = seen.xy * lens - w * vec2(look.x * 0.05, tilt);
  gl_Position = vec4(uv.x * 2.0 * canvas.y / canvas.x, uv.y * 2.0, w * 1.05 - 2.05, w);
  facing = turn(normal);
  paint = tint;
  at = cell + label * extra.x;
  cloth = extra.y;
  lamp = extra.z;
}`;

export const bodyFragmentShader = `
precision highp float;
uniform sampler2D atlas, veil;
uniform vec2 canvas;
uniform vec3 sun, sunColour, horizon, middle, body, haze;
uniform float stars, altitude;
varying vec3 facing, paint, seen;
varying vec2 at;
varying float cloth, lamp;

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
  lit += stars * vec3(0.42, 0.35, 0.26) * (0.45 + 0.55 * side);
  vec3 colour = skin * lit;
  colour = mix(colour, vec3(1.0, 0.8, 0.48), lamp * smoothstep(0.1, 0.8, stars));
  colour = mix(colour, haze, 0.36 * (1.0 - exp(-0.0032 * dot(seen, seen))));
  vec3 over = max(colour - 0.82, 0.0);
  colour = min(colour, 0.82) + 0.18 * (1.0 - exp(-over / 0.18));
  // Deep in the clouds nothing is seen any more.
  float left = smoothstep(-2.7, -1.5, seen.y + altitude);
  vec4 clouds = texture2D(veil, gl_FragCoord.xy / canvas);
  gl_FragColor = vec4(clouds.rgb + colour * (1.0 - clouds.a), 1.0) * left;
}`;
