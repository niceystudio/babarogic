/**
 * How the hike is drawn: classic, detailed pixel art, the style for hike-scene.ts.
 *
 * Crisp square pixels, and colour like an old adventure game: warm light, blue and violet shade, terracotta roofs, big round clouds
 * and a snowy peak. The left side of the trail opens onto wooded hills.
 *
 * How the pixels stay clean: the world is rendered with a few samples per drawn
 * pixel, and each drawn pixel takes the one sample that fits its group best
 * instead of an average, so edges are hard and no in-between colours appear.
 * Surface detail is sized in drawn pixels, not in metres, so near and far carry
 * the same amount of it. Edges facing the sun get a light pixel, the others a
 * dark one.
 *
 * There is no frame: towards the edges the picture fades into the page in
 * PixelField's cells, with a hint of its pastels.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLSL_COMMON, HOME, MONASTERY, WATER, mix, noise, pathX, smooth } from './hike-scene';
import { DEPTH_LIGHT } from './hike-light';
import type { Dog } from './hike-dog';
import type { HikeStyle, Kit, Ramp, Spot, Walker } from './hike-scene';

const DITHER = /* glsl */ `
  uniform float uSamples;
  // 4 x 4 ordered dither, locked to drawn pixels
  float bayer(){
    ivec2 p = ivec2(gl_FragCoord.xy / uSamples); int k = p.x ^ p.y;
    return (float(((k & 1) << 3) | ((p.y & 1) << 2) | (k & 2) | ((p.y & 2) >> 1)) + .5) / 16.;
  }
`;

const COMMON = /* glsl */ `
  ${DITHER}
  uniform float uTexel; uniform vec3 uHill;
  // noise whose grain is about px drawn pixels wide at any distance
  float grain(vec3 p, float px){
    float lv = -log2(max(vDist, 1.) * uTexel * px), i = floor(lv);
    return mix(n3(p * exp2(i) + i * 7.3), n3(p * exp2(i + 1.) + (i + 1.) * 7.3), smoothstep(.25, .75, lv - i));
  }
  // fades detail of a given size in metres once it gets smaller than a pixel
  float seen(float size){ return 1. - smoothstep(.35, .9, vDist * uTexel / size); }
`;

const SKY = /* glsl */ `
  uniform vec2 uRes; uniform mat4 uProjInv, uCam; uniform float uTime, uNight, uTall;
  uniform vec3 uSky[4], uCloud[3], uFog, uHill;
  ${GLSL_COMMON}
  ${DITHER}

  // a pile of round puffs, each shaded as a ball. x: covered, y: light
  vec2 puffs(vec2 q, float c, float seed, float tall, float base){
    vec2 id = floor(q / c); float best = -9.; vec2 res = vec2(0.);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 i = id + vec2(x, y);
      float r1 = h13(vec3(i, seed)), r2 = h13(vec3(i, seed + 1.)), r3 = h13(vec3(i, seed + 2.));
      vec2 o = (i + .5 + (vec2(r1, r2) - .5) * .7) * c;
      float r = c * (.6 + .38 * r3);
      float top = base + tall * (.12 + .88 * smoothstep(.1, .4, abs(o.x + .02))) * pow(n3(vec3(o.x * 2.6 + seed * 3., 0., seed)), 2.2);
      if (o.y + r * .6 > top) continue;
      vec2 n = (q - o) / r;
      float front = r3 - o.y / c * .35;
      if (dot(n, n) < 1. && front > best) {
        best = front;
        res = vec2(1., dot(n, vec2(-.32, .7)) * .5 + .37 + .34 * smoothstep(top - tall * .5, top, o.y));
      }
    }
    return res;
  }
  void clouds(inout vec3 col, vec2 q, float seed, float tall, float base, float haze){
    q.x += uTime * .0015;
    q += (vec2(n3(vec3(q * 55., seed)), n3(vec3(q * 55., seed + 4.))) - .5) * .02;
    vec2 a = puffs(q, .1, seed, tall, base), b = puffs(q, .045, seed + 5., tall, base), c = puffs(q, .021, seed + 9., tall, base);
    float on = max(max(a.x, b.x), c.x);
    if (on < .5) return;
    float w = a.x * .3 + b.x * .42 + c.x * .28;
    float l = (a.y * .3 * a.x + b.y * .42 * b.x + c.y * .28 * c.x) / w + (n3(vec3(q * 120., seed)) - .5) * .16;
    vec3 cl = l < .4 ? mix(uCloud[0], uFog, .25) : l < .5 ? uCloud[0] : l < .6 ? mix(uCloud[0], uCloud[1], .6) : l < .74 ? uCloud[1] : uCloud[2];
    col = mix(cl, uFog, haze);
  }
  // one mountain: a lit side, a shaded side, snow above and rock below
  void peak(inout vec3 col, vec2 q, float at, float h, float steep, float seed, float haze){
    vec2 p = q - vec2(at, h); float down = -p.y;
    float rough = (n3(vec3(q * 9., seed)) - .5) * .09 + (n3(vec3(q * 32., seed)) - .5) * .035;
    if (down < abs(p.x) * steep * (1. - .25 * smoothstep(0., .5, abs(p.x))) + rough * smoothstep(0., .08, down)) return;
    float spine = ((n3(vec3(down * 13., seed, 1.)) - .5) * .8 + (n3(vec3(down * 34., seed, 2.)) - .5) * .35 + .16) * down;
    float side = p.x < spine ? 1. : 0.;
    float flow = p.x * (side > .5 ? 1. : -1.) + down * .62;
    float cut = n3(vec3(flow * 30., down * 9., seed)) * .6 + n3(vec3(flow * 78., down * 26., seed)) * .4;
    float line = .2 * h + .16 + (n3(vec3(q * 24., seed + 3.)) - .5) * .16 + (cut - .5) * .3;
    vec3 snow = side > .5 ? (cut > .62 ? mix(uHill, uCloud[1], .66) : cut > .54 ? uCloud[1] : uCloud[2]) : (cut > .64 ? mix(uHill, uCloud[1], .8) : mix(uHill, uCloud[1], cut > .44 ? .34 : .5));
    vec3 rock = side > .5 ? mix(uHill, uFog, cut > .52 ? .45 : .2) : mix(uHill, uFog, cut > .56 ? .12 : 0.);
    vec3 c = down < line * 1.35 ? snow : rock;
    float mist = floor((haze + .6 * smoothstep(.08, -.02, q.y)) * 8. + .5 + (bayer() - .5) * .4) / 8.;
    col = mix(c, uFog, clamp(mist, 0., 1.));
  }
  // rolling hills with a treeline
  void hills(inout vec3 col, vec2 q, float h, float seed, float haze){
    float top = h * (.4 + 1.1 * n3(vec3(q.x * 3.4, seed, 0.))) + (n3(vec3(q.x * 110., seed, 1.)) - .5) * .012;
    if (q.y > top) return;
    float t = n3(vec3(q * vec2(60., 90.), seed)) + (top - q.y > .012 ? 0. : .3);
    col = mix(uHill, uFog, floor((haze + (t > .6 ? .14 : 0.) + (1. - haze) * smoothstep(top * .8, 0., q.y)) * 8. + bayer()) / 8.);
  }
  void main(){
    vec4 v = uProjInv * vec4(gl_FragCoord.xy / uRes * 2. - 1., 1., 1.);
    vec3 d = normalize((uCam * vec4(v.xyz / v.w, 0.)).xyz);
    vec2 q = vec2(atan(d.x, -d.z), d.y * uTall);

    // flat bands, stitched together with dither
    float g = clamp(q.y / .5, 0., .999) * 3.;
    g = floor(g * 3.5 + (bayer() - .5) * .45) / 3.5;
    g = clamp(g, 0., 2.999);
    vec3 col = g < 1. ? mix(uSky[0], uSky[1], g) : g < 2. ? mix(uSky[1], uSky[2], g - 1.) : mix(uSky[2], uSky[3], g - 2.);
    if (uNight > .5) {
      vec2 sp = q * 90.; float pick = h13(vec3(floor(sp), 1.));
      if (pick > .97 && length(fract(sp) - .5) < .12 + 6. * (pick - .97)) col = mix(uCloud[2], vec3(1.), .5);
      float m = length(q - vec2(-.25, .235));
      if (m < .11) col = mix(col, uCloud[0], .35);
      if (m < .075) col = mix(col, uCloud[0], .4);
      if (m < .045) col = n3(vec3(q * 60., 3.)) > .62 ? vec3(.86, .87, .84) : vec3(1., .97, .86);
    }
    clouds(col, q, 3., .62, .02, 0.);
    peak(col, q, .72, .2, .8, 8., .28);
    peak(col, q, -.66, .2, .75, 6., .28);
    peak(col, q, -.05, .29, .92, 2., .04);
    clouds(col, q + vec2(.4, .0), 21., .1, .03, .1);
    hills(col, q, .075, 3., .42);
    hills(col, q, .05, 12., .22);
    if (q.y < 0.) col = uFog;
    gl_FragColor = vec4(col, 0.);
  }
`;

const POST = /* glsl */ `
  uniform sampler2D uTex, uDepth; uniform vec2 uRes, uGrade; uniform float uShow, uNight, uPixel, uTime; uniform vec3 uShade, uLight, uBeam;
  ${GLSL_COMMON}
  ${DITHER.replace('gl_FragCoord.xy / uSamples', 'gl_FragCoord.xy')}
  float dist(ivec2 p){
    float z = texelFetch(uDepth, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).r * 2. - 1.;
    return 2. * .3 * 1500. / (1500.3 - z * 1499.7);
  }
  ${DEPTH_LIGHT}
  // a few flat steps, stitched together with dither like the sky
  float steps(float v, float n){ return floor(clamp(v, 0., 1.) * n + .5 + (bayer() - .5) * .3) / n; }
  void main(){
    int n = int(uSamples);
    ivec2 base = ivec2(gl_FragCoord.xy) * n, mid = base + n / 2;
    vec4 mean = vec4(0.);
    for (int y = 0; y < n; y++) for (int x = 0; x < n; x++) mean += texelFetch(uTex, base + ivec2(x, y), 0);
    mean /= float(n * n);
    vec4 best = vec4(0.); float low = 1e9;
    for (int y = 0; y < n; y++) for (int x = 0; x < n; x++) {
      vec4 c = texelFetch(uTex, base + ivec2(x, y), 0);
      vec3 e = c.rgb - mean.rgb; float k = dot(e, e);
      if (k < low) { low = k; best = c; }
    }
    vec3 col = best.rgb;
    float z = dist(mid);
    vec3 ray = (uCam * vec4((gl_FragCoord.xy * float(n) / uRes * 2. - 1.) * uTan, -1., 0.)).xyz;
    // corners and undersides sink into cool shade, less so on leaves and with distance
    if (z < 150.) {
      float ao = occlusion(mid, z, n) * (best.a > .4 && best.a < .75 ? 1. : .5) * (1. - smoothstep(60., 150., z));
      col *= mix(vec3(1.), vec3(.5, .46, .64), steps(ao, 4.));
    }
    if (best.a > .2 && best.a < .75) {
      float d = dist(mid), far = (best.a < .4 ? 1.6 : .4) + d * .04;
      float up = max(dist(mid + ivec2(0, n)), dist(mid - ivec2(n, 0))) - d;
      float under = max(dist(mid - ivec2(0, n)), dist(mid + ivec2(n, 0))) - d;
      float keep = 1. - smoothstep(40., 90., d);
      if (under > far) col = mix(col, col * vec3(.42, .4, .55), keep);
      else if (up > far) col = mix(col, min(col * 1.22 + vec3(.05, .04, .01), 1.), keep * (1. - .6 * uNight));
    }
    // light in the air
    float beam = steps(shafts(ray, z), 6.) * uHaze;
    col = mix(col, uBeam, beam);
    if (uNight > .4) col = mix(col, vec3(1., .8, .5), steps(halo(ray, z), 9.) * .6 * (uNight - .4) / .6);
    // colour grade: contrast, then darks and lights each lean their own way
    float y = dot(col, vec3(.3, .59, .11));
    col = clamp(mix(vec3(y), col, uGrade.y), 0., 1.);
    col = mix(col, col * col * (3. - 2. * col), uGrade.x);
    col = clamp(col + (uShade - .502) * (1. - y) * (1. - y) + (uLight - .502) * y * y, 0., 1.);
    // PixelField's border: whole cells, fading out over the last stretch. A slow
    // wobble keeps the steps from lining up into a frame. Dark needs a calmer, more
    // coloured way out, or it turns to grey blotches
    vec2 size = uRes / uSamples, px = floor(gl_FragCoord.xy);
    float cell = max(3., floor(14.4 / uPixel + .5));
    vec2 reach = min(vec2((104. + 24. * uNight) / uPixel), size * vec2(.13, .2));
    vec2 id = floor(px / cell), at = (id + .5) * cell;
    vec2 e = clamp((min(at, size - at) - (n3(vec3(id * .23, 1.)) - .25) * reach * mix(.42, .16, uNight)) / reach, 0., 1.);
    e = e * e * (3. - 2. * e);
    float f = e.x * e.y;
    vec3 field = mix(vec3(.851, .824, .937), vec3(.965, .851, .769), smoothstep(.35, .65, n3(vec3(id * .16, uTime * .12))));
    col = mix(col, field, (1. - f) * mix(.3, .85, uNight));
    float a = f * uShow;
    gl_FragColor = vec4(col * a, a);
  }
`;

/* the footpath from the trail to the church door */
const GATE = { x: pathX(-114) + 1, z: -114 };
const DOOR = { x: MONASTERY.x - 4.8, z: MONASTERY.z + 8.6 };

const KINDS: HikeStyle['kinds'] = {
  plain: 'edge = 1.;',
  flower: 'l = outgoingLight.g / max(.05, diffuseColor.g);',
  glow: '',
  window: '',
  leaf: /* glsl */ `
    l = l * 1.12 - .1 + (grain(vWP, 3.) - .5) * .62 + (grain(vWP + 5., 8.) - .5) * .3;
    edge = .6;`,
  blade: 'l += (n3(vec3(vWP.xz * .3, 9.)) - .5) * .5 + (vTip - .3) * .5;',
  bark: /* glsl */ `
    float groove = grain(vWP * vec3(1., .22, 1.), 3.);
    l += (groove - .5) * .75 + (n3(vWP * vec3(2., .6, 2.)) - .5) * .25 - .04;
    edge = 1.;`,
  plaster: /* glsl */ `
    vec2 w = vec2((vWP.x + vWP.z) * .62, vWP.y);
    l += (grain(vWP, 10.) - .5) * .22 + .02;
    // bare stone where the plaster has come off
    float bare = step(.6, n3(vWP * .42) + (n3(vWP * 1.8) - .5) * .3) * seen(.55);
    vec2 course = w * vec2(1.1, 1.9); course.x += h13(vec3(floor(course.y), 1., 2.));
    l += bare * ((h13(vec3(floor(course), 3.)) - .5) * .34 - .12 - .3 * step(min(fract(course.y) * .6, fract(course.x)), .11));
    edge = 1.;`,
  roof: /* glsl */ `
    vec2 tile = vec2((vWP.x + vWP.z) * 1.5, vWP.y * 2.6); tile.x += .5 * mod(floor(tile.y), 2.);
    l += seen(.36) * ((h13(vec3(floor(tile), 5.)) - .5) * .42 - step(fract(tile.y), .3) * .26) + (grain(vWP, 6.) - .5) * .24 + .03;
    edge = 1.;`,
  rock: /* glsl */ `
    vec3 face = normalize(cross(dFdx(vWP), dFdy(vWP)));
    vec2 bl = blocks(vec2(vWP.x + vWP.z * .7, vWP.y * 1.1 + vWP.z * .3) * .8);
    l += (bl.y - .5) * .3 + (grain(vWP * vec3(1., 1.8, 1.), 3.) - .5) * .4;
    if (face.y > .8 + (n3(vWP * 1.7) - .5) * .5) {
      r0 = uMoss[0]; r1 = uMoss[1]; r2 = uMoss[2]; r3 = uMoss[3]; r4 = uMoss[4];
    } else l -= step(bl.x, .07) * .4 * seen(.12);
    edge = 1.;`,
  terrain: /* glsl */ `
    float wob = n3(vec3(vWP.xz * .9, 0.)) * .7 + n3(vec3(vWP.xz * 3.6, 2.)) * .5;
    vec2 wa = vWP.xz - vec2(${GATE.x.toFixed(2)}, ${GATE.z.toFixed(2)}), wb = vec2(${(DOOR.x - GATE.x).toFixed(2)}, ${(DOOR.z - GATE.z).toFixed(2)});
    float walk = length(wa - wb * clamp(dot(wa, wb) / dot(wb, wb), 0., 1.));
    float off = min(abs(vPath) - (.95 + wob * .8), walk - (.7 + wob * .7));
    float rocky = 1. - smoothstep(.62, .7, vWN.y + (n3(vWP * .45) - .5) * .24 + (n3(vWP * 1.9) - .5) * .12);
    vec2 lk = (vWP.xz - vec2(${(HOME.x - 34).toFixed(1)}, -272.)) * vec2(.034, .05);
    float shore = length(lk) + (n3(vec3(vWP.xz * .07, 4.)) - .5) * .7 - 1.;
    float stream = abs(vWP.x - ${(HOME.x - 32).toFixed(1)} - 9. * sin(vWP.z * .045)) * .4 - 1.4;
    if (vWP.z < -232. && min(shore, stream) < 0.) {
      float glint = grain(vec3(vWP.xz * vec2(.3, 1.), 2.), 3.);
      special = mix(uHill * vec3(.75, .95, 1.15), uFog, .15 + .25 * step(.5, grain(vec3(vWP.xz * vec2(.25, 1.), 8.), 9.)));
      special = mix(special, vec3(.93, .97, .93) * mix(1., .6, uNight), step(.78, glint) + step(-.06, min(shore, stream)) * .6);
      // the far shore and the sky, pulled apart by the ripples
      vec4 mp = uMirrorMat * vec4(vWP.x, ${WATER.toFixed(2)}, vWP.z, 1.);
      // long, low waves: each row slides its own way
      vec2 rip = vec2(n3(vec3(vWP.x * .05, vWP.z * .9, uTime * .35)) + .6 * n3(vec3(vWP.x * .12, vWP.z * 2.1, 7. - uTime * .5)) - .8, n3(vec3(vWP.xz * vec2(.16, .7), 3. + uTime * .3)) - .5);
      vec3 mir = texture2D(uMirror, mp.xy / mp.w + rip * vec2(.085, .05)).rgb;
      if (uMirrorOn > 0. && glint < .78) special = mix(special, mir * vec3(.84, .94, 1.03), .66 * uMirrorOn * step(min(shore, stream), -.06));
      special = min(special, 1.); isSpecial = 1.;
    } else if (off < 0. && vWP.z > -203.) {
      r0 = uPath[0]; r1 = uPath[1]; r2 = uPath[2]; r3 = uPath[3]; r4 = uPath[4];
      // cobbles
      vec2 st = blocks(vWP.xz * vec2(1.7, 2.3) + wob * .25);
      float s1 = seen(.14);
      l += (st.y - .5) * .5 * seen(.5) + (grain(vWP, 3.) - .5) * .22 + .03;
      l -= step(st.x, .1) * .42 * s1;
      if (off > -.3 && n3(vec3(vWP.xz * 4., 8.)) > .5) { r0 = uRamp[0]; r1 = uRamp[1]; r2 = uRamp[2]; r3 = uRamp[3]; r4 = uRamp[4]; }
    } else if (rocky > .5) {
      r0 = uRock[0]; r1 = uRock[1]; r2 = uRock[2]; r3 = uRock[3]; r4 = uRock[4];
      vec2 big = blocks(vec2(vWP.z * .8 + vWP.x * .6, vWP.y * .42) * .4 + n3(vWP * .5) * .3);
      vec2 small = blocks(vec2(vWP.z * .8 + vWP.x * .6, vWP.y * .55) * 1.2);
      l += (big.y - .5) * .42 + (small.y - .5) * .24 * seen(.5) + (grain(vWP * vec3(1., .5, 1.), 3.) - .5) * .3;
      l -= step(big.x, .06) * .4 + step(small.x, .07) * .22 * seen(.12);
      edge = 1.;
    } else {
      if (vWP.z < -285.) l -= smoothstep(.52, .56, n3(vec3(vWP.xz * vec2(.03, .05), 7.)) * .7 + n3(vec3(vWP.xz * vec2(.12, .2), 7.)) * .3) * .5;
      // broad patches of light, then short strokes
      l += (n3(vec3(vWP.xz * .22, 9.)) - .5) * .6 + (n3(vec3(vWP.xz * vec2(.7, 1.1), 14.)) - .5) * .3 + (grain(vec3(vWP.xz * vec2(1., 1.7), 1.), 3.) - .5) * .5 - .1;
      float dirt = n3(vec3(vWP.xz * .5, 21.)) + (n3(vec3(vWP.xz * 2.4, 22.)) - .5) * .4;
      if (off < 1.6 && dirt > .74) { r0 = uPath[0]; r1 = uPath[1]; r2 = uPath[2]; r3 = uPath[3]; r4 = uPath[4]; l -= .12; }
    }`,
};

/* ---- things this style adds ----------------------------------------------- */

/** a tube that follows points and gets thinner */
function branch(points: [number, number, number][], from: number, to: number, sides = 7) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const steps = points.length * 3;
  const g = new THREE.TubeGeometry(curve, steps, 1, sides, false);
  const pos = g.attributes.position;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, c);
    const r = mix(from, to, (i / steps) ** 0.8);
    for (let k = 0; k <= sides; k++) {
      const j = i * (sides + 1) + k;
      v.fromBufferAttribute(pos, j).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(j, v.x, v.y, v.z);
    }
  }
  return g.toNonIndexed();
}

/** the footpath and the lake, same shapes as in the terrain shader */
const clear = (x: number, z: number) => {
  const [bx, bz] = [DOOR.x - GATE.x, DOOR.z - GATE.z];
  const t = Math.min(1, Math.max(0, ((x - GATE.x) * bx + (z - GATE.z) * bz) / (bx * bx + bz * bz)));
  if (Math.hypot(x - GATE.x - bx * t, z - GATE.z - bz * t) < 1.5) return true;
  return z < -225 && Math.hypot((x - HOME.x + 34) * 0.034, (z + 272) * 0.05) < 1.35;
};

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const join = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

/** a half ring of stone, standing on y. `side` turns it to face x instead of z */
const arch = (r: number, w: number, depth: number, x: number, y: number, z: number, side = false) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r + w, 0, Math.PI, false);
  s.absarc(0, 0, r, Math.PI, 0, true);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -depth / 2);
  return (side ? g.rotateY(Math.PI / 2) : g).translate(x, y, z);
};
/** corner stones, long and short in turn */
const quoins = (cx: number, cz: number, hw: number, hd: number, from: number, to: number) => {
  const out: THREE.BufferGeometry[] = [];
  for (let y = from, i = 0; y < to; y += 0.62, i++)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const [a, b] = i % 2 ? [0.95, 0.5] : [0.5, 0.95];
        out.push(box(a, 0.5, b, cx + sx * (hw + 0.07 - a / 2), y, cz + sz * (hd + 0.07 - b / 2)));
      }
  return out;
};

/** stonework, brick bands, a portal, bells, shutters, a porch, steps and gate posts */
function masonry({ add, material, height, monastery: g }: Kit) {
  const [stone, brick, wood, gold, shutter, dark, wall] = [
    material('path'), material('roof'), material('wood'), material('gold'), material('teal'), material('dark'), material('wall', 'plaster'),
  ];
  const [tx, tz] = [-8.2, 8]; // bell tower
  const porch = 12.9;

  add(join([
    ...quoins(0, 0, 3.2, 6.5, 0.9, 5.8), ...quoins(tx, tz, 1.9, 1.9, 0.95, 10.6),
    // portal, two rings deep
    arch(0.85, 0.36, 0.5, 0, 2.7, 6.6), arch(1.35, 0.26, 0.26, 0, 2.7, 6.6),
    ...[-1, 1].flatMap((k) => [box(0.36, 2.7, 0.5, k * 1.03, 0, 6.6), box(0.26, 2.7, 0.26, k * 1.48, 0, 6.6), box(0.85, 0.24, 0.6, k * 1.2, 2.58, 6.6)]),
    // little blind arches under the eaves
    ...[-2, -1, 0, 1, 2].map((i) => arch(0.32, 0.17, 0.2, i * 0.98, 5.2, 6.58)),
    new THREE.TorusGeometry(0.98, 0.16, 5, 14).translate(0, 6.95, 6.95),
    // arched windows
    ...[3.4, -4.8].flatMap((z) => [-1, 1].map((k) => arch(0.38, 0.24, 0.2, k * 3.24, 4.3, z, true))),
    arch(0.36, 0.24, 0.2, tx, 7.7, 9.94), box(1.1, 0.2, 0.3, tx, 5.8, 9.94), arch(0.36, 0.24, 0.2, -6.26, 7.7, tz, true), box(0.3, 0.2, 1.1, -6.26, 5.8, tz),
    ...[-0.72, 0.72].flatMap((k) => [arch(0.5, 0.2, 0.2, tx + k, 13.15, 9.74), arch(0.5, 0.2, 0.2, -6.46, 13.15, tz + k, true)]),
    box(3.6, 0.3, 3.6, tx, 14.1, tz), box(3.9, 0.26, 3.9, tx, 11.45, tz),
    new THREE.CylinderGeometry(2.25, 2.1, 0.35, 12).translate(0, 12.05, -1), new THREE.CylinderGeometry(2.1, 2.2, 0.3, 12).translate(0, 9.45, -1),
    // sills and lintels on the lodgings
    ...[11.3, 13, 14.7].flatMap((x) => [0.9, 3].flatMap((y) => [box(1.15, 0.2, 0.3, x, y - 0.2, 11.56), box(1.15, 0.22, 0.2, x, y + 1.1, 11.56)])),
    ...[0, 1, 2, 3, 4].flatMap((i) => [0.9, 3].flatMap((y) => [box(0.3, 0.2, 1.3, 9.94, y - 0.2, -3.6 + i * 3.3), box(0.2, 0.22, 1.3, 9.94, y + 1.1, -3.6 + i * 3.3)])),
    // steps, spreading as they come down
    ...[0, 1, 2, 3, 4].map((i) => box(3.4 + i * 0.5, 2.4, 0.55, 0, 0.72 - i * 0.2 - 2.4, 6.95 + i * 0.5)),
  ]), stone, g);

  // brick bands, Serbian-Byzantine style
  add(join([
    ...[1.9, 3.6].map((y) => box(6.52, 0.24, 13.12, 0, y, 0)), box(9.72, 0.24, 5.12, 0, 3.6, -1),
    ...[4.4, 5, 9.2].map((y) => box(3.94, 0.24, 3.94, tx, y, tz)),
    // porch roof
    new THREE.BoxGeometry(7, 0.22, 2.1).rotateX(0.38).translate(13, 5.05, 12.5),
    box(1.15, 0.25, 1.15, 14.6, 8.3, 5),
  ]), brick, g);

  add(join([
    box(1.7, 2.7, 0.14, 0, 0, 6.62),
    // porch: floor, posts, rail
    box(6.6, 0.24, 1.6, 13, 2.5, 12.2),
    ...[9.9, 11.95, 14.05, 16.1].map((x) => box(0.24, 5.8, 0.24, x, -1, porch)),
    box(6.4, 0.18, 0.18, 13, 3.42, porch),
    ...Array.from({ length: 12 }, (_, i) => box(0.14, 0.7, 0.1, 10.3 + i * 0.49, 2.72, porch)),
  ]), wood, g);
  add(join([
    // icon over the door, and bells
    new THREE.CylinderGeometry(0.84, 0.84, 0.14, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(0, 2.72, 6.62),
    ...[-0.72, 0.72].flatMap((k) => [
      new THREE.CylinderGeometry(0.16, 0.38, 0.62, 8).translate(tx + k, 12.85, 9.74),
      new THREE.CylinderGeometry(0.16, 0.38, 0.62, 8).translate(-6.46, 12.85, tz + k),
    ]),
  ]), gold, g);
  add(join([
    ...[11.3, 13, 14.7].flatMap((x) => [0.9, 3].flatMap((y) => [-1, 1].map((k) => box(0.32, 1.1, 0.12, x + k * 0.57, y, 11.58)))),
    ...[0, 1, 2, 3, 4].flatMap((i) => [0.9, 3].flatMap((y) => [-1, 1].map((k) => box(0.12, 1.1, 0.4, 9.92, y, -3.6 + i * 3.3 + k * 0.66)))),
    box(0.42, 0.62, 0.16, 0, 2.75, 6.68), // the figure in the icon
  ]), shutter, g);
  add(join([box(0.12, 2.7, 0.18, 0, 0, 6.63), ...[1, 2].map((y) => box(1.7, 0.12, 0.17, 0, y, 6.63))]), dark, g);
  add(box(0.9, 2.4, 0.9, 14.6, 6, 5), wall, g);

  /* two posts where the footpath leaves the trail */
  for (const z of [-111.6, -116.2]) {
    const x = pathX(z) + 2.7;
    const post = new THREE.Group();
    post.position.set(x, height(x, z) - 0.3, z);
    g.parent!.add(post);
    add(box(0.8, 1.9, 0.8, 0, 0, 0), wall, post);
    add(join([box(1.05, 0.24, 1.05, 0, 1.9, 0), box(1, 0.4, 1, 0, 0, 0)]), stone, post);
    add(new THREE.ConeGeometry(0.62, 0.5, 4).rotateY(Math.PI / 4).translate(0, 2.39, 0), brick, post);
  }
}

/* ---- the two of them, and the dog ---------------------------------------- */

/** the shade under someone, darker in the middle and lighter at its edge */
const shade = (w: number, d: number, x: number, z: number) =>
  new THREE.Mesh(
    join([1.08, 0.78].map((r) => new THREE.CircleGeometry(r, 18).rotateX(-Math.PI / 2).scale(w, 1, d).translate(x, 0.05, z))),
    new THREE.MeshBasicMaterial({ color: 0x2f2438, transparent: true, opacity: 0.27, depthWrite: false }),
  );

interface Outfit {
  coat: Ramp; pack: Ramp; lid: Ramp; roll: Ramp; trousers: Ramp; socks: Ramp; hat: Ramp; hair: Ramp;
  brim: boolean; // a hat with a brim, or a knitted cap
  sleeves: boolean; // rolled down
  size: number;
}

function hiker({ add, material }: Kit, o: Outfit): Walker {
  const mats = new Map<Ramp, THREE.Material>();
  const cloth = (r: Ramp) => mats.get(r) ?? mats.set(r, material(r)).get(r)!;
  const g = new THREE.Group();
  const on = (parent: THREE.Object3D, ramp: Ramp, ...parts: THREE.BufferGeometry[]) => add(join(parts), cloth(ramp), parent, false);
  const ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z);
  // a limb from y = 0 down, wider at one end
  const taper = (top: number, end: number, len: number, y = 0, z = 0) => new THREE.CylinderGeometry(top, end, len, 10).translate(0, y - len / 2, z);
  const soft = (w: number, h: number, d: number, r: number, x: number, y: number, z: number) => new RoundedBoxGeometry(w, h, d, 3, r).translate(x, y, z);

  on(g, o.trousers, ball(0.17, 0, 0.9, 0.01, 1.1, 0.8, 0.85));
  const legs = [-1, 1].map((k) => {
    const hip = new THREE.Group();
    hip.position.set(k * 0.09, 0.88, 0);
    on(hip, o.trousers, taper(0.112, 0.082, 0.42), ball(0.084, 0, -0.42, 0));
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    on(knee, o.trousers, taper(0.084, 0.078, 0.24), taper(0.094, 0.088, 0.05, -0.2)); // turned-up hem
    on(knee, o.socks, taper(0.062, 0.064, 0.08, -0.24));
    on(knee, 'bark', taper(0.075, 0.08, 0.1, -0.31), soft(0.14, 0.1, 0.27, 0.045, 0, -0.41, -0.05));
    on(knee, 'dark', box(0.15, 0.04, 0.29, 0, -0.48, -0.05));
    hip.add(knee);
    g.add(hip);
    return { hip, knee };
  });

  const body = new THREE.Group();
  body.position.y = 0.9;
  body.rotation.x = -0.14; // leaning into the climb
  g.add(body);
  const cut = [[0.02, -0.12], [0.2, -0.12], [0.19, 0], [0.16, 0.12], [0.185, 0.3], [0.2, 0.43], [0.15, 0.53], [0.075, 0.58], [0.01, 0.58]];
  on(body, o.coat, new THREE.LatheGeometry(cut.map(([x, y]) => new THREE.Vector2(x, y)), 14).scale(1, 1, 0.74), ball(0.088, -0.19, 0.46, 0), ball(0.088, 0.19, 0.46, 0));

  // pack: narrow at the hips, full at the shoulders, a lid that overhangs
  const sack = new RoundedBoxGeometry(0.34, 0.48, 0.22, 4, 0.08);
  const p = sack.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (0.86 + 0.32 * (p.getY(i) + 0.24)));
  on(body, o.pack, sack.translate(0, 0.27, 0.23), soft(0.22, 0.19, 0.09, 0.035, 0, 0.17, 0.35), soft(0.09, 0.2, 0.12, 0.035, -0.19, 0.13, 0.22), soft(0.09, 0.2, 0.12, 0.035, 0.19, 0.13, 0.22));
  on(body, o.lid, soft(0.37, 0.13, 0.27, 0.05, 0, 0.54, 0.23), box(0.23, 0.035, 0.1, 0, 0.25, 0.36));
  on(body, 'bark', ...[-0.1, 0.1].map((x) => box(0.036, 0.27, 0.02, x, 0.27, 0.347)), ...[-0.13, 0.13].map((x) => box(0.05, 0.42, 0.03, x, 0.12, -0.14)), box(0.4, 0.045, 0.3, 0, -0.02, 0.02));
  on(body, 'gold', ...[-0.1, 0.1].map((x) => box(0.05, 0.045, 0.03, x, 0.42, 0.35)));
  on(body, o.roll, new THREE.CylinderGeometry(0.078, 0.078, 0.46, 10).rotateZ(Math.PI / 2).translate(0, -0.03, 0.25));
  on(body, 'bark', ...[-0.13, 0.13].map((x) => new THREE.CylinderGeometry(0.085, 0.085, 0.035, 10).rotateZ(Math.PI / 2).translate(x, -0.03, 0.25)));
  on(body, 'lead', new THREE.CylinderGeometry(0.036, 0.036, 0.16, 8).translate(0.205, 0.29, 0.22)); // bottle

  const head = new THREE.Group();
  head.position.set(0, 0.73, -0.04);
  head.rotation.x = 0.12;
  body.add(head);
  on(head, 'skin', ball(0.1, 0, 0, 0, 0.92, 1.12, 1), taper(0.05, 0.056, 0.13, -0.06, 0.01), ball(0.026, -0.097, -0.01, 0.005), ball(0.026, 0.097, -0.01, 0.005));
  on(head, o.hair, ball(0.106, 0, 0.012, 0.018, 0.94, 0.98, 0.98));
  on(head, o.lid, new THREE.TorusGeometry(0.075, 0.034, 6, 12).rotateX(Math.PI / 2).translate(0, -0.14, 0)); // scarf
  if (o.brim) {
    on(head, o.hat, new THREE.CylinderGeometry(0.21, 0.2, 0.022, 16).translate(0, 0.05, 0), new THREE.CylinderGeometry(0.092, 0.115, 0.12, 14).translate(0, 0.11, 0));
    on(head, 'bark', new THREE.CylinderGeometry(0.117, 0.119, 0.036, 14).translate(0, 0.075, 0));
  } else {
    on(head, o.hat, new THREE.SphereGeometry(0.112, 12, 8, 0, 6.2832, 0, 1.5).scale(0.98, 1.15, 1.02).translate(0, 0.045, 0.006), ball(0.036, 0, 0.19, 0.01));
    on(head, o.coat, new THREE.CylinderGeometry(0.117, 0.119, 0.05, 14).translate(0, 0.045, 0.006)); // turned-up edge
  }

  const arms = [-1, 1].map((k) => {
    const arm = new THREE.Group();
    arm.position.set(k * 0.215, 0.46, 0);
    arm.rotation.z = k * 0.16;
    on(arm, o.coat, taper(0.07, 0.056, 0.26), ball(0.057, 0, -0.26, 0));
    const fore = new THREE.Group();
    fore.position.y = -0.27;
    fore.rotation.x = 0.7;
    on(fore, o.sleeves ? o.coat : 'skin', taper(0.05, 0.036, 0.21));
    if (!o.sleeves) on(fore, o.coat, taper(0.064, 0.062, 0.06));
    on(fore, 'skin', ball(0.045, 0, -0.24, 0, 0.9, 1.15, 1));
    // one long staff for the brother, two poles for Goran
    if (!o.brim) on(fore, 'dark', new THREE.CylinderGeometry(0.014, 0.012, 1.02, 5).translate(0, -0.4, 0).rotateX(-0.5).translate(0, -0.2, 0));
    else if (k === 1) on(fore, 'wood', new THREE.CylinderGeometry(0.02, 0.016, 1.5, 6).translate(0, -0.18, 0).rotateX(-0.6).translate(0, -0.24, 0));
    arm.add(fore);
    body.add(arm);
    return arm;
  });

  g.add(shade(0.68, 0.27, 0.42, -0.1));
  g.scale.setScalar(o.size);
  return { g, legs, arms };
}

const hikers = (kit: Kit): [Walker, Walker] => [
  hiker(kit, { coat: 'cream', pack: 'red', lid: 'red', roll: 'teal', trousers: 'dark', socks: 'red', hat: 'red', hair: 'bark', brim: false, sleeves: false, size: 1.6 }),
  hiker(kit, { coat: 'teal', pack: 'gold', lid: 'wood', roll: 'red', trousers: 'wood', socks: 'cream', hat: 'path', hair: 'dark', brim: true, sleeves: true, size: 1.68 }),
];

/** A corgi: long and low, big ears, white socks and a large white behind. */
function dog({ add, material }: Kit): Dog {
  const mats = new Map<Ramp, THREE.Material>();
  const coat = (r: Ramp) => mats.get(r) ?? mats.set(r, material(r)).get(r)!;
  const on = (parent: THREE.Object3D, ramp: Ramp, ...parts: THREE.BufferGeometry[]) => add(join(parts), coat(ramp), parent, false);
  const ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z);
  const group = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };

  const g = new THREE.Group();
  const rig = group(g, 0, 0, 0);
  const LEG = 0.21; // from the ground to where the legs start
  const low = 0.09; // how much closer to the ground than a dog with proper legs
  const body = group(rig, 0, LEG, -0.32);
  const trunk = group(body, 0, -LEG - low, 0.32);
  on(trunk, 'fur', ball(0.2, 0, 0.42, 0, 1, 0.95, 2.3), ball(0.237, 0, 0.425, 0.27, 1.04, 1, 1.05), ball(0.19, 0, 0.45, -0.3), ball(0.13, 0, 0.56, -0.42, 1, 1.3, 1));
  on(trunk, 'cream', ball(0.17, 0, 0.36, -0.38, 1, 1.1, 0.9), ball(0.17, 0, 0.32, 0, 0.9, 0.8, 2), ...[-1, 1].map((k) => ball(0.115, k * 0.1, 0.37, 0.44, 1, 1.25, 0.72)));
  on(trunk, 'red', new THREE.TorusGeometry(0.135, 0.028, 6, 14).rotateX(Math.PI / 2 - 0.5).translate(0, 0.6, -0.43));

  const legs = [[-0.11, -0.32], [0.11, -0.32], [-0.13, 0.29], [0.13, 0.29]].map(([x, z]) => {
    const leg = group(rig, x, LEG, z);
    on(leg, 'fur', ball(0.085, 0, 0, 0, 0.95, 1.05, 1.1));
    on(leg, 'cream', new THREE.CylinderGeometry(0.054, 0.05, 0.16, 8).translate(0, -0.1, 0), ball(0.06, 0, -0.18, -0.025, 1, 0.6, 1.3));
    return leg;
  });

  const tail = group(trunk, 0, 0.57, 0.46);
  on(tail, 'fur', ball(0.07, 0, 0.1, 0.05, 0.9, 1.9, 0.9));
  on(tail, 'cream', ball(0.055, 0, 0.23, 0.07, 0.9, 1.2, 0.9));

  const head = group(trunk, 0, 0.76, -0.5);
  on(head, 'fur', ball(0.16, 0, 0, 0, 1.05, 0.95, 1), ...[-1, 1].map((k) => new THREE.ConeGeometry(0.085, 0.24, 8).scale(1, 1, 0.5).rotateZ(-k * 0.22).translate(k * 0.115, 0.2, 0.02)));
  on(head, 'skin', ...[-1, 1].map((k) => new THREE.ConeGeometry(0.05, 0.16, 6).scale(1, 1, 0.4).rotateZ(-k * 0.22).translate(k * 0.112, 0.18, -0.02)));
  on(head, 'cream', ball(0.085, 0, -0.045, -0.15, 0.95, 0.8, 1.5), ball(0.05, 0, 0.07, -0.13, 0.6, 1.5, 0.7), ball(0.1, 0, -0.1, -0.04, 1.2, 0.7, 1));
  on(head, 'dark', ball(0.034, 0, -0.02, -0.28), ball(0.022, -0.075, 0.03, -0.135), ball(0.022, 0.075, 0.03, -0.135));

  g.add(shade(0.42, 0.42, 0.18, 0));
  g.scale.setScalar(1.215);
  return { g, rig, body, legs, head, tail };
}

async function build(kit: Kit) {
  const { material, clump, scatter, place, height, leaves, needles, rnd, breathe } = kit;
  masonry(kit);
  await breathe();
  const bark = material('bark', 'bark');
  const broad = material('bush', 'leaf', false, leaves);
  const dark = material('pine', 'leaf', false, needles);
  const at = (z: number, d: number, s: number, sink = 0.3): Spot => ({ x: pathX(z) + d, z, y: height(pathX(z) + d, z) - sink, s, r: z * 1.7 });

  /* oaks: thick, leaning trunks and wide crowns, a few of them framing the view */
  for (let v = 0; v < 3; v++) {
    const wood = [branch([[0, -0.6, 0], [0.12, 1.2, 0], [-0.18, 2.8, 0.1], [0.1, 4.6, 0]], 0.62, 0.3, 9)];
    const crown: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 5; i++) wood.push(branch([[0, 0.9, 0], [Math.cos(i * 1.3) * 0.5, 0.25, Math.sin(i * 1.3) * 0.5], [Math.cos(i * 1.3) * 1.15, -0.3, Math.sin(i * 1.3) * 1.15]], 0.34, 0.12, 5));
    await breathe();
    const limbs = 7;
    for (let i = 0; i < limbs; i++) {
      const a = (i / limbs) * 6.2832 + v + rnd() * 0.5;
      const reach = 2.3 + rnd() * 1.7;
      const up = 5 + rnd() * 1.8;
      const [x, z] = [Math.cos(a) * reach, Math.sin(a) * reach];
      wood.push(branch([[0, 3 + rnd() * 1.2, 0], [x * 0.4, up - 1.2, z * 0.4], [x * 0.75, up - 0.3, z * 0.75], [x, up, z]], 0.24, 0.07, 5));
      const s = 1.25 + rnd() * 0.5;
      crown.push(clump(s * 1.15, s * 0.72, s * 1.15, x, up + 0.35, z, 44, 0.5));
      crown.push(clump(s * 0.7, s * 0.5, s * 0.7, x * 1.35, up - 0.35, z * 1.35, 24, 0.42));
    }
    crown.push(clump(2.3, 1.3, 2.3, 0, 7.2, 0, 80, 0.6), clump(1.4, 0.9, 1.4, 0.5, 8.3, 0.3, 40, 0.5));
    await breathe();
    const spots = place(16, 7, 24, 0.7, 1.15, 1);
    if (v === 0) spots.push(at(-14, 7.4, 1.6), at(-84, 10.5, 1.75), at(-152, -8, 1.6));
    if (v === 1) spots.push(at(-44, -8, 1.6));
    await breathe();
    scatter([[mergeGeometries(wood), bark], [mergeGeometries(crown), broad]], spots);
  }

  /* cypresses around the monastery */
  const cypress = mergeGeometries([clump(0.75, 3.4, 0.75, 0, 3.7, 0, 90, 0.42), clump(0.5, 1.6, 0.5, 0, 6.6, 0, 30, 0.34)]);
  scatter([[cypress, dark]], [[-14.5, 4, 1], [-12.5, -6, 1.25], [-5, -13, 1.35], [6, -12, 1.5], [21, 2, 1.3], [23, -7, 1.15]].map(([dx, dz, s]) => {
    const [x, z] = [MONASTERY.x + dx, MONASTERY.z + dz];
    return { x, z, y: height(x, z) - 0.2, s, r: dx };
  }));

  /* woods on the hills to the left and in the valley */
  const round = mergeGeometries([clump(1.5, 1.35, 1.5, 0, 1.3, 0, 26, 0.7), clump(1, 0.9, 1, 1.1, 0.9, 0.6, 14, 0.55)]);
  const spruce = mergeGeometries([0, 1, 2, 3].map((i) => clump(1.25 - i * 0.3, 0.75, 1.25 - i * 0.3, 0, 0.9 + i * 1.15, 0, 18 - i * 3, 0.5)));
  const woods: Spot[][] = [[], []];
  for (let i = 0; i < 2600; i++) {
    if (i % 200 === 0) await breathe();
    const z = mix(-62, -300, rnd());
    const d = -mix(17, 108, rnd() ** 0.8);
    const x = pathX(Math.max(z, -201)) + d;
    if (clear(x, z)) continue;
    if (noise(x * 0.06, z * 0.06 + 50) < 0.3) continue; // clearings
    woods[noise(x * 0.045 + 9, z * 0.045) > 0.62 ? 1 : 0].push({ x, z, y: height(x, z) - 0.4, s: mix(0.9, 2.1, rnd()) * smooth(-10, -40, d) + 0.4, r: rnd() * 6.28 });
  }
  scatter([[round, broad]], woods[0], true, true);
  await breathe();
  scatter([[spruce, dark]], woods[1], true, true);
}

/* ---- the style ----------------------------------------------------------- */

export const PIXEL_ART: HikeStyle = {
  pixel: (width) => (width < 600 ? 2 : 3),
  samples: 3,
  fps: 24,
  // shade is cool, light is warm
  ramps: {
    grass: ['#27484a', '#3a6a47', '#5c8c42', '#86a74b', '#b3c062'],
    path: ['#5b3f3e', '#8c6249', '#b78a5f', '#d8b284', '#efd6a8'],
    rock: ['#2f2d44', '#514a5c', '#7b6a69', '#a98d76', '#d6b996'],
    pine: ['#122c37', '#1c4543', '#316247', '#57834a', '#8fa551'],
    bush: ['#1d3f42', '#33623f', '#5b8740', '#93a945', '#ccc65b'],
    bark: ['#2a1f30', '#4b323a', '#73493c', '#9c6a48', '#c49463'],
    wall: ['#6d6a80', '#9d949a', '#cdbfa5', '#ecdfb9', '#fdf4d6'],
    roof: ['#6a2b36', '#9d3d31', '#cc5a33', '#e67f42', '#f5a964'],
    lead: ['#294a60', '#3e6f80', '#5d979f', '#8fbfb6', '#c9e3cf'],
    wood: ['#33232c', '#5a3d36', '#855d44', '#ad8258', '#d3ab78'],
    dark: ['#1b1928', '#2b2737', '#413a47', '#5a5055', '#77695f'],
    gold: ['#75482c', '#a87336', '#d59f47', '#efc766', '#fbe7a0'],
    skin: ['#6e3d38', '#a4644c', '#cf906a', '#e9b58c', '#f7d3ae'],
    red: ['#5c1430', '#931f30', '#c93532', '#e8583b', '#f78b57'],
    teal: ['#1a3350', '#25527a', '#3578a0', '#5aa3bb', '#9acfcf'],
    cream: ['#7a7590', '#aba3a6', '#d6cbb0', '#f0e5c2', '#fff8e0'],
    fur: ['#5e2f2c', '#96502f', '#c97a38', '#e8a450', '#f8cf86'],
  },
  lights: {
    day: {
      sky: ['#bfe3d8', '#7cc8cf', '#3f9fbe', '#2683ad'],
      cloud: ['#8fbcc8', '#d3e3d3', '#fffaea'],
      fog: '#98c9cf', hill: '#3f7f9c', tint: '#ffffff', sun: 1, night: 0,
      grade: { shade: '#7a7f8a', light: '#88837a', punch: 0.1, colour: 1.05, haze: 0.26 },
    },
    dawn: {
      sky: ['#fbdcb0', '#f3b9a4', '#b9a4c2', '#7c93c4'],
      cloud: ['#b49bb8', '#f1c3b0', '#fff0cf'],
      fog: '#d9b9b8', hill: '#7f7da8', tint: '#ffe6cf', sun: 0.9, night: 0.12,
      grade: { shade: '#7e7a8a', light: '#8a827a', punch: 0.1, colour: 1.04, haze: 0.4 },
    },
    dusk: {
      sky: ['#fcc083', '#ee8f7c', '#a7739a', '#5a5f9c'],
      cloud: ['#8d6a94', '#e08f82', '#ffd59a'],
      fog: '#c08a90', hill: '#5e5c8e', tint: '#f5bf9d', sun: 0.85, night: 0.35,
      grade: { shade: '#7c768c', light: '#88827b', punch: 0.1, colour: 1.03, haze: 0.32 },
    },
    night: {
      sky: ['#3d6590', '#2b4a7c', '#1f3563', '#182850'],
      cloud: ['#2f4d7d', '#4a6d9b', '#86a9c4'],
      fog: '#34567f', hill: '#223c66', tint: '#5f7fb8', sun: 0.7, night: 1,
      grade: { shade: '#787d8c', light: '#84827e', punch: 0.08, colour: 1.05, haze: 0.28 },
    },
  },
  common: COMMON,
  kinds: KINDS,
  surfaces: {
    terrain: { size: 0.35, bump: 0.2, rough: 0.9, shine: 0.3 },
    rock: { size: 0.4, bump: 0.8, rough: 0.8, shine: 0.25 },
    bark: { size: 0.6, bump: 0.8, rough: 0.9, shine: 0.4 },
    plaster: { size: 0.22, bump: 0.25, rough: 0.9, shine: 0.12 },
    roof: { size: 0.4, bump: 0.5, rough: 0.7, shine: 0.35 },
    path: { size: 0.4, bump: 0.5, rough: 0.75, shine: 0.5 },
    wood: { size: 0.5, bump: 0.5, rough: 0.75, shine: 0.4 },
    lead: { size: 0.25, bump: 0.25, rough: 0.35, shine: 0.9 },
    gold: { size: 0.4, bump: 0.2, rough: 0.25, shine: 1 },
    red: { size: 1.4, bump: 0.25, rough: 0.7, shine: 0.4 },
    teal: { size: 1.4, bump: 0.25, rough: 0.7, shine: 0.4 },
    cream: { size: 1.4, bump: 0.2, rough: 0.9, shine: 0.3 },
  },
  sky: SKY,
  post: POST,
  build,
  hikers,
  dog,
  clear,
};
