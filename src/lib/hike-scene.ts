/**
 * The hike: a small 3D world, and the walk through it.
 *
 * Two brothers walk a mountain trail through a forest, past an Orthodox
 * monastery and up to a ridge, where one lit window waits in the valley below.
 *
 * This file has the terrain, the plants, the buildings, the camera and the time
 * of day. How it is drawn (colours, sky, surfaces, the two hikers and the pass
 * that turns it into pixel art) comes in as a style, see hike-pixel.ts.
 *
 * Light follows the real sun over Novi Sad. Loaded lazily by HikeScene.astro.
 */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { roam, type Dog } from './hike-dog';
import { SURFACE, softShadows, surfaceMap } from './hike-light';

export interface HikeOptions {
  /** scroll: the page drives the walk. loop: the walk plays by itself. */
  mode: 'scroll' | 'loop';
  /** how the world is drawn, see hike-pixel.ts */
  style: HikeStyle;
  /** draw one still frame */
  still?: boolean;
  /** solar hour 0..24, overrides the real sun (review only) */
  hour?: number;
  /** fixed walk position 0..1 (review only) */
  at?: number;
  /** stops the building when the page is left before it is done */
  signal?: AbortSignal;
}

/** Building blocks a style can use to add its own things to the world. */
export interface Kit {
  add(geo: THREE.BufferGeometry, mat: THREE.Material, parent?: THREE.Object3D, cast?: boolean): THREE.Mesh;
  material(ramp: Ramp, kind?: Kind, flat?: boolean, card?: THREE.Texture): THREE.Material;
  clump(sx: number, sy: number, sz: number, x: number, y: number, z: number, n: number, size: number): THREE.BufferGeometry;
  /** mirrored: can be seen in the lake */
  scatter(parts: [THREE.BufferGeometry, THREE.Material][], spots: Spot[], cast?: boolean, mirrored?: boolean): void;
  place(n: number, min: number, max: number, sMin: number, sMax: number, steep: number, zMin?: number): Spot[];
  height(x: number, z: number): number;
  /** hands the page back to the browser if it has been held for a while */
  breathe(): Promise<void>;
  /** the monastery's own space: church door at 0, 0, 6.5 */
  monastery: THREE.Group;
  leaves: THREE.Texture;
  needles: THREE.Texture;
  rnd(): number;
}

/** Someone who can walk: the legs and arms swing, the group follows the trail. */
export interface Walker {
  g: THREE.Group;
  legs: { hip: THREE.Object3D; knee: THREE.Object3D }[];
  arms: THREE.Object3D[];
}

/** How the world is drawn, see hike-pixel.ts. */
export interface HikeStyle {
  pixel(width: number): number; // css px per drawn pixel, for a canvas this wide
  samples: number; // scene samples per drawn pixel, each way
  fps: number;
  ramps: Record<Ramp, readonly string[]>;
  lights: { night: Light; dawn: Light; day: Light; dusk: Light };
  /** GLSL every material gets, with uTexel (world size of a drawn pixel at distance 1) */
  common: string;
  /** GLSL per surface: how it breaks up its light, before it is snapped to five colours */
  kinds: Record<Kind, string>;
  /** how rough each material is, by ramp for 'plain' and by kind for the rest */
  surfaces: Partial<Record<Kind | Ramp, Surface>>;
  sky: string;
  post: string;
  build(kit: Kit): Promise<void>;
  hikers(kit: Kit): [Walker, Walker];
  dog(kit: Kit): Dog;
  /** true where nothing may grow */
  clear(x: number, z: number): boolean;
}

export interface Hike {
  setProgress(p: number): void;
  setVisible(v: boolean): void;
  dispose(): void;
}

const SLICE = 6; // ms of building before the page gets a turn
const TRAIL = 198; // length of the walk, world units
const RIDGE = -201; // z where the mountain ends
export const WATER = -1.7; // height of the lake
const MIRRORED = 1; // layer of everything the lake can reflect
const LOOP_SPEED = 1.9; // units/sec when the walk plays by itself
const LOOP_START = 0.36;
const LOOP_REST = 9; // sec spent on the ridge before starting over
const STILL_AT = 0.47; // the monastery view, used for reduced motion

/* ---- colour and light --------------------------------------------------- */

/** what a material is made of. A style gives each one five colours, shade to light */
export type Ramp =
  | 'grass' | 'path' | 'rock' | 'pine' | 'bush' | 'bark' | 'wall' | 'roof'
  | 'lead' | 'wood' | 'dark' | 'gold' | 'skin' | 'red' | 'teal' | 'cream' | 'fur';

export interface Light {
  sky: [string, string, string, string]; // horizon to zenith
  cloud: [string, string, string]; // shade, body, light
  fog: string;
  hill: string; // far mountains
  tint: string; // multiplies every material
  sun: number;
  night: number;
  grade: Grade;
}

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** Sunrise and sunset over Novi Sad today, in solar hours (noon is 12). */
function lightNow({ night, dawn, day: noon, dusk }: HikeStyle['lights'], override?: number): { a: Light; b: Light; k: number } {
  const now = new Date();
  const day = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5;
  const dec = -0.4091 * Math.cos((2 * Math.PI * (day + 10)) / 365);
  const half = (Math.acos(-Math.tan(0.7899) * Math.tan(dec)) * 12) / Math.PI;
  const utc = now.getUTCHours() + now.getUTCMinutes() / 60;
  const h = override ?? (utc + 19.85 / 15) % 24;
  const keys: [number, Light][] = [
    [0, night], [12 - half - 1, night], [12 - half, dawn], [12 - half + 1.5, noon],
    [12 + half - 1.5, noon], [12 + half, dusk], [12 + half + 1, night], [24.01, night],
  ];
  let i = 0;
  while (i < keys.length - 2 && h > keys[i + 1][0]) i++;
  const k = (h - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
  return { a: keys[i][1], b: keys[i + 1][1], k: Math.min(1, Math.max(0, k)) };
}

/** size: how often the surface map repeats per unit. The rest go from 0 to 1. */
export interface Surface {
  size: number;
  bump: number;
  rough: number;
  shine: number;
}

/** The last touch on the picture, per time of day. */
export interface Grade {
  shade: string; // what the darks lean towards, #808080 is nothing
  light: string; // and the lights
  punch: number; // contrast
  colour: number; // saturation, 1 is as drawn
  haze: number; // how clearly the light shafts show
}

export type Spot = { x: number; z: number; y: number; s: number; r: number };

/* ---- terrain ----------------------------------------------------------- */

export const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const noise = (x: number, y: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(0, 1, x - xi);
  const v = smooth(0, 1, y - yi);
  return mix(
    mix(hash(xi, yi), hash(xi + 1, yi), u),
    mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u),
    v,
  );
};
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const pathX = (z: number) => 7 * Math.sin(z * 0.045) + 2.5 * Math.sin(z * 0.11 + 1.3);
const pathY = (z: number) => 24 * smooth(10, -200, z) + 0.5 * Math.sin(z * 0.17);

const MON_Z = -126;
export const MONASTERY = { x: pathX(MON_Z) + 17, z: MON_Z };
const terrace = (z: number) => smooth(-88, -102, z) * (1 - smooth(-148, -164, z));

function valley(x: number, z: number) {
  const far = smooth(35, 90, Math.abs(x - 4));
  return -3 + 2.5 * noise(x * 0.05, z * 0.05) + far * 24 * noise(x * 0.03 + 9, z * 0.03);
}

/** the hills on the open left side of the trail */
const lowland = (x: number, z: number, ad: number) =>
  -2 + 26 * noise(x * 0.024 + 3, z * 0.024) * smooth(30, 75, ad) + 3 * noise(x * 0.09, z * 0.09);

function height(x: number, z: number) {
  const d = x - pathX(z);
  const ad = Math.abs(d);
  let h = pathY(z);
  const court = d > 0 ? terrace(z) * (1 - smooth(34, 42, d)) : 0;
  const wall = 1 - smooth(-168, -196, z); // walls fall away before the ridge
  h += (noise(x * 0.14, z * 0.14) * 2.6 - 0.5) * smooth(1.8, 8, ad) * (1 - court) * mix(0.25, 1, wall);
  h += 0.9 * court * smooth(2, 6, ad);
  const crag = noise(x * 0.22, z * 0.22) * 7 + noise(x * 0.6, z * 0.6) * 2;
  if (d < 0) {
    const at = 12 + 8 * noise(z * 0.06, 3) + 3.5 * Math.abs(noise(z * 0.24, 11) * 2 - 1);
    const tall = 12 + 30 * noise(z * 0.05, 7);
    const view = smooth(-50, -74, z); // the cliffs give way once the forest ends
    h += smooth(at, at + 7, ad) * (tall + crag) * wall * (1 - view);
    h = mix(h, lowland(x, z, ad) + crag * 0.2, view * smooth(7 + 3 * noise(z * 0.2, 4), 24, ad));
  } else {
    const at = mix(13 + 9 * noise(z * 0.06, 21) + 3.5 * Math.abs(noise(z * 0.24, 13) * 2 - 1), 42, terrace(z));
    const tall = 8 + 26 * noise(z * 0.05, 31);
    h += smooth(at, at + 8, ad) * (tall + crag) * wall;
  }
  const drop = smooth(RIDGE, RIDGE - 30, z + (noise(x * 0.2, 5) - 0.5) * 5);
  return mix(h, valley(x, z), drop);
}

export const HOME = { x: pathX(-200) + 21, z: -268 };

/* ---- shaders ----------------------------------------------------------- */

export const GLSL_COMMON = /* glsl */ `
  float h13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  // cracked blocks: x is the distance to the nearest crack, y a random tone per block
  vec2 blocks(vec2 p){
    vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      float r = h13(vec3(i + g, 4.));
      vec2 o = g + vec2(r, h13(vec3(i + g, 9.))) - f;
      float d = max(abs(o.x), abs(o.y)) * .6 + length(o) * .4;
      if (d < a) { b = a; a = d; id = r; } else if (d < b) b = d;
    }
    return vec2(b - a, id);
  }
`;

export type Kind = 'plain' | 'terrain' | 'leaf' | 'blade' | 'flower' | 'bark' | 'rock' | 'plaster' | 'roof' | 'glow' | 'window';

/* ---- painted cards ------------------------------------------------------ */

function painted(size: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, seed: number) {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const c = el.getContext('2d')!;
  draw(c, random(seed));
  const t = new THREE.CanvasTexture(el);
  t.anisotropy = 4;
  return t;
}
const dab = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a: number) => {
  c.beginPath();
  c.ellipse(x, y, w, h, a, 0, 6.2832);
  c.fill();
};

/** a spray of leaves, solid in the middle and ragged at the edge */
const leafCard = (long: number) =>
  painted(128, (c, r) => {
    c.fillStyle = '#fff';
    dab(c, 64, 64, 22, 18, 0);
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.2832;
      const d = 14 + r() ** 0.7 * 40;
      dab(c, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.86, long * (0.7 + r() * 0.6), 2.6 + r() * 2, a + (r() - 0.5) * 1.6);
    }
  }, long);

/** a handful of blooms on stems */
const flowerCard = (petal: string, heart: string, count: number, size: number) =>
  painted(128, (c, r) => {
    for (let i = 0; i < count; i++) {
      const x = 16 + r() * 96;
      const y = 18 + r() * 62;
      c.strokeStyle = '#4b5f2a';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x, 100, 64 + (x - 64) * 0.6, 128);
      c.stroke();
      c.fillStyle = petal;
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * 6.2832 + r();
        dab(c, x + Math.cos(a) * size * 0.62, y + Math.sin(a) * size * 0.45, size * 0.5, size * 0.27, a);
      }
      c.fillStyle = heart;
      dab(c, x, y, size * 0.3, size * 0.24, 0);
    }
  }, count);

/* ---- the scene --------------------------------------------------------- */

/** Builds the world in slices of a few ms, so the page keeps scrolling meanwhile. */
export async function createHike(canvas: HTMLCanvasElement, opts: HikeOptions): Promise<Hike> {
  const { style } = opts;
  const homeY = height(HOME.x, HOME.z);
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;

  let relightTimer = 0;
  let slice = performance.now();
  const breathe = async () => {
    if (performance.now() - slice > SLICE) await new Promise((r) => setTimeout(r));
    if (opts.signal?.aborted) {
      clearInterval(relightTimer);
      renderer.dispose();
      renderer.forceContextLoss();
      throw new Error('left the page');
    }
    slice = performance.now();
  };
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 1, 0.3, 1500);
  const rnd = random(11);

  // shared by every material
  const U = {
    uFog: { value: new THREE.Vector3() },
    uHill: { value: new THREE.Vector3() },
    uTint: { value: new THREE.Vector3() },
    uNight: { value: 0 },
    uTime: { value: 0 },
    uTexel: { value: 0.001 },
    uDog: { value: new THREE.Vector2(0, 99) },
    uSamples: { value: style.samples },
    uSurface: { value: null as THREE.Texture | null },
    uMirror: { value: null as THREE.Texture | null },
    uMirrorMat: { value: new THREE.Matrix4() },
    uMirrorOn: { value: 0 },
    // xyz and reach: the hikers' torches, the monastery, home
    uLamps: { value: [new THREE.Vector4(0, 0, 0, 7), new THREE.Vector4(), new THREE.Vector4()] },
  };
  const surface = await surfaceMap(breathe);
  U.uSurface.value = surface;
  const rampOf = (name: Ramp) => style.ramps[name].map(rgb);

  const cards = {
    needles: leafCard(9),
    leaves: leafCard(5),
    daisies: flowerCard('#dbe8c4', '#c6b883', 7, 13),
    berries: flowerCard('#8c2a22', '#5c1e17', 9, 9),
  };
  const materials: THREE.Material[] = [];
  const material = (ramp: Ramp, kind: Kind = 'plain', flat = false, card?: THREE.Texture) => {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: flat });
    if (card) Object.assign(m, { map: card, alphaTest: 0.4, side: THREE.DoubleSide });
    if (kind === 'blade') m.side = THREE.DoubleSide;
    const cloth = card || kind === 'blade';
    const surf = cloth ? undefined : style.surfaces[kind === 'plain' ? ramp : kind];
    m.customProgramCacheKey = () => `hike-${kind}-${!!card}-${!!surf}`;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, { uRamp: { value: rampOf(ramp) } });
      if (surf) s.uniforms.uSurf = { value: new THREE.Vector4(surf.size, surf.bump, surf.rough, surf.shine) };
      if (kind === 'terrain') Object.assign(s.uniforms, { uPath: { value: rampOf('path') }, uRock: { value: rampOf('rock') } });
      if (kind === 'rock') s.uniforms.uMoss = { value: rampOf('grass') };
      const terrain = kind === 'terrain';
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWP, vLP; varying float vDist, vTip; uniform float uTime; uniform vec2 uDog;
          ${terrain ? 'attribute float aPath; varying float vPath; varying vec3 vWN;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vTip = position.y; vLP = position;
          ${kind === 'blade' || kind === 'flower' ? 'transformed.x += sin(uTime * 1.4 + instanceMatrix[3].x * .6 + instanceMatrix[3].z * .4) * .09 * position.y;' : ''}
          ${
            // the grass gives way around the dog, further on the side we look from
            kind === 'blade' || kind === 'flower' ? 'vec2 near = instanceMatrix[3].xz - uDog; near.y *= near.y > 0. ? .55 : 1.; transformed.y *= mix(.22, 1., smoothstep(.45, 1.15, length(near)));' : ''
          }
          ${kind === 'leaf' ? 'transformed.x += sin(uTime * .8 + position.y * .5 + position.z) * .035;' : ''}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 wp4 = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            wp4 = instanceMatrix * wp4;
          #endif
          vWP = (modelMatrix * wp4).xyz; vDist = -mvPosition.z;
          ${terrain ? 'vPath = aPath; vWN = normal;' : ''}`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWP, vLP; varying float vDist, vTip;
          ${kind === 'rock' ? 'uniform vec3 uMoss[5];' : ''}
          uniform vec3 uRamp[5], uFog, uTint; uniform float uNight; uniform vec4 uLamps[3];
          ${terrain ? 'varying float vPath; varying vec3 vWN; uniform vec3 uPath[5], uRock[5]; uniform sampler2D uMirror; uniform mat4 uMirrorMat; uniform float uMirrorOn, uTime;' : ''}
          ${GLSL_COMMON}${style.common}${surf ? SURFACE : ''}`)
        .replace('#include <shadowmap_pars_fragment>', softShadows(!!cloth))
        // cards are lit by the shape they belong to, not by their own facing
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          ${cloth ? 'normal = normalize(vNormal);' : ''}
          float rough = 1., pit = .5;
          ${
            surf
              ? /* glsl */ `{
            // things that move carry their surface with them
            vec3 slope; vec4 sm = surfaceAt(${kind === 'plain' ? 'vLP' : kind === 'bark' ? 'vWP * vec3(1., .3, 1.)' : 'vWP'}, inverseTransformDirection(normal, viewMatrix), slope);
            rough = clamp(uSurf.z + (sm.g - .5) * .9, .08, 1.); pit = sm.r;
            normal = normalize(normal + (viewMatrix * vec4(slope, 0.)).xyz * uSurf.y);
          }`
              : ''
          }`)
        .replace('#include <opaque_fragment>', /* glsl */ `
          float l = outgoingLight.r;
          vec3 r0 = uRamp[0], r1 = uRamp[1], r2 = uRamp[2], r3 = uRamp[3], r4 = uRamp[4];
          vec3 special = vec3(0.); float isSpecial = 0., edge = 0.;
          ${style.kinds[kind]}
          ${
            surf
              ? /* glsl */ `
          // smooth patches catch the light, rough ones spread it until it is gone
          float gloss = pow(max(0., dot(normal, normalize(directionalLights[0].direction + normalize(vViewPosition)))), exp2(1. + 6. * (1. - rough)));
          l += gloss * (1. - rough) * uSurf.w * smoothstep(.12, .5, reflectedLight.directDiffuse.r) + (pit - .5) * .12;`
              : ''
          }
          float lamp = 0.;
          for (int i = 0; i < 3; i++)
            lamp = max(lamp, 1. - smoothstep(.1, 1., distance(vWP, uLamps[i].xyz) / uLamps[i].w));
          lamp = floor(lamp * 6. + (n3(vWP * 2.2) - .5) * 1.4 + .5) / 6. * uNight;
          float q = clamp(l + lamp * .25, 0., .999) * 4.;
          float s = step(.5 + (bayer() - .5) * .3, fract(q));
          vec3 col = q < 1. ? mix(r0, r1, s) : q < 2. ? mix(r1, r2, s) : q < 3. ? mix(r2, r3, s) : mix(r3, r4, s);
          if (isSpecial > .5) col = special;
          ${kind === 'flower' ? 'col = diffuseColor.rgb * mix(vec3(.55, .58, .42), vec3(1.), step(.42, l));' : ''}
          ${
            kind === 'glow'
              ? 'col = mix(vec3(1., .8, .42), vec3(1., .87, .52), uNight);'
              : kind === 'window'
                ? 'col = mix(vec3(.17, .2, .14) * uTint, vec3(1., .8, .45), step(.3, uNight));'
              : 'col *= mix(uTint, vec3(1.12, .92, .66), lamp);'
          }
          float f = 1. - exp(-max(0., vDist - 34.) * .0052);
          f = floor(f * 9. + .5 + (n3(vWP * .4) - .5) * .9) / 9.;
          col = mix(col, uFog, clamp(f, 0., 1.) * ${kind === 'glow' ? '.1' : '.94'});
          gl_FragColor = vec4(col, edge * .5); // the last pass may light or darken edges marked here`);
    };
    materials.push(m);
    return m;
  };

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = scene, cast = true) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  /* ground */
  const groundMat = material('grass', 'terrain');
  {
    const cols = 170;
    const rows = 330;
    const geo = new THREE.PlaneGeometry(1, 1, cols, rows);
    const pos = geo.attributes.position;
    const path = new Float32Array(pos.count);
    for (let j = 0, i = 0; j <= rows; j++) {
      await breathe();
      const z = -304 + (j / rows) * 330; // far to near, so faces point up
      for (let c = 0; c <= cols; c++, i++) {
        const u = (c / cols) * 2 - 1;
        // finer near the trail, coarser out on the walls
        const x = pathX(Math.max(z, RIDGE)) + Math.sign(u) * (Math.abs(u) * 34 + Math.abs(u) ** 3 * 76);
        pos.setXYZ(i, x, height(x, z), z);
        path[i] = x - pathX(z);
      }
    }
    await breathe();
    geo.setAttribute('aPath', new THREE.BufferAttribute(path, 1));
    geo.computeVertexNormals();
    await breathe();
    add(geo, groundMat).layers.enable(MIRRORED);

    const plain = new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2).translate(0, -3.4, -900);
    plain.setAttribute('aPath', new THREE.BufferAttribute(new Float32Array(4).fill(99), 1));
    add(plain, groundMat, scene, false).layers.enable(MIRRORED);
  }

  /* a clump of foliage: leaf cards on a flattened ball, lit as that ball */
  const clump = (sx: number, sy: number, sz: number, x: number, y: number, z: number, n: number, size: number) => {
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const [q, a, b, v, dir] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < n; i++) {
      const up = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - up * up);
      const t = i * 2.39996 + rnd();
      dir.set(Math.cos(t) * r, up, Math.sin(t) * r);
      const k = 0.62 + rnd() * 0.42;
      const [cx, cy, cz] = [x + dir.x * k * sx, y + dir.y * k * sy, z + dir.z * k * sz];
      // cards face roughly outwards, with some tumble
      v.set(dir.x + rnd() - 0.5, dir.y + (rnd() - 0.5) * 0.8, dir.z + rnd() - 0.5).normalize();
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v);
      const h = size * (0.75 + rnd() * 0.6);
      const roll = rnd() * 6.28;
      a.set(Math.cos(roll) * h, Math.sin(roll) * h, 0).applyQuaternion(q);
      b.set(-Math.sin(roll) * h, Math.cos(roll) * h, 0).applyQuaternion(q);
      const c = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      for (const [i1, i2] of c) {
        pos.push(cx + a.x * i1 + b.x * i2, cy + (a.y * i1 + b.y * i2) * 0.8, cz + a.z * i1 + b.z * i2);
        nor.push(dir.x * 0.8, dir.y + 0.12, dir.z * 0.8);
        uv.push(i1 * 0.5 + 0.5, i2 * 0.5 + 0.5);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };

  /* a boulder: a ball cut by random planes, so it has real faces */
  const boulder = (sx: number, sy: number, sz: number, seed: number) => {
    const r = random(seed);
    const cuts = Array.from({ length: 15 }, () => {
      const n = new THREE.Vector3(r() - 0.5, (r() - 0.4) * 0.9, r() - 0.5).normalize();
      return { n, c: 0.62 + r() * 0.26 };
    });
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 9);
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    g = mergeVertices(g, 1e-3);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      let k = 1;
      for (const { n, c } of cuts) {
        const d = v.dot(n);
        if (d > 0) k = Math.min(k, c / d);
      }
      p.setXYZ(i, v.x * k * sx, v.y * k * sy, v.z * k * sz);
    }
    g.computeVertexNormals();
    return g;
  };

  const dummy = new THREE.Object3D();
  const scatter = (parts: [THREE.BufferGeometry, THREE.Material][], spots: Spot[], cast = true, mirrored = false) => {
    for (const [geo, mat] of parts) {
      const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
      spots.forEach((s, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.r, 0);
        dummy.scale.setScalar(s.s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      if (mirrored) mesh.layers.enable(MIRRORED);
      scene.add(mesh);
    }
  };
  const inCourt = (d: number, z: number) => d > 2 && d < 38 && terrace(z) > 0.05;
  const slope = (x: number, z: number) =>
    Math.hypot(height(x + 0.6, z) - height(x - 0.6, z), height(x, z + 0.6) - height(x, z - 0.6)) / 1.2;
  const place = (n: number, min: number, max: number, sMin: number, sMax: number, steep: number, zMin = -196) => {
    const out: Spot[] = [];
    for (let tries = 0; out.length < n && tries < n * 30; tries++) {
      const z = mix(14, zMin, rnd());
      const d = (rnd() < 0.5 ? -1 : 1) * mix(min, max, rnd() ** 1.3);
      const x = pathX(z) + d;
      if (inCourt(d, z) || slope(x, z) > steep) continue;
      // keep the ridge open so the valley can be seen
      if (z < -172 && Math.abs(d) < 15) continue;
      // and the monastery
      if (sMax > 1.2 && z < -78 && z > -124 && d > -9.5 && d < 12) continue;
      if (sMax > 1 && steep < 1.2 && ((z < -70 && z > -152 && d < 12) || z < -176)) continue; // its view is wider
      out.push({ x, z, y: height(x, z) - 0.15, s: mix(sMin, sMax, rnd()), r: rnd() * 6.28 });
    }
    return out;
  };

  /* Scots pines: bare rusty trunk, flat clumps of needles near the top */
  const barkMat = material('bark', 'bark');
  const pineMat = material('pine', 'leaf', false, cards.needles);
  const limb = (len: number, r: number, lean: number, turn: number, x: number, y: number, z: number) =>
    new THREE.CylinderGeometry(r * 0.45, r, len, 5).translate(0, len / 2, 0).rotateZ(-lean).rotateY(-turn).translate(x, y, z);
  for (let v = 0; v < 4; v++) {
    await breathe();
    const tall = 12 + v * 2;
    const bend = (y: number) => Math.sin((y / tall) * 2.6 + v) * 0.35;
    const trunk = new THREE.CylinderGeometry(0.13, 0.4, tall, 9, 14).translate(0, tall / 2, 0);
    const tp = trunk.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i);
      const flare = 1 + 0.7 * Math.exp(-y * 1.6);
      tp.setXYZ(i, tp.getX(i) * flare + bend(y) - bend(0), y, tp.getZ(i) * flare);
    }
    trunk.computeVertexNormals();
    const wood: THREE.BufferGeometry[] = [trunk];
    const leaves: THREE.BufferGeometry[] = [];
    const count = 11 + v;
    for (let i = 0; i < count; i++) {
      const up = i / (count - 1);
      const a = i * 2.4 + v * 1.3;
      const reach = mix(2.9, 0.15, up ** 1.5) * (0.75 + rnd() * 0.5);
      const y = mix(tall * 0.42, tall * 1.01, up);
      const size = mix(1.55, 1.05, up) * (0.8 + rnd() * 0.45);
      const cx = bend(y) - bend(0);
      leaves.push(clump(size * 1.15, size * 0.42, size * 1.15, cx + Math.cos(a) * reach, y, Math.sin(a) * reach, 26, 0.62));
      wood.push(limb(reach + 0.1, 0.085, 1.3, a, cx, y - reach * 0.27 - 0.15, 0));
    }
    // dead snags under the crown
    for (let i = 0; i < 4; i++) wood.push(limb(0.7 + rnd(), 0.05, 1.45, rnd() * 6, bend(tall * 0.3) - bend(0), tall * (0.22 + i * 0.05), 0));
    await breathe();
    const spots = place(22, 5, 27, 0.75, 1.25, 1.1);
    if (v === 1 && !style) {
      // a few giants close to the trail, to frame the view
      for (const [z, d] of [[-14, 6.4], [-44, -6.6], [-88, 7.6], [-152, -6.8]])
        spots.push({ x: pathX(z) + d, z, y: height(pathX(z) + d, z) - 0.6, s: 2.7, r: z });
    }
    if (v === 0) {
      // smaller trees down in the valley and behind the monastery
      for (let i = 0; i < 130; i++) {
        const x = HOME.x + (rnd() - 0.5) * 130;
        const z = mix(-244, -302, rnd());
        if (Math.hypot(x - HOME.x, (z - HOME.z) * 0.6) < 14 || (Math.abs(x - HOME.x) < 7 && z > HOME.z)) continue;
        if (style.clear(x, z)) continue;
        spots.push({ x, z, y: height(x, z) - 0.2, s: mix(0.35, 0.65, rnd()), r: rnd() * 6 });
      }
      for (let i = 0; i < 18; i++) {
        const z = mix(-104, -150, i / 17);
        const x = pathX(z) + 30 + rnd() * 6;
        spots.push({ x, z, y: height(x, z) - 0.2, s: mix(0.8, 1.2, rnd()), r: rnd() * 6 });
      }
    }
    await breathe();
    scatter([[mergeGeometries(wood.map((g) => g.toNonIndexed())), barkMat], [mergeGeometries(leaves), pineMat]], spots, true, v === 0);
  }

  /* undergrowth and boulders */
  const rocks: { x: number; z: number; r: number }[] = []; // the dog goes around these
  const bushMat = material('bush', 'leaf', false, cards.leaves);
  for (let v = 0; v < 2; v++) {
    await breathe();
    scatter(
      [[mergeGeometries([clump(1, 0.75, 1, 0, 0.45, 0, 34, 0.42), clump(0.75, 0.6, 0.75, 0.95, 0.35, 0.3, 24, 0.38), clump(0.6, 0.5, 0.6, -0.8, 0.28, 0.45, 20, 0.36)]), bushMat]],
      place(130, 2.7, 20, 0.4, 1.2, 1.4),
    );
  }
  const rockMat = material('rock', 'rock');
  for (let v = 0; v < 3; v++) {
    await breathe();
    const small = place(44, 2.6, 16, 0.2, 1.3, 2, -200);
    small.forEach((s) => rocks.push({ x: s.x, z: s.z, r: s.s * 1.2 }));
    scatter([[boulder(1.3, 0.85, 1, 3 + v * 9), rockMat]], small);
    await breathe();
    scatter([[boulder(1.5, 1.15, 1.25, 40 + v * 7), rockMat]], place(12, 6, 13, 1.5, 2.8, 1.4));
  }

  /* grass in tufts, thicker near the trail, and flowers in drifts */
  {
    const blades: number[] = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      const [x, z] = [Math.cos(a) * 0.16 * (i / 6), Math.sin(a) * 0.16 * (i / 6)];
      const lean = 0.1 + rnd() * 0.24;
      const tall = 0.26 + rnd() * 0.3;
      blades.push(x - 0.032, -0.05, z, x + 0.032, -0.05, z, x + Math.cos(a) * lean, tall, z + Math.sin(a) * lean);
    }
    const tuft = new THREE.BufferGeometry();
    tuft.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
    tuft.setAttribute('normal', new THREE.Float32BufferAttribute(blades.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const tufts: Spot[] = [];
    const blooms: Spot[][] = [[], []];
    for (let i = 0; i < 14000; i++) {
      if (i % 500 === 0) await breathe();
      const z = mix(20, RIDGE - 1, rnd());
      const side = rnd() < 0.5 ? -1 : 1;
      const d = side * (1.35 + rnd() ** 1.5 * 15);
      const x = pathX(z) + d;
      if (style.clear(x, z)) continue;
      const y = height(x, z);
      if (Math.abs(height(x + side * 0.7, z) - y) > 0.75) continue;
      const spot = { x, z, y, s: mix(0.7, 1.5, rnd()) * 1.7, r: rnd() * 6.28 };
      const drift = noise(x * 0.13 + 40, z * 0.13);
      if (drift > 0.55 && rnd() < 0.13) {
        const kind = noise(x * 0.07 + 5, z * 0.07 + 80);
        blooms[kind > 0.45 ? 1 : 0].push({ ...spot, s: mix(0.45, 0.85, rnd()), r: (rnd() - 0.5) * 0.9 });
      } else tufts.push(spot);
    }
    await breathe();
    scatter([[tuft, material('grass', 'blade')]], tufts, false);
    const bloom = new THREE.PlaneGeometry(1.3, 1).translate(0, 0.42, 0).rotateX(-0.35);
    const n = bloom.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    [cards.daisies, cards.berries].forEach((card, i) =>
      scatter([[bloom, material('grass', 'flower', false, card)]], blooms[i], false),
    );
  }

  /* fence, on the monastery side of the trail */
  await breathe();
  {
    const parts: THREE.BufferGeometry[] = [];
    const step = 2.4;
    for (let z = -76; z > -160; z -= step) {
      if (z < -110.5 && z > -117) continue; // the footpath to the church
      const [x, x2] = [pathX(z) + 2.6, pathX(z - step) + 2.6];
      const [y, y2] = [height(x, z), height(x2, z - step)];
      parts.push(new THREE.BoxGeometry(0.2, 1.3, 0.2).translate(x, y + 0.5, z));
      const len = Math.hypot(x2 - x, y2 - y, step);
      for (const up of [0.5, 0.95]) {
        const rail = new THREE.BoxGeometry(0.1, 0.13, len);
        dummy.position.set((x + x2) / 2, (y + y2) / 2 + up, z - step / 2);
        dummy.scale.setScalar(1);
        dummy.lookAt(x2, y2 + up, z - step);
        dummy.updateMatrix();
        parts.push(rail.applyMatrix4(dummy.matrix));
      }
    }
    add(mergeGeometries(parts), material('wood'));
  }

  /* gable roof, ridge along z */
  const gable = (w: number, h: number, len: number) => {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    return new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2);
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  // boxes are indexed, extrusions are not: level them before merging
  const join = (parts: THREE.BufferGeometry[]) =>
    mergeGeometries(parts.map((p) => {
      const g = p.index ? p.toNonIndexed() : p;
      return g;
    }));

  const wallMat = material('wall', 'plaster');
  const roofMat = material('roof', 'roof');
  const leadMat = material('lead');
  const darkMat = material('dark');
  const goldMat = material('gold');
  const glowMat = material('gold', 'glow');
  const windowMat = material('gold', 'window');

  /* the monastery: white church with a dome, bell tower, lodgings */
  await breathe();
  const monastery = new THREE.Group();
  {
    const g = monastery;
    g.position.set(MONASTERY.x, height(MONASTERY.x, MONASTERY.z) - 0.2, MONASTERY.z);
    g.rotation.y = -0.5;
    scene.add(g);
    const cross = (x: number, y: number, z: number, s = 1) => [
      box(0.16 * s, 1.5 * s, 0.16 * s, x, y, z), box(0.85 * s, 0.16 * s, 0.16 * s, x, y + 0.85 * s, z),
    ];
    const cyl = (r: number, h: number, x: number, y: number, z: number, n = 12) =>
      new THREE.CylinderGeometry(r, r, h, n).translate(x, y + h / 2, z);
    const dome = (r: number, x: number, y: number, z: number, tall = 0.95) =>
      new THREE.SphereGeometry(r, 14, 7, 0, 6.2832, 0, 1.5708).scale(1, tall, 1).translate(x, y, z);

    const walls = [
      box(6.4, 6, 13, 0, 0, 0), // nave
      box(9.6, 5.4, 5, 0, 0, -1), // transept
      cyl(2.6, 5, 0, 0, -6.6), // apse
      box(4.6, 2, 4.6, 0, 7.2, -1), cyl(1.95, 3.6, 0, 8.6, -1, 10), // drum
      box(3.8, 11, 3.8, -8.2, 0, 8), // bell tower
      box(3.2, 3, 3.2, -8.2, 11.4, 8),
      box(6, 5, 17, 13, 0, 3), // lodgings
    ];
    const roofs = [
      gable(7.4, 2.4, 13.8).translate(0, 6, 0),
      gable(5.8, 2, 10.4).rotateY(Math.PI / 2).translate(0, 5.4, -1),
      new THREE.ConeGeometry(3, 1.7, 12).translate(0, 5.8, -6.6),
      gable(7.4, 2.8, 18).translate(13, 5, 3),
      box(4.3, 0.45, 4.3, -8.2, 11, 8),
    ];
    const lead = [dome(2.35, 0, 12.1, -1), dome(2.15, -8.2, 14.3, 8, 1.25), box(4.9, 0.4, 4.9, 0, 9, -1)];
    const holes = [
      box(1.5, 2.6, 0.2, 0, 0, 6.5), cyl(0.75, 0.2, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 2.6, 6.45),
      ...[-1, 1].map((k) => box(1, 1.9, 3.4, -8.2 + k * 0.72, 11.8, 8)),
      ...[-1, 1].map((k) => box(3.4, 1.9, 1, -8.2, 11.8, 8 + k * 0.72)),
    ];
    const lit = [
      ...[0, 1, 2, 3, 4].map((i) => box(0.42, 1.9, 0.42, Math.cos(i * 1.257 + 0.3) * 1.86, 9.5, -1 + Math.sin(i * 1.257 + 0.3) * 1.86)),
      ...[3.4, -4.8].flatMap((z) => [-1, 1].map((k) => box(0.14, 2, 0.6, k * 3.2, 2.4, z))),
      ...[-1, 1].map((k) => box(0.14, 2, 0.7, k * 4.8, 2, -1)),
      box(0.6, 1.4, 0.14, 0, 6.2, 6.85),
      ...[0, 1, 2, 3, 4].flatMap((i) => [box(0.14, 1.1, 0.9, 10, 3, -3.6 + i * 3.3), box(0.14, 1.1, 0.9, 10, 0.9, -3.6 + i * 3.3)]),
      ...[11.3, 13, 14.7].flatMap((x) => [box(0.8, 1.1, 0.14, x, 3, 11.5), box(0.8, 1.1, 0.14, x, 0.9, 11.5)]),
      box(0.14, 1.8, 0.6, -6.28, 6, 8), box(0.6, 1.8, 0.14, -8.2, 6, 9.92),
    ];
    add(join([box(6.7, 3.8, 13.3, 0, -3, 0), box(9.9, 3.8, 5.3, 0, -3, -1), box(4.1, 3.9, 4.1, -8.2, -3, 8), box(6.3, 3.7, 17.3, 13, -3, 3)]), rockMat, g);
    add(join(walls), wallMat, g);
    add(join(roofs), roofMat, g);
    add(join(lead), leadMat, g);
    add(join(holes), darkMat, g);
    add(join(lit), windowMat, g, false);
    add(join([...cross(0, 14.2, -1), ...cross(-8.2, 16.8, 8), ...cross(0, 8.3, 6.4, 0.7)]), goldMat, g);
    U.uLamps.value[1].set(MONASTERY.x - 2, g.position.y + 3, MONASTERY.z + 6, 17);
  }

  /* home: one house in the valley, light on, stove going */
  await breathe();
  const smoke: THREE.Mesh[] = [];
  {
    const g = new THREE.Group();
    g.position.set(HOME.x, homeY - 0.3, HOME.z);
    g.rotation.y = 0.35;
    g.scale.setScalar(1.35);
    scene.add(g);
    add(join([box(8, 4, 6.4, 0, 0, 0), box(4, 3, 5, 5.4, 0, 0.4)]), wallMat, g);
    add(join([gable(7.6, 3.2, 9).rotateY(Math.PI / 2).translate(0, 4, 0), gable(5.8, 1.9, 4.8).rotateY(Math.PI / 2).translate(5.6, 3, 0.4)]), roofMat, g);
    add(box(0.9, 2.6, 0.9, -2.2, 5.6, -0.8), wallMat, g);
    add(box(1.3, 2.6, 0.2, -2.4, 0, 3.2), darkMat, g);
    add(join([box(2.3, 1.7, 0.2, 1, 1.4, 3.25), box(1.3, 1.2, 0.2, 5.6, 1.1, 2.95)]), glowMat, g, false);
    U.uLamps.value[2].set(HOME.x + 2, homeY + 1.5, HOME.z + 5, 11);
    const puff = material('cream', 'leaf');
    for (let i = 0; i < 6; i++) smoke.push(add(new THREE.IcosahedronGeometry(0.75, 1), puff, g, false));
    g.traverse((o) => o.layers.enable(MIRRORED));
  }

  /* everything the style adds, and the two of them */
  const kit: Kit = { add, material, clump, scatter, place, height, rnd, breathe, monastery, leaves: cards.leaves, needles: cards.needles };
  await breathe();
  await style.build(kit);
  await breathe();
  const [goran, brother] = style.hikers(kit);
  const dog = style.dog(kit);
  for (const { g } of [goran, brother, dog]) scene.add(g);

  /* sun: one still shadow map for the whole trail */
  const sun = new THREE.DirectionalLight(0xffffff, Math.PI * 0.82);
  sun.position.set(-70, 150, -20);
  sun.target.position.set(5, 5, -120);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 110, bottom: -110, near: 10, far: 420 });
  sun.shadow.normalBias = 0.35;
  sun.shadow.radius = 9; // the widest a shadow gets, in shadow map pixels
  sun.shadow.intensity = 0.78; // shade stays olive, not black
  const fill = new THREE.HemisphereLight(0xffffff, 0x777777, Math.PI * 0.33);
  for (const light of [sun, fill]) light.layers.enable(MIRRORED);
  scene.add(sun, sun.target, fill);
  renderer.shadowMap.autoUpdate = false;

  /* sky */
  const fullscreen = new THREE.PlaneGeometry(2, 2);
  const vert = 'void main(){ gl_Position = vec4(position.xy, 1., 1.); }';
  const skyU = {
    uRes: { value: new THREE.Vector2() }, uProjInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Matrix4() },
    uTime: U.uTime, uNight: U.uNight, uSamples: U.uSamples, uFog: U.uFog, uHill: U.uHill, uTall: { value: 1 },
    uSky: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uCloud: { value: [0, 1, 2].map(() => new THREE.Vector3()) },
  };
  const skyMat = new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: vert, fragmentShader: style.sky, depthTest: false, depthWrite: false });
  const sky = new THREE.Mesh(fullscreen, skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  sky.layers.enable(MIRRORED);
  scene.add(sky);

  /* final pass: from the rendered world to drawn pixels */
  const target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });

  /* the lake: the far shore, the house and the sky, seen from below the water */
  const mirror = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  blank.needsUpdate = true;
  U.uMirror.value = blank;
  const under = new THREE.PerspectiveCamera();
  under.layers.set(MIRRORED);

  const gradeU = { uShade: { value: new THREE.Vector3() }, uLight: { value: new THREE.Vector3() }, uGrade: { value: new THREE.Vector2() } };
  const postU = {
    ...gradeU, uTan: { value: new THREE.Vector2() }, uTexel: U.uTexel, uHaze: { value: 0 }, uEye: { value: new THREE.Vector3() },
    uCam: skyU.uCam, uSunMat: { value: sun.shadow.matrix }, uSunMap: { value: null as THREE.Texture | null }, uLamps: U.uLamps,
    uBeam: { value: skyU.uCloud.value[2] },
    uTex: { value: target.texture }, uDepth: { value: target.depthTexture }, uRes: skyU.uRes, uShow: { value: 1 },
    uSamples: U.uSamples, uNight: U.uNight, uTime: U.uTime, uPixel: { value: 1 },
  };
  const postMat = new THREE.ShaderMaterial({
    uniforms: postU, vertexShader: vert, fragmentShader: style.post, depthTest: false, depthWrite: false,
    transparent: true, blending: THREE.NoBlending,
  });
  const post = new THREE.Scene();
  const postMesh = new THREE.Mesh(fullscreen, postMat);
  postMesh.frustumCulled = false;
  post.add(postMesh);

  /* ---- time of day ---- */
  const relight = () => {
    const { a, b, k } = lightNow(style.lights, opts.hour);
    const lerp = (v: THREE.Vector3, x: string, y: string) => v.copy(rgb(x)).lerp(rgb(y), k);
    lerp(U.uFog.value, a.fog, b.fog);
    lerp(U.uTint.value, a.tint, b.tint);
    lerp(skyU.uHill.value, a.hill, b.hill);
    skyU.uSky.value.forEach((v, i) => lerp(v, a.sky[i], b.sky[i]));
    skyU.uCloud.value.forEach((v, i) => lerp(v, a.cloud[i], b.cloud[i]));
    U.uNight.value = mix(a.night, b.night, k);
    lerp(gradeU.uShade.value, a.grade.shade, b.grade.shade);
    lerp(gradeU.uLight.value, a.grade.light, b.grade.light);
    gradeU.uGrade.value.set(mix(a.grade.punch, b.grade.punch, k), mix(a.grade.colour, b.grade.colour, k));
    postU.uHaze.value = mix(a.grade.haze, b.grade.haze, k);
    sun.intensity = Math.PI * 0.82 * mix(a.sun, b.sun, k);
  };
  relight();
  relightTimer = window.setInterval(relight, 60_000);

  /* ---- the walk ---- */
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  let gait = 0; // how much the legs swing, 0 standing to 1 walking

  const stand = (h: typeof goran, z: number, side: number, phase: number) => {
    const x = pathX(z) + side;
    const turn = Math.atan2(pathX(z - 1) - pathX(z + 1), 2);
    const step = z * 2.6 + phase;
    h.g.position.set(x, height(x, z) + Math.abs(Math.cos(step)) * 0.035 * gait, z);
    h.g.rotation.y = -turn;
    h.legs.forEach((leg, i) => {
      const a = step + i * Math.PI;
      leg.hip.rotation.x = Math.sin(a) * 0.5 * gait;
      leg.knee.rotation.x = -(0.08 + Math.max(0, Math.cos(a)) * 0.75) * gait;
    });
    h.arms[0].rotation.x = Math.sin(step + Math.PI) * 0.35 * gait;
    h.arms[1].rotation.x = Math.sin(step) * 0.35 * gait;
  };

  const follow = roam(dog, {
    pathX,
    height,
    rocks: rocks.filter((r) => Math.abs(r.x - pathX(r.z)) < 6),
    right: (z) => (z < -74 && z > -162 ? 2.1 : 3), // the fence
    end: RIDGE + 1.6,
    rnd: random(23),
  });

  const compose = (s: number, t: number) => {
    const z = -s * TRAIL;
    follow(z, t);
    U.uDog.value.set(dog.g.position.x, dog.g.position.z);
    stand(goran, z, -0.35, 0);
    stand(brother, z - 1.9, 0.35, 1.9);
    U.uLamps.value[0].set(pathX(z - 2), height(pathX(z - 2), z - 2) + 1.2, z - 2, 8);

    const tall = camera.aspect < 1;
    const near = smooth(0.4, 0.5, s) * (1 - smooth(0.6, 0.72, s)); // beside the monastery
    const ridge = smooth(0.84, 1, s);
    const back = mix(14, 20, ridge);
    const ez = z + back;
    eye.set(pathX(ez) + mix(0.4, -1.6, near), 0, ez);
    eye.y = height(eye.x, ez) + mix(5.2, 10.8, ridge);
    look.set(pathX(z - 12), pathY(z - 8) + mix(2.6, 2.2, near), z - 12);
    look.lerp(new THREE.Vector3(MONASTERY.x - 3, pathY(MON_Z) + 5.5, MON_Z), near * (tall ? 0.6 : 0.42));
    look.lerp(new THREE.Vector3(HOME.x - (tall ? 11 : 19), eye.y - 18.5, HOME.z), ridge);
    look.y += mix(mix(0, 0.7, near), 4.6, ridge); // more sky
    camera.fov = (tall ? 58 : 44) + 11 * ridge + 4 * near;
    camera.updateProjectionMatrix();
    U.uTexel.value = (2 * Math.tan((camera.fov * Math.PI) / 360) * U.uSamples.value) / skyU.uRes.value.y;
    U.uMirrorOn.value = smooth(0.74, 0.86, s);
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateMatrixWorld();

    smoke.forEach((m, i) => {
      const k = (t * 0.09 + i / smoke.length) % 1;
      m.position.set(-2.2 + k * k * 4, 8.6 + k * 8, -0.8);
      m.scale.setScalar(0.5 + k * 1.3 - Math.max(0, k - 0.75) * 6);
    });
  };

  /** the same view, flipped over the water. Everything below the surface is cut away */
  const [water, plane, corner] = [new THREE.Plane(), new THREE.Vector4(), new THREE.Vector4()];
  const reflect = () => {
    under.position.set(eye.x, 2 * WATER - eye.y, eye.z);
    under.lookAt(look.x, 2 * WATER - look.y, look.z);
    under.updateMatrixWorld();
    const p = under.projectionMatrix.copy(camera.projectionMatrix);
    U.uMirrorMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(p).multiply(under.matrixWorldInverse);
    skyU.uProjInv.value.copy(p).invert();
    skyU.uCam.value.copy(under.matrixWorld);
    // move the near plane onto the water (Lengyel's oblique clipping)
    water.set(new THREE.Vector3(0, 1, 0), -WATER).applyMatrix4(under.matrixWorldInverse);
    plane.set(water.normal.x, water.normal.y, water.normal.z, water.constant);
    const e = p.elements;
    corner.set((Math.sign(plane.x) + e[8]) / e[0], (Math.sign(plane.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    plane.multiplyScalar(2 / plane.dot(corner));
    e[2] = plane.x;
    e[6] = plane.y;
    e[10] = plane.z + 1;
    e[14] = plane.w;
    // one sample per drawn pixel is enough here
    skyU.uRes.value.set(mirror.width, mirror.height);
    U.uSamples.value = 1;
    U.uMirror.value = blank;
    // from up here the water would only show plain sky, so the peak is let down into it
    skyU.uTall.value = 0.62;
    renderer.setRenderTarget(mirror);
    renderer.render(scene, under);
    U.uMirror.value = mirror.texture;
    skyU.uTall.value = 1;
    U.uSamples.value = style.samples;
    skyU.uRes.value.set(target.width, target.height);
  };

  const render = (t: number) => {
    skyU.uTime.value = t;
    // the first pass also draws the shadows, so it has to be the full one
    if (U.uMirrorOn.value > 0 && !renderer.shadowMap.needsUpdate) reflect();
    skyU.uProjInv.value.copy(camera.projectionMatrixInverse);
    skyU.uCam.value.copy(camera.matrixWorld);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    postU.uTan.value.set(tan * camera.aspect, tan);
    postU.uEye.value.copy(camera.position);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    postU.uSunMap.value = sun.shadow.map?.depthTexture ?? null;
    renderer.setRenderTarget(null);
    renderer.render(post, camera);
  };

  /* ---- running it ---- */
  let goal = opts.mode === 'loop' ? LOOP_START : 0;
  let s = opts.at ?? (opts.still ? STILL_AT : goal);
  let visible = true;
  let last = 0;
  let rest = 0;
  let raf = 0;
  let snap = true;

  const fit = () => {
    const dpr = window.devicePixelRatio || 1;
    const px = Math.max(1, Math.round(style.pixel(canvas.clientWidth) * dpr)) / dpr; // whole screen pixels
    postU.uPixel.value = px;
    const w = Math.max(20, Math.round(canvas.clientWidth / px));
    const h = Math.max(20, Math.round(canvas.clientHeight / px));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    target.setSize(w * style.samples, h * style.samples);
    mirror.setSize(w, h);
    skyU.uRes.value.set(target.width, target.height);
    compose(s, last / 1000);
  };
  const resize = () => {
    fit();
    render(last / 1000);
  };

  // lets the graphics card finish what it was given. Asking it anything sooner holds up the page
  const settled = async () => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    for (let i = 0; fence && i < 250 && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await new Promise((r) => setTimeout(r, 8));
    gl.deleteSync(fence);
    await breathe();
  };

  /* get the graphics card ready piece by piece: shaders first, then every large mesh */
  await breathe();
  fit();
  renderer.setRenderTarget(target);
  await Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(post, camera)]);
  const large: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if (o instanceof THREE.InstancedMesh || (o instanceof THREE.Mesh && o.geometry.attributes.position.count > 2000)) large.push(o);
  });
  const parts = [...scene.children].filter((o) => !(o as THREE.Light).isLight);
  parts.forEach((o) => (o.visible = false));
  for (const o of parts) {
    if (!large.includes(o as THREE.Mesh) && !(o as THREE.Group).isGroup) continue;
    await settled();
    o.visible = true;
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    o.visible = false;
  }
  parts.forEach((o) => (o.visible = true));
  await settled();
  renderer.shadowMap.needsUpdate = true;
  resize();
  await settled();
  reflect(); // the lake's first drawing happens now, not in the middle of a scroll
  await settled();
  if (opts.still) render(0);
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);

  const frame = (ms: number) => {
    raf = requestAnimationFrame(frame);
    if (!visible || ms - last < 1000 / style.fps - 2) return;
    const dt = Math.min(0.1, (ms - last) / 1000);
    last = ms;
    const before = s;
    if (opts.at !== undefined) s = opts.at;
    else if (opts.mode === 'loop') {
      if (s < 1) s = Math.min(1, s + (LOOP_SPEED * dt) / TRAIL);
      else rest += dt;
      postU.uShow.value = rest > LOOP_REST ? Math.max(0, 1 - (rest - LOOP_REST)) : Math.min(1, postU.uShow.value + dt);
      if (rest > LOOP_REST + 1.1) {
        rest = 0;
        s = 0;
      }
    } else {
      s = snap ? goal : s + (goal - s) * (1 - Math.exp(-dt * 6));
      snap = false;
    }
    const pace = Math.abs(s - before) * TRAIL / Math.max(dt, 0.001);
    gait += (Math.min(1, pace / 1.2) - gait) * Math.min(1, dt * 7);
    compose(s, ms / 1000);
    render(ms / 1000);
  };
  if (!opts.still) raf = requestAnimationFrame(frame);

  return {
    setProgress: (p) => (goal = Math.min(1, Math.max(0, p))),
    setVisible: (v) => (visible = v),
    dispose() {
      cancelAnimationFrame(raf);
      clearInterval(relightTimer);
      watcher.disconnect();
      scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      [...materials, ...Object.values(cards), skyMat, postMat, target, surface, mirror, blank].forEach((d) => d.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
