/**
 * Pixel world — the field as a place you stand in, first person, in three.js.
 *
 * The camera stands at eye height on the terrain and looks toward the
 * horizon. Drag to look around, WASD or the arrow keys to walk (shift runs);
 * the eye rides the ground, rising over hills and dipping into valleys. The
 * world wraps, so the window of columns drawn is always centred on the
 * walker and fog hides its far edge. One directional key light with soft
 * shadow maps follows along; at night the peach peaks carry glowing caps.
 *
 * Skill islands: hover an island (tap on touch) and its skill floats above
 * the spot you point at, level with the island's top, in the label element
 * the host passes in. (Not the island's centre, as in 2D: in first person a
 * big island's centre is often behind you.) The island
 * itself is never restyled.
 *
 * Loaded on demand (dynamic import) so three.js never reaches pages that
 * don't open this view.
 */
import * as THREE from 'three';
import { colorAt, peakness, type Island, type Light, type RGB, type World, type WorldTheme } from './pixel-world';

export interface ThreeOptions {
  /** plain text element the hovered island's skill is written into */
  label?: HTMLElement | null;
  /** CSS touch-action on the canvas; 'pan-y' keeps page scrolling on phones */
  touchAction?: string;
}

export interface ThreeRenderer {
  render(t: number): void;
  /** client px inside the canvas → cell coordinates, or null */
  pick(px: number, py: number): { x: number; y: number } | null;
  resize(): void;
  /** stroll on its own while nobody is steering */
  setAutoWalk(on: boolean): void;
  dispose(): void;
  canvas: HTMLCanvasElement;
}

const GAP = 0.035; // open share of each cell — the 1px grid, in 3D
const SINK = 0.09; // flat ground sits this much lower than in the model, so the grid reads as a seam, not a trench
const PEAK_GLOW = 0.15; // peakness above which a column gets a glowing cap
const EYE = 1.1; // eye height above the ground, in cells
const WALK = 4; // cells per second
const RUN = 10;
const STROLL = 1.4; // auto walk
const LOOK = 0.0035; // radians per dragged px
const PITCH_MAX = 1.1;
const IDLE_BEFORE_STROLL = 2.5; // seconds after the last input
const FOG_NEAR = 10;
const FOG_FAR = 46;
const SHADOW_SPAN = 34;
const HOVER_EVERY = 0.1; // seconds between hover raycasts
const TOUCH_HOLD = 2.5; // seconds a tapped island's label stays
const LABEL_LIFT = 0.6; // cells above the island's top

export function createThreeRenderer(
  host: HTMLElement,
  world: World,
  getTheme: () => WorldTheme,
  getLight: () => Light,
  opts: ThreeOptions = {},
): ThreeRenderer {
  const { cols, rows } = world;
  const N = cols * rows;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  host.appendChild(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.tabIndex = 0; // keyboard walking needs focus
  canvas.style.outline = 'none';
  canvas.style.touchAction = opts.touchAction ?? 'none';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 200);
  camera.rotation.order = 'YXZ';

  // the walker: position in cells (x along cols, z along rows), look angles
  const me = { x: cols / 2, z: rows / 2, y: EYE + 1, yaw: Math.PI * 0.25, pitch: -0.12 };

  // lights
  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  const key = new THREE.DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -SHADOW_SPAN,
    right: SHADOW_SPAN,
    top: SHADOW_SPAN,
    bottom: -SHADOW_SPAN,
    near: 1,
    far: 200,
  });
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);

  // floor under everything, following the walker into the fog
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = false; // soft shadow bleed darkened every seam into a trench
  scene.add(floor);

  // the columns: unit box with its base on y = 0, scaled per instance
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const colMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  const columns = new THREE.InstancedMesh(box, colMat, N);
  columns.castShadow = true;
  columns.receiveShadow = true;
  columns.frustumCulled = false; // instances move with the walker
  columns.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(columns);

  // night: thin unlit caps on the peach peaks, so they read as lit from within
  const cap = new THREE.BoxGeometry(1, 0.04, 1);
  const capMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false });
  const caps = new THREE.InstancedMesh(cap, capMat, N);
  caps.frustumCulled = false;
  caps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(caps);

  // colour buffers exist before the first compile, so the shaders include them
  columns.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  caps.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();
  const setRGB = (c: THREE.Color, v: RGB) => c.setRGB(v[0] / 255, v[1] / 255, v[2] / 255, THREE.SRGBColorSpace);

  // sky: a vertical gradient behind everything, horizon colour = fog colour
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 2;
  skyCanvas.height = 256;
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;

  let themeSeen: WorldTheme | null = null;
  const applyTheme = (theme: WorldTheme) => {
    themeSeen = theme;
    const css = (c: RGB) => `rgb(${c.map(Math.round).join(',')})`;
    const g = skyCanvas.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, css(theme.skyTop));
    grad.addColorStop(0.55, css(theme.skyHorizon));
    grad.addColorStop(1, css(theme.skyHorizon));
    g.fillStyle = grad;
    g.fillRect(0, 0, 2, 256);
    skyTex.needsUpdate = true;
    scene.background = skyTex;
    scene.fog = new THREE.Fog(setRGB(new THREE.Color(), theme.skyHorizon), FOG_NEAR, FOG_FAR);
    setRGB(floorMat.color, theme.stops[0]);
    setRGB(hemi.color, theme.ambient);
    setRGB(hemi.groundColor, theme.ground);
    hemi.intensity = theme.ambientIntensity * 2.2;
    setRGB(key.color, theme.sun);
    key.intensity = theme.sunIntensity * 3;
    caps.visible = theme.night;
  };

  // ---- walking ------------------------------------------------------------
  const wrap = (v: number, n: number) => ((v % n) + n) % n;
  const heightAt = (x: number, z: number) =>
    world.heights[wrap(Math.floor(z), rows) * cols + wrap(Math.floor(x), cols)] - SINK;
  // the tallest column within reach, so the eye never sinks into a side
  const REACH = [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]];
  const groundAt = (x: number, z: number) => {
    let h = 0;
    for (const [dx, dz] of REACH) h = Math.max(h, heightAt(x + dx, z + dz));
    return h;
  };

  const WALK_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'];
  const keys = new Set<string>();
  let lastInput = -Infinity;
  let autoWalk = true;
  let touchWalk = false;
  const now = () => performance.now() / 1000;

  const onKey = (e: KeyboardEvent, down: boolean) => {
    const k = e.key.toLowerCase();
    if (!WALK_KEYS.includes(k)) return;
    if (k.startsWith('arrow')) e.preventDefault(); // don't scroll the page
    if (down) keys.add(k);
    else keys.delete(k);
    lastInput = now();
  };
  const keyDown = (e: KeyboardEvent) => onKey(e, true);
  const keyUp = (e: KeyboardEvent) => onKey(e, false);
  const blur = () => keys.clear();
  canvas.addEventListener('keydown', keyDown);
  canvas.addEventListener('keyup', keyUp);
  canvas.addEventListener('blur', blur);

  // drag to look; two fingers held walk forward
  const pointers = new Map<number, { x: number; y: number }>();
  // hover point for skill labels, canvas px; touch keeps it for a moment
  let hoverAt: { x: number; y: number } | null = null;
  let hoverUntil = Infinity;
  const toCanvas = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onHover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    hoverAt = toCanvas(e);
    hoverUntil = Infinity;
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') hoverAt = null;
  };
  canvas.addEventListener('pointermove', onHover);
  canvas.addEventListener('pointerleave', onLeave);

  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') {
      hoverAt = toCanvas(e);
      hoverUntil = now() + TOUCH_HOLD;
      lastHover = -Infinity; // read the island under the finger right away
    }
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    touchWalk = pointers.size >= 2;
    lastInput = now();
  };
  const onMove = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (pointers.size === 1) {
      me.yaw -= (e.clientX - p.x) * LOOK;
      me.pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, me.pitch - (e.clientY - p.y) * LOOK));
    }
    p.x = e.clientX;
    p.y = e.clientY;
    lastInput = now();
  };
  const onUp = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    touchWalk = pointers.size >= 2;
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  let lastT = -1;
  const step = (t: number) => {
    const dt = lastT < 0 ? 0 : Math.min(0.1, t - lastT);
    lastT = t;
    const has = (...k: string[]) => k.some((x) => keys.has(x));
    let fwd = (has('w', 'arrowup') || touchWalk ? 1 : 0) - (has('s', 'arrowdown') ? 1 : 0);
    const side = (has('d') ? 1 : 0) - (has('a') ? 1 : 0);
    const turn = (has('arrowleft') ? 1 : 0) - (has('arrowright') ? 1 : 0);
    me.yaw += turn * 1.6 * dt;
    let speed = has('shift') ? RUN : WALK;
    if (autoWalk && !fwd && !side && !turn && t - lastInput > IDLE_BEFORE_STROLL) {
      fwd = 1;
      speed = STROLL;
      me.yaw += Math.sin(t * 0.07) * 0.05 * dt; // a lazy wander
      me.pitch += (-0.12 - me.pitch) * Math.min(1, dt * 0.5);
    }
    // forward is -z in camera space; yaw turns it around the up axis
    const sx = -Math.sin(me.yaw);
    const sz = -Math.cos(me.yaw);
    me.x = wrap(me.x + (sx * fwd - sz * side) * speed * dt, cols);
    me.z = wrap(me.z + (sz * fwd + sx * side) * speed * dt, rows);
    const target = groundAt(me.x, me.z) + EYE;
    me.y += (target - me.y) * Math.min(1, dt * 6);
  };

  // ---- skill label -------------------------------------------------------
  const label = opts.label ?? null;
  let lastHover = -Infinity;
  let hovered: Island | null = null;
  let hoverCell = 0;
  let shown: Island | null = null;
  let labelW = 0;
  let labelH = 0;
  const anchor = new THREE.Vector3();
  const updateLabel = (t: number) => {
    if (!label) return;
    if (hoverAt && now() > hoverUntil) hoverAt = null;
    if (t - lastHover > HOVER_EVERY) {
      lastHover = t;
      const hit = hoverAt ? pickCell(hoverAt.x, hoverAt.y) : null;
      hovered = hit === null ? null : world.islandAt(hit);
      if (hit !== null) hoverCell = hit;
    }
    // an island can dissolve while hovered
    if (hovered && !world.islands.includes(hovered)) hovered = null;
    if (!hovered) {
      label.classList.remove('is-on');
      shown = null;
      return;
    }
    if (hovered !== shown) {
      label.textContent = hovered.skill;
      labelW = label.offsetWidth;
      labelH = label.offsetHeight;
      shown = hovered;
    }
    // the pointed-at cell's copy nearest the walker, just above the island's top
    const cx = (hoverCell % cols) + 0.5;
    const cz = Math.floor(hoverCell / cols) + 0.5;
    const ax = cx + Math.round((me.x - cx) / cols) * cols;
    const az = cz + Math.round((me.z - cz) / rows) * rows;
    anchor.set(ax, Math.max(0.02, hovered.top - SINK) + LABEL_LIFT, az).project(camera);
    if (anchor.z > 1) {
      label.classList.remove('is-on'); // behind the eye
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(rect.width - labelW - 8, Math.max(8, ((anchor.x + 1) / 2) * rect.width - labelW / 2));
    const y = Math.min(rect.height - labelH - 8, Math.max(8, ((1 - anchor.y) / 2) * rect.height - labelH));
    label.style.transform = `translate(${x | 0}px, ${y | 0}px)`;
    label.classList.add('is-on');
  };

  // ---- drawing ------------------------------------------------------------
  const render = (t: number) => {
    const theme = getTheme();
    if (theme !== themeSeen) applyTheme(theme);
    step(t);

    camera.position.set(me.x, me.y, me.z);
    camera.rotation.set(me.pitch, me.yaw, 0);
    floor.position.set(me.x, 0, me.z);

    // key light rides along so its shadow box always covers the view
    const L = getLight();
    const az = (L.azimuth * Math.PI) / 180;
    const el = (L.elevation * Math.PI) / 180;
    const cx = me.x - Math.sin(me.yaw) * SHADOW_SPAN * 0.6;
    const cz = me.z - Math.cos(me.yaw) * SHADOW_SPAN * 0.6;
    key.target.position.set(cx, 0, cz);
    key.position.set(cx + Math.cos(el) * Math.cos(az) * 80, Math.sin(el) * 80, cz + Math.cos(el) * Math.sin(az) * 80);

    // each cell drawn at its copy nearest the walker, so the wrap is seamless
    let capCount = 0;
    const w = 1 - GAP;
    for (let y = 0; y < rows; y++) {
      const wz = y + 0.5 + Math.round((me.z - y - 0.5) / rows) * rows;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const h = Math.max(0.02, world.heights[i] - SINK);
        const v = world.values[i];
        const wx = x + 0.5 + Math.round((me.x - x - 0.5) / cols) * cols;
        pos.set(wx, 0, wz);
        scl.set(w, h, w);
        columns.setMatrixAt(i, m.compose(pos, q, scl));
        const base = colorAt(theme, v);
        columns.setColorAt(i, setRGB(col, base));

        const p = peakness(v);
        if (theme.night && p > PEAK_GLOW) {
          pos.y = h;
          scl.set(w, 1, w);
          caps.setMatrixAt(capCount, m.compose(pos, q, scl));
          const glow: RGB = [
            Math.min(255, base[0] * (1 + theme.glow * 2.4 * p)),
            Math.min(255, base[1] * (1 + theme.glow * 2.0 * p)),
            Math.min(255, base[2] * (1 + theme.glow * 1.6 * p)),
          ];
          caps.setColorAt(capCount, setRGB(col, glow));
          capCount++;
        }
      }
    }
    columns.instanceMatrix.needsUpdate = true;
    if (columns.instanceColor) columns.instanceColor.needsUpdate = true;
    caps.count = capCount;
    caps.instanceMatrix.needsUpdate = true;
    if (caps.instanceColor) caps.instanceColor.needsUpdate = true;

    renderer.render(scene, camera);
    updateLabel(t);
  };

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  // the cell index under a canvas point, or null
  const pickCell = (px: number, py: number) => {
    const rect = canvas.getBoundingClientRect();
    ndc.set((px / rect.width) * 2 - 1, -(py / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // instances move with the walker: refresh the bounds the raycast tests first
    columns.boundingSphere = null;
    columns.boundingBox = null;
    const hit = ray.intersectObject(columns, false)[0];
    return hit?.instanceId ?? null;
  };
  const pick = (px: number, py: number) => {
    const i = pickCell(px, py);
    if (i === null) return null;
    return { x: (i % cols) + 0.5, y: Math.floor(i / cols) + 0.5 };
  };

  const resize = () => {
    const rect = host.getBoundingClientRect();
    renderer.setSize(rect.width, rect.height, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    camera.aspect = rect.width / Math.max(1, rect.height);
    camera.updateProjectionMatrix();
  };
  resize();

  return {
    render,
    pick,
    resize,
    canvas,
    setAutoWalk(on) {
      autoWalk = on;
    },
    dispose() {
      canvas.removeEventListener('keydown', keyDown);
      canvas.removeEventListener('keyup', keyUp);
      canvas.removeEventListener('blur', blur);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onHover);
      canvas.removeEventListener('pointerleave', onLeave);
      label?.classList.remove('is-on');
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      box.dispose();
      cap.dispose();
      colMat.dispose();
      capMat.dispose();
      floorMat.dispose();
      floor.geometry.dispose();
      skyTex.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
