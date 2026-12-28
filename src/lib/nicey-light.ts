/**
 * The light from nicey.studio, drawn small. The shader and the colours come
 * from the studio's Light tool (nicey.studio/tools/light), cut down to its
 * dark blue frame.
 *
 * Loaded on demand by NiceyAnatomy, the first time the popover opens.
 */
const RAMP =
  '#00070c #001421 #022742 #0f3956 #1e4968 #2d5979 #3c6a8a #4b7a9b #5b8aac #6a9abc #7caacc #8cbada #9dc9e9 #b0d9f6 #c9e6fa #e6f3fd #f3fafe'
    .split(' ')
    .flatMap((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));

// The five folds of the studio's own pose: where each one sits, how wide it
// is, and how it drifts.
const FOLDS = [
  [1.0605, 1.2795, 0.4046, 0.0004, 1.2, 0.1604, -2.2395, 1.4203],
  [0.3379, 0.0382, 0.623, -0.0358, 0.3359, 0.1876, -4.3182, 0.982],
  [1.0547, 0.434, 0.5566, 0.2088, 1.2, 0.1748, 2.5417, 0.9717],
  [1.2536, 0.3578, 0.4914, 0.3445, 0.2182, 1.2, -1.6612, 1.1617],
  [-0.2621, 0.0671, -0.4586, -0.5761, 0.486, 0.2337, 3.2482, 1.175],
];
const WAVES = [
  [1, 0.13, 3.1],
  [1, 0.52, 2.6],
  [2, 0.81, 4.0],
  [1, 0.34, 3.6],
  [1, 0.67, 2.3],
];

const VERTEX = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uSize, uGlow;
uniform vec4 uA[5], uB[5], uPull[3];
uniform vec3 uWave[5], uRamp[17];
uniform float uPhase, uDpr;
uniform int uFrame;
out vec4 color;
const float TAU = 6.2831853;

float hash(ivec2 p, int f) {
  uvec3 v = uvec3(p.x, p.y, f) * uvec3(1597334677u, 3812015801u, 2798796415u);
  uint n = (v.x ^ v.y ^ v.z) * 1597334677u;
  n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  return float(n >> 8) / 16777215.;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 q = px / uSize * vec2(1.875, 1.);

  // each pull drags the curtain around one point
  for (int i = 2; i >= 0; i--) {
    vec2 r = (q - uPull[i].xy) / .45;
    q -= uPull[i].zw * exp(-dot(r, r));
  }
  q.y -= .1; // keeps the top dark, where the words are

  float s = -3.0189 + .4379 * q.x + 4.3391 * q.y;
  for (int i = 0; i < 5; i++) {
    vec4 a = uA[i], b = uB[i];
    vec3 w = uWave[i];
    float turn = TAU * (w.x * uPhase + w.y), rest = TAU * w.y;
    vec2 p = q - a.xy;
    float t = a.z + .035 * (sin(turn) - sin(rest));
    vec2 dir = vec2(cos(t), sin(t));
    float along = dot(p, dir);
    float d = dot(p, vec2(-dir.y, dir.x)) + a.w * along * along;
    d += .045 * (cos(turn) - cos(rest));
    d += .03 * (sin(along * w.z - turn) - sin(along * w.z - rest));
    float across = d / (d > 0. ? b.x : b.y);
    float len = along / b.w;
    s += b.z * (1. + .18 * (sin(turn + 1.) - sin(rest + 1.))) * exp(-across * across - len * len);
  }

  float l = 1. / (1. + exp(-s));
  // the white light behind the logo
  float glow = 1. - smoothstep(.04, .5, distance(px, uGlow) / sqrt(uSize.x * uSize.y));
  l = 1. - (1. - l) * (1. - glow);
  // behind the words the light is less than half as bright: the folds still
  // show, and white text keeps 4.5:1 wherever they drift
  float words = 1. - smoothstep(0., 56., length(max(px / uDpr - vec2(204., 84.), 0.)));
  l *= mix(1., .44, words);
  float k = clamp(l, 0., 1.) * 16.;
  int i = min(int(k), 15);
  vec3 c = mix(mix(uRamp[i], uRamp[i + 1], k - float(i)), vec3(1.), glow * glow * (1. - words));
  c += (hash(ivec2(px / max(1., uDpr * .5)), uFrame) - .5) * .046 * (1. - .45 * l);
  color = vec4(c, 1.);
}`;

/** Where the logo rests in the window, as a share of its width and height. */
const REST = { x: 0.84, y: 0.7 };
/** How far the logo follows the pointer. Small, so it never reaches the words. */
const REACH = { x: 0.1, y: 0.12 };
const SETTLE_MS = 1400;
const LOOP_MS = 16000;

export interface NiceyLight {
  open(): void;
  close(): void;
}

/** Draws into `view`, and moves `logo` with the light. Null without WebGL 2. */
export function createNiceyLight(view: HTMLElement, logo: HTMLElement): NiceyLight | null {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;

  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform4fv(at('uA'), FOLDS.flatMap((f) => f.slice(0, 4)));
  gl.uniform4fv(at('uB'), FOLDS.flatMap((f) => f.slice(4)));
  gl.uniform3fv(at('uWave'), WAVES.flat());
  gl.uniform3fv(at('uRamp'), RAMP);
  const uSize = at('uSize');
  const uGlow = at('uGlow');
  const uPull = at('uPull');
  const uPhase = at('uPhase');
  const uDpr = at('uDpr');
  const uFrame = at('uFrame');

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, on: false }; // 0 to 1 across the window
  const light = { ...REST };
  const hand = { x: 0.5, y: 0.5, dx: 0, dy: 0 }; // the pull under the pointer
  let raf = 0;
  let openedAt = 0;
  let last = 0;
  let phase = 0;

  function draw(tangle: number) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    // clientWidth, not the bounding box: it stays put while the popover scales
    const w = Math.round(view.clientWidth * dpr);
    const h = Math.round(view.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl!.viewport(0, 0, w, h);
    }
    gl!.uniform2f(uSize, w, h);
    gl!.uniform2f(uGlow, light.x * w, light.y * h);
    gl!.uniform1f(uPhase, phase);
    gl!.uniform1f(uDpr, dpr);
    gl!.uniform1i(uFrame, still.matches ? 0 : Math.floor(last / 83) % 97);
    gl!.uniform4fv(uPull, [
      // two pulls tangle the folds; they let go as the light settles
      0.5, 0.75, 0.7 * tangle, -0.75 * tangle,
      1.3, 0.35, -0.8 * tangle, 0.6 * tangle,
      hand.x * 1.875, hand.y, hand.dx, hand.dy,
    ]);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    logo.style.transform = `translate(${(light.x - REST.x) * view.clientWidth}px, ${(light.y - REST.y) * view.clientHeight}px)`;
  }

  function frame(now: number) {
    const dt = Math.min(now - last, 50);
    last = now;
    phase = (phase + dt / LOOP_MS) % 1;
    const settled = Math.min(1, (now - openedAt) / SETTLE_MS);

    const ease = 1 - Math.exp(-dt / 160);
    const to = pointer.on
      ? { x: REST.x + (pointer.x - 0.5) * 2 * REACH.x, y: REST.y + (pointer.y - 0.5) * 2 * REACH.y }
      : REST;
    light.x += (to.x - light.x) * ease;
    light.y += (to.y - light.y) * ease;
    // the curtain trails the pointer, then falls back into place
    if (pointer.on) {
      const lagX = pointer.x - hand.x;
      const lagY = pointer.y - hand.y;
      hand.x += lagX * ease;
      hand.y += lagY * ease;
      hand.dx += (lagX * 1.1 - hand.dx) * ease;
      hand.dy += (lagY * 0.9 - hand.dy) * ease;
    } else {
      hand.dx *= 1 - ease;
      hand.dy *= 1 - ease;
    }
    draw((1 - settled) ** 3);
    raf = requestAnimationFrame(frame);
  }

  view.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = view.getBoundingClientRect();
    pointer.x = (e.clientX - box.left) / box.width;
    pointer.y = (e.clientY - box.top) / box.height;
    if (!pointer.on) {
      // the pull starts where the pointer enters, so nothing jumps
      hand.x = pointer.x;
      hand.y = pointer.y;
    }
    pointer.on = true;
  });
  view.addEventListener('pointerleave', () => (pointer.on = false));

  // the still gradient underneath takes over if the graphics context is lost
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(raf);
    raf = 0;
    canvas.remove();
  });
  view.prepend(canvas);

  return {
    open() {
      if (raf || !canvas.isConnected) return;
      if (still.matches) return draw(0);
      openedAt = last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    close() {
      cancelAnimationFrame(raf);
      raf = 0;
      pointer.on = false;
    },
  };
}
