/**
 * Light and surfaces for the hike: the parts that make the world feel solid.
 *
 * - surfaceMap: one tiling texture made from layered noise. Every material reads
 *   its roughness, small bumps and pits from it.
 * - SOFT_SHADOWS: shadows that are sharp where they touch and soft further out.
 * - DEPTH_LIGHT: what the last pass works out from depth: ambient occlusion, light
 *   shafts between the trees and the glow around lamps.
 *
 * All of it ends up in the palette or in a few dithered steps, so the picture
 * stays pixel art. How strong each one is comes from the style, see hike-pixel.ts.
 */
import * as THREE from 'three';

const SIZE = 256;

/**
 * Tiling noise, five layers deep.
 * r: height, g: roughness, b and a: slope across and up (0.5 is flat).
 */
export async function surfaceMap(breathe: () => Promise<void>) {
  const hash = (x: number, y: number, seed: number) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 974634777);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const layer = (x: number, y: number, cells: number, seed: number) => {
    const [xi, yi] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [x - xi, y - yi];
    const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
    const [x1, y1] = [(xi + 1) % cells, (yi + 1) % cells];
    const a = hash(xi, yi, seed);
    const b = hash(xi, y1, seed);
    return (a + (hash(x1, yi, seed) - a) * u) * (1 - v) + (b + (hash(x1, y1, seed) - b) * u) * v;
  };
  const layered = async (seed: number, first: number) => {
    const out = new Float32Array(SIZE * SIZE);
    let [lo, hi] = [9, -9];
    for (let y = 0; y < SIZE; y++) {
      if (y % 16 === 0) await breathe();
      for (let x = 0; x < SIZE; x++) {
        let sum = 0;
        for (let o = 0, cells = first, amp = 0.5; o < 5; o++, cells *= 2, amp *= 0.55)
          sum += layer((x / SIZE) * cells, (y / SIZE) * cells, cells, seed + o) * amp;
        out[y * SIZE + x] = sum;
        lo = Math.min(lo, sum);
        hi = Math.max(hi, sum);
      }
    }
    return out.map((v) => (v - lo) / (hi - lo));
  };
  const height = await layered(3, 6);
  const wear = await layered(40, 4);
  await breathe();
  const data = new Uint8Array(SIZE * SIZE * 4);
  const at = (x: number, y: number) => height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  const byte = (v: number) => Math.min(255, Math.max(0, Math.round(v * 255)));
  for (let y = 0, i = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++, i++) {
      data[i * 4] = byte(height[i]);
      data[i * 4 + 1] = byte(0.62 * wear[i] + 0.38 * (1 - height[i])); // what sticks out is worn smooth
      data[i * 4 + 2] = byte(0.5 + (at(x - 1, y) - at(x + 1, y)) * 3);
      data[i * 4 + 3] = byte(0.5 + (at(x, y - 1) - at(x, y + 1)) * 3);
    }
  const map = new THREE.DataTexture(data, SIZE, SIZE);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

/**
 * Reads the surface map on whichever side of the world the surface faces.
 * It is never finer than a drawn pixel, so nothing flickers.
 */
export const SURFACE = /* glsl */ `
  uniform sampler2D uSurface; uniform vec4 uSurf; // size, bump, roughness, shine
  vec4 surfaceAt(vec3 at, vec3 facing, out vec3 slope){
    vec3 f = abs(facing); float lod = log2(max(vDist * uTexel * uSurf.x * ${SIZE}., 1.));
    bool up = f.y > max(f.x, f.z), side = f.x > f.z;
    vec4 m = textureLod(uSurface, (up ? at.xz : side ? at.zy : at.xy) * uSurf.x, lod);
    vec2 d = m.ba - .5;
    slope = up ? vec3(d.x, 0., d.y) : side ? vec3(0., d.y, d.x) : vec3(d.x, d.y, 0.);
    return m;
  }
`;

/**
 * Takes the place of three's own getShadow. First it asks how far away the thing
 * in the light is, by testing against depths well above the surface, then it
 * blurs by that much. Foliage keeps the short version, it hides the difference.
 */
export const softShadows = (short: boolean) => /* glsl */ `
  #define getShadow stockShadow
  #include <shadowmap_pars_fragment>
  #undef getShadow
  float getShadow(sampler2DShadow map, vec2 size, float strength, float bias, float radius, vec4 c){
    ${short ? 'return stockShadow(map, size, strength, bias, radius * .3, c);' : /* glsl */ `
    c.xyz /= c.w; c.z += bias;
    if (c.z > 1. || any(lessThan(c.xy, vec2(0.))) || any(greaterThan(c.xy, vec2(1.)))) return 1.;
    vec2 px = radius / size; float phi = interleavedGradientNoise(gl_FragCoord.xy) * PI2, high = 0., lit = 0.;
    for (int i = 0; i < 4; i++) {
      vec2 at = c.xy + vogelDiskSample(i, 4, phi) * px;
      high += 2. - textureLod(map, vec3(at, c.z - .005), 0.) - textureLod(map, vec3(at, c.z - .022), 0.);
    }
    px *= mix(.16, 1., high / 8.);
    for (int i = 0; i < 8; i++) lit += textureLod(map, vec3(c.xy + vogelDiskSample(i, 8, phi) * px, c.z), 0.);
    return mix(1., lit / 8., strength);`}
  }
`;

/** Needs dist(ivec2), the distance at a sample, and bayer(), 0..1 per drawn pixel. */
export const DEPTH_LIGHT = /* glsl */ `
  uniform vec2 uTan; uniform float uTexel, uHaze; uniform vec3 uEye; uniform mat4 uCam, uSunMat;
  uniform highp sampler2DShadow uSunMap; uniform vec4 uLamps[3];

  vec3 viewAt(ivec2 p){ return vec3((vec2(p) + .5) / uRes * 2. - 1., -1.) * vec3(uTan, 1.) * dist(p); }

  // how closed in a spot is: 0 open, 1 deep in a corner
  float occlusion(ivec2 mid, float d, int n){
    vec3 p = viewAt(mid);
    vec3 r = viewAt(mid + ivec2(n, 0)) - p, l = p - viewAt(mid - ivec2(n, 0));
    vec3 u = viewAt(mid + ivec2(0, n)) - p, b = p - viewAt(mid - ivec2(0, n));
    vec3 nor = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
    float reach = clamp(1.5 / (d * uTexel), 2.5, 16.) * float(n), sum = 0.;
    for (int i = 0; i < 14; i++) {
      float k = (float(i) + .5) / 14., a = float(i) * 2.4;
      vec3 v = viewAt(mid + ivec2(vec2(cos(a), sin(a)) * k * reach)) - p;
      float far = dot(v, v);
      sum += max(0., dot(v, nor) - .012 * d - .03) / (far + .08) * (1. - smoothstep(2., 9., far));
    }
    return clamp(sum * .17 - .12, 0., 1.);
  }

  // sunlight hanging in the air, where the trees let it through. Out in the open
  // everything is lit and there is nothing to see, so it is left out
  float shafts(vec3 ray, float d){
    float end = min(d, 46.), jump = end / 24., t = jump * .5, lit = 0., mist = 0.;
    for (int i = 0; i < 24; i++, t += jump) {
      vec3 p = uEye + ray * t; vec4 c = uSunMat * vec4(p, 1.);
      float on = textureLod(uSunMap, vec3(c.xy, c.z - .002), 0.);
      lit += on; mist += on * n3(vec3(p.x * .2 + uTime * .06, p.y * .3, p.z * .2));
    }
    lit /= 24.; mist /= 24.;
    return smoothstep(.18, .6, lit) * (1. - smoothstep(.6, .95, lit)) * (.4 + 1.2 * mist / max(lit, .01)) * (1. - exp(-end * .06));
  }

  // the air around a lamp, added up along the line of sight
  float halo(vec3 ray, float d){
    float len = length(ray), sum = 0.; vec3 dir = ray / len;
    for (int i = 0; i < 3; i++) {
      vec3 o = uEye - uLamps[i].xyz; float b = dot(o, dir), h = sqrt(max(.6, dot(o, o) - b * b));
      float reach = uLamps[i].w;
      sum += (atan((b + d * len) / h) - atan(b / h)) / h * reach * (i == 0 ? .022 : .045) * (1. - smoothstep(.1, i == 0 ? .6 : 1.1, h / reach));
    }
    return sum;
  }
`;
