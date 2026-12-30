/** The time of day in the hike. On its own, so the poster can be picked before the scene is downloaded. */
export type Hour = 'night' | 'dawn' | 'day' | 'dusk';

/** Between which two lights we are, k of the way from a to b. Sunrise and sunset over Novi Sad today, in solar hours (noon is 12). */
export function sunNow(override?: number): { a: Hour; b: Hour; k: number } {
  const now = new Date();
  const day = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5;
  const dec = -0.4091 * Math.cos((2 * Math.PI * (day + 10)) / 365);
  const half = (Math.acos(-Math.tan(0.7899) * Math.tan(dec)) * 12) / Math.PI;
  const utc = now.getUTCHours() + now.getUTCMinutes() / 60;
  const h = override ?? (utc + 19.85 / 15) % 24;
  const keys: [number, Hour][] = [
    [0, 'night'], [12 - half - 1, 'night'], [12 - half, 'dawn'], [12 - half + 1.5, 'day'],
    [12 + half - 1.5, 'day'], [12 + half, 'dusk'], [12 + half + 1, 'night'], [24.01, 'night'],
  ];
  let i = 0;
  while (i < keys.length - 2 && h > keys[i + 1][0]) i++;
  const k = (h - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
  return { a: keys[i][1], b: keys[i + 1][1], k: Math.min(1, Math.max(0, k)) };
}
