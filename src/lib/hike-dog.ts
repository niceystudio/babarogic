/**
 * How the corgi behaves. It keeps company with the hikers but has its own plans:
 * it trots along, races ahead and waits with its behind in the air, sniffs at things
 * in the grass, zigzags, does laps around everyone, and sits down when they stop.
 *
 * Its place is kept relative to the hikers (side: right of the path, ahead: in
 * front of Goran), so it never gets lost, however fast the page is scrolled.
 */
import type * as THREE from 'three';

/** legs: front left, front right, back left, back right */
export interface Dog {
  g: THREE.Group;
  rig: THREE.Object3D; // everything but the shade on the ground
  body: THREE.Object3D; // turns at the shoulders
  legs: THREE.Object3D[];
  head: THREE.Object3D;
  tail: THREE.Object3D;
}

export interface Ground {
  pathX(z: number): number;
  height(x: number, z: number): number;
  rocks: { x: number; z: number; r: number }[];
  /** how far right of the path it can go, there is a fence along part of it */
  right(z: number): number;
  end: number; // z where the ridge drops off
  rnd(): number;
}

type Plan = 'heel' | 'ahead' | 'stray' | 'sniff' | 'lap' | 'zigzag' | 'sit';
type Spot = [side: number, ahead: number];

const HIKERS: Spot[] = [[-0.35, 0], [0.35, 1.9]];
const ROOM = 0.95; // how close it gets to someone's legs
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function roam(dog: Dog, ground: Ground) {
  const { pathX, height, rocks, right, end, rnd } = ground;
  const between = (a: number, b: number) => mix(a, b, rnd());

  // it starts at their heels, looking off to the side
  let [side, ahead] = [0.85, -0.75];
  let [vSide, vAhead] = [0, 0];
  let yaw = -0.95; // 0 is up the trail, turning left is positive
  let plan: Plan = 'heel';
  let goals: Spot[] = [[side, ahead]];
  let place: number | undefined; // z of a goal that stays put while the hikers walk on
  let hold = 2; // seconds to stay once there
  let busy = 0; // seconds spent on this plan
  let there = true;
  let gone = 0; // z the hikers were at
  let pace = 0; // their speed, and how long they have been standing
  let rest = 0;
  let stride = 0;
  let speed = 0;
  let clock = -1;
  let old = { x: 0, z: 0 };
  // how far into each pose it is, 0 to 1
  const pose = { sit: 0, sniff: 0, look: 1, bow: 0 };
  let playful = false;
  const headAt = dog.head.position.clone();
  const hipY = dog.legs[2].position.y;
  const bodyY = dog.body.position.y;

  const free = (s: number, a: number, hz: number) => {
    const z = hz - a;
    const x = pathX(z) + s;
    if (s > right(z) || rocks.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 0.55)) return false;
    if (HIKERS.some(([hs, ha]) => Math.hypot(s - hs, a - ha) < ROOM + 0.05)) return false;
    // not where one of the two would hide it from the camera, 14 behind them
    const from = pathX(hz + 14) + 0.4;
    return !HIKERS.some(([hs, ha]) => a > ha && Math.abs((pathX(hz - ha) + hs - from) / (14 + ha) - (x - from) / (14 + a)) * (14 + a) < 0.85);
  };

  const decide = (hz: number) => {
    const room = hz - end; // before the ridge
    const odds: [Plan, number][] =
      rest > 1.2
        ? [['sit', 3], ['sniff', 3], ['ahead', 2.2], ['lap', 1.8]]
        : pace > 2.5
          ? [['heel', 0.7], ['ahead', 3], ['stray', 2.5], ['lap', 2.2], ['zigzag', 2.2]]
          : [['heel', 0.7], ['ahead', 3], ['sniff', 3], ['lap', 2], ['zigzag', 1.6]];
    const open = odds.filter(([p]) => p !== plan && !((p === 'ahead' || p === 'zigzag') && room < 4.5));
    let pick = rnd() * open.reduce((n, [, w]) => n + w, 0);
    plan = (open.find(([, w]) => (pick -= w) < 0) ?? open[0])[0];
    place = undefined;
    busy = 0;
    there = false;
    playful = rnd() < 0.65;

    const near = side < 0 ? -1 : 1;
    const beside = (a: number, b: number) => (near < 0 ? -0.35 : 0) + near * between(a, b); // Goran walks on the left
    const find = (make: () => Spot): Spot => {
      for (let i = 0; i < 12; i++) {
        const spot = make();
        spot[1] = Math.min(spot[1], room);
        if (free(spot[0], spot[1], hz)) return spot;
      }
      return [near < 0 ? -1.4 : 1, -0.4];
    };
    if (plan === 'heel') {
      goals = [find(() => [beside(0.95, 1.3), between(-0.7, 0.1)])];
      hold = between(0.5, 1.4);
    } else if (plan === 'sit') {
      goals = [find(() => [beside(0.95, 1.4), between(-0.6, 0.3)])];
      hold = between(3, 5.5);
    } else if (plan === 'ahead') {
      goals = [find(() => [between(-1.7, 1.7), between(3, 5.6)])];
      hold = between(1.4, 3);
      if (pace < 2.5) place = hz - goals[0][1];
    } else if (plan === 'stray') {
      goals = [find(() => [-near * between(1.5, 2.7), between(0, 2.6)])];
      hold = between(0.5, 1.2);
    } else if (plan === 'sniff') {
      const [s, a] = [side, ahead];
      goals = [find(() => {
        const spot: Spot = [(rnd() < 0.5 ? -1 : 1) * between(1.3, 2.3), between(0.2, 3.4)];
        return Math.hypot(spot[0] - s, spot[1] - a) > 1.6 ? spot : [99, 0]; // somewhere new
      })];
      hold = between(1.4, 3);
      place = hz - goals[0][1];
    } else if (plan === 'zigzag') {
      goals = [2.4, 3.4, 4.4, 5.2].map((a, i) => find(() => [near * (i % 2 ? -1 : 1) * between(1.3, 2.4), a + rnd() * 0.5]));
      hold = 0.2;
    } else {
      // once around the two of them, starting on its own side
      goals = [[near * 1.35, 1], [near * 0.8, Math.min(3.6, room)], [-near * 1.5, Math.min(2.2, room)], [-near * 1.35, 0], [near * 0.5, -0.9], [near * 1.1, 0.2]];
      hold = 0.3;
    }
  };

  return (hz: number, t: number) => {
    const dt = clock < 0 ? 0 : clamp(t - clock, 0, 0.1);
    const first = clock < 0;
    clock = t;
    if (first) gone = hz;
    const ease = (rate: number) => 1 - Math.exp(-dt * rate);

    if (dt > 0) {
      pace += (clamp((gone - hz) / dt, -40, 40) - pace) * ease(8);
      rest = Math.abs(pace) < 0.25 ? rest + dt : 0;
      gone = hz;
      busy += dt;

      /* what to do */
      if (place !== undefined) goals[0][1] = hz - place;
      const left = place !== undefined && (ahead < -0.3 + Math.max(0, pace) * 0.2 || ahead > 8);
      if (there) hold -= dt;
      // it goes along with a walk that starts again
      if (left || (there && hold < 0) || busy > 9 || (plan === 'sit' && rest === 0)) decide(hz);

      /* getting there: quicker when far, around people and rocks */
      const goal = goals[0];
      const [dS, dA] = [goal[0] - side, goal[1] - ahead];
      const far = Math.hypot(dS, dA);
      if (far < (goals.length > 1 ? 0.5 : 0.14)) {
        if (goals.length > 1) goals.shift();
        else {
          if (place !== undefined && !there) place = hz - ahead; // stays right here
          there = true;
        }
      }
      const top = plan === 'lap' || plan === 'ahead' || plan === 'zigzag' ? 7.2 : plan === 'sniff' ? 5 : 4;
      const go = Math.min(top + (ahead < -1 ? 3 : 0), far * (goals.length > 1 ? 9 : 3.2)) / Math.max(far, 0.001);
      let [wS, wA] = [dS * go, dA * go - (place !== undefined ? pace : 0)];
      const z0 = hz - ahead;
      const x0 = pathX(z0) + side;
      const dodge = (oS: number, oA: number, r: number) => {
        const m = Math.max(0.05, Math.hypot(oS, oA));
        const k = clamp(1 - m / r, 0, 1) * 9;
        const way = oS * dA - oA * dS > 0 ? 1 : -1; // the shorter way round
        wS += ((oS - way * oA * 0.7) / m) * k;
        wA += ((oA + way * oS * 0.7) / m) * k;
      };
      if (!there) {
        HIKERS.forEach(([s, a]) => dodge(side - s, ahead - a, ROOM));
        rocks.forEach((r) => Math.abs(r.z - z0) < 3 && dodge(x0 - r.x, r.z - z0, r.r + 0.5));
      }
      vSide += (wS - vSide) * ease(7);
      vAhead += (wA - vAhead) * ease(7);
      if (there && place !== undefined) [vSide, vAhead] = [0, 0];
      side = clamp(side + vSide * dt, -3, right(z0));
      ahead = clamp(ahead + vAhead * dt, -1.6, Math.max(-0.4, Math.min(9, hz - end)));
      if (there && place !== undefined) ahead = hz - place;
    }

    /* where that is, and how fast it really moves */
    const z = hz - ahead;
    const x = pathX(z) + side;
    if (dt > 0) {
      const [dx, dz] = [(x - old.x) / dt, (z - old.z) / dt];
      speed += (Math.min(30, Math.hypot(dx, dz)) - speed) * ease(12);
      const watch = plan === 'ahead' && there; // turned half back, waiting for them
      const want = speed > 0.45 ? Math.atan2(-dx, -dz) : watch ? (side < 0 ? -2.2 : 2.2) : plan === 'sniff' && there ? yaw + Math.sin(t * 1.3) * 0.25 : yaw;
      yaw = wrap(yaw + clamp(wrap(want - yaw), -11 * dt, 11 * dt) * (speed > 0.45 ? 1 : 0.45));
      stride += Math.min(speed * 3.4, 19) * dt; // short legs, quick steps
    }
    old = { x, z };

    const still = speed < 0.45;
    const run = smooth(3, 6, speed); // from a trot into a gallop
    const move = smooth(0.1, 0.9, speed);
    const bound = run * smooth(1.2, 1.7, Math.abs(side)); // leaps through the tall grass
    pose.sit += ((plan === 'sit' && there && still ? 1 : 0) - pose.sit) * ease(7);
    pose.bow += ((plan === 'ahead' && playful && there && still ? 1 : 0) - pose.bow) * ease(10);
    pose.sniff += ((plan === 'sniff' && there && still ? 1 : 0) - pose.sniff) * ease(8);
    pose.look += ((still && plan !== 'sniff' ? 1 : 0) - pose.look) * ease(6);

    dog.g.position.set(x, height(x, z), z);
    dog.g.rotation.y = yaw;
    const [fx, fz] = [-Math.sin(yaw) * 0.4, -Math.cos(yaw) * 0.4];
    dog.rig.rotation.x = Math.atan2(height(x + fx, z + fz) - height(x - fx, z - fz), 0.8) * 0.8;
    dog.rig.position.y = mix(Math.abs(Math.sin(stride)) * 0.035, Math.max(0, Math.sin(stride)) * 0.17, run) * move + Math.abs(Math.sin(stride * 0.5)) * 0.34 * bound + pose.sit * 0.03 + pose.bow * Math.max(0, Math.sin(t * 5)) * 0.05;
    dog.body.position.y = bodyY - pose.bow * 0.09;
    dog.body.rotation.x = Math.sin(stride + 0.9) * 0.17 * run * (1 + bound * 0.6) - pose.sniff * 0.13 + pose.sit * 0.36 - pose.bow * 0.27;
    dog.body.rotation.z = Math.sin(stride) * 0.06 * move * (1 - run); // the wiggle

    dog.legs.forEach((leg, i) => {
      const back = i > 1;
      const trot = i === 0 || i === 3 ? 0 : Math.PI;
      const gallop = (back ? 2.7 : 0) + (i % 2) * 0.45;
      const swing = Math.sin(stride + mix(trot, gallop, run)) * mix(0.6, 1, run) * move;
      leg.rotation.x = back ? mix(swing, 1.3, pose.sit) : mix(swing, 1.15, pose.bow);
      leg.position.y = hipY - (back ? pose.sit * 0.1 - pose.bow * 0.03 : pose.bow * 0.1);
    });

    // looks at the two of them, and now and then at you
    const [hs, ha] = [HIKERS[0][0] - side, 0.9 - ahead];
    const toThem = wrap(Math.atan2(-hs, ha) - yaw);
    const toYou = wrap(Math.PI - yaw);
    const eyes = Math.sin(t * 0.55) > 0.25 ? toYou : toThem;
    const turn = clamp(eyes, -1.15, 1.15) * pose.look;
    dog.head.rotation.y += (turn - dog.head.rotation.y) * (first ? 1 : ease(6));
    dog.head.rotation.x = Math.sin(stride * 2) * 0.05 * move - pose.sniff * (0.75 + Math.sin(t * 9) * 0.1) - pose.sit * 0.26 + pose.bow * 0.35;
    dog.head.rotation.z = Math.sin(t * 0.8) * 0.2 * pose.look;
    dog.head.position.set(headAt.x, headAt.y - pose.sniff * 0.33, headAt.z - pose.sniff * 0.12);
    const glad = 0.5 + pose.bow * 0.4;
    dog.tail.rotation.z = Math.sin(t * (plan === 'sit' ? 8 : 13)) * glad;
    dog.tail.rotation.x = run * 0.7;
  };
}
