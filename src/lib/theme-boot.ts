import { TZ_COORDS } from './tz-coords';

/**
 * Daylight-driven theming.
 *
 * The site is light while the sun is up where the visitor is, and dark from
 * 30 minutes before sunset until sunrise. A manual override ('light' / 'dark')
 * is remembered in localStorage; 'auto' hands control back to the sky.
 *
 * This has to run BEFORE first paint (otherwise the page flashes cream at
 * night), so it ships as an inline blocking <script> in the document head
 * rather than a bundled module. Everything it needs — the zone table and the
 * solar maths — lives inside the one function below, and it publishes a small
 * API on `window.__theme` for the toggle in the header to drive.
 *
 * Written as a real function and serialised with `.toString()` so it stays
 * type-checked and lint-visible instead of being a string blob.
 */

export type ThemeMode = 'auto' | 'light' | 'dark';
export type Resolved = 'light' | 'dark';

export interface ThemeInfo {
  /** What the user asked for. */
  mode: ThemeMode;
  /** What is actually painted right now. */
  resolved: Resolved;
  /** Local sunrise / sunset today, ms epoch — null inside the polar circles. */
  sunrise: number | null;
  sunset: number | null;
  /** When auto flips to dark: 30 min before sunset. */
  duskAt: number | null;
  /** Next automatic flip, ms epoch. */
  nextChangeAt: number | null;
  /** IANA zone we located the visitor by. */
  zone: string;
  /** True when the zone wasn't in the table and we guessed from UTC offset. */
  approximate: boolean;
}

declare global {
  interface Window {
    __theme?: {
      get(): ThemeInfo;
      set(mode: ThemeMode): void;
      cycle(): ThemeMode;
    };
  }
}

/** Minutes before sunset that the site turns dark. */
const DUSK_LEAD_MINUTES = 30;

const THEME_COLOR = { light: '#f3f0e9', dark: '#141410' };

function themeBoot(table: string, duskLead: number, themeColor: Record<string, string>) {
  // The same inline script sits in every page's head; if a view transition ever
  // re-runs it, keep the first instance and its timer.
  if (window.__theme) return;

  const KEY = 'theme-mode';
  const root = document.documentElement;
  const DAY = 86400000;

  const read = (): string => {
    try {
      const v = localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : 'auto';
    } catch {
      return 'auto';
    }
  };

  const write = (mode: string) => {
    try {
      if (mode === 'auto') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, mode);
    } catch {
      /* private mode — the choice just won't survive a reload */
    }
  };

  /** Where the visitor is, near enough: IANA zone → lat/lon. */
  const locate = () => {
    let zone = '';
    try {
      zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      /* ancient browser */
    }
    const at = zone ? table.indexOf(';' + zone + ':') : -1;
    if (at >= 0) {
      const end = table.indexOf(';', at + 1);
      const parts = table.slice(at + zone.length + 2, end).split(',');
      return { lat: +parts[0] / 10, lon: +parts[1] / 10, zone: zone, approximate: false };
    }
    // Unknown zone: the UTC offset still pins longitude (15° per hour). Latitude
    // is a guess — 40° is a fair centre of gravity for the populated north.
    return {
      lat: 40,
      lon: -new Date().getTimezoneOffset() / 4,
      zone: zone,
      approximate: true,
    };
  };

  /**
   * Sunrise / sunset for the solar day containing `time`.
   * Standard low-precision solar position (NOAA-style), good to ~1 minute —
   * returns nulls when the sun doesn't cross the horizon that day.
   */
  const sunTimes = (time: number, lat: number, lon: number) => {
    const rad = Math.PI / 180;
    const J1970 = 2440588;
    const J2000 = 2451545;
    const days = time / DAY - 0.5 + J1970 - J2000;
    const lw = rad * -lon;
    const phi = rad * lat;

    const cycle = Math.round(days - 0.0009 - lw / (2 * Math.PI));
    const approx = (angle: number) => 0.0009 + (angle + lw) / (2 * Math.PI) + cycle;

    const ds = approx(0);
    const M = rad * (357.5291 + 0.98560028 * ds); // solar mean anomaly
    const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
    const L = M + C + rad * 102.9372 + Math.PI; // ecliptic longitude
    const dec = Math.asin(Math.sin(rad * 23.4397) * Math.sin(L)); // declination

    const transit = (x: number) => J2000 + x + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    const fromJulian = (j: number) => (j + 0.5 - J1970) * DAY;

    // -0.833° puts the sun's upper limb on the horizon, refraction included.
    const h = rad * -0.833;
    const cosW = (Math.sin(h) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
    if (cosW >= 1) return { rise: null, set: null, polar: 'night' as const };
    if (cosW <= -1) return { rise: null, set: null, polar: 'day' as const };

    const noonJ = transit(ds);
    const setJ = transit(approx(Math.acos(cosW)));
    return {
      rise: fromJulian(2 * noonJ - setJ),
      set: fromJulian(setJ),
      polar: null,
    };
  };

  /** Light while the sun is up, dark from `duskLead` minutes before sunset. */
  const daylight = (now: number) => {
    const where = locate();
    const today = sunTimes(now, where.lat, where.lon);
    const base = {
      zone: where.zone,
      approximate: where.approximate,
      sunrise: today.rise,
      sunset: today.set,
      duskAt: null as number | null,
      nextChangeAt: null as number | null,
    };

    // Midnight sun / polar night: nothing to schedule, re-check in a few hours.
    if (today.polar) {
      return Object.assign(base, {
        resolved: today.polar === 'day' ? 'light' : ('dark' as string),
        nextChangeAt: now + 6 * 3600000,
      });
    }

    const rise = today.rise as number;
    const dusk = (today.set as number) - duskLead * 60000;
    base.duskAt = dusk;

    if (now < rise) return Object.assign(base, { resolved: 'dark', nextChangeAt: rise });
    if (now < dusk) return Object.assign(base, { resolved: 'light', nextChangeAt: dusk });

    // Past dusk — next flip is tomorrow's sunrise.
    const tomorrow = sunTimes(now + DAY, where.lat, where.lon);
    return Object.assign(base, {
      resolved: 'dark',
      nextChangeAt: tomorrow.rise ?? now + 6 * 3600000,
    });
  };

  let info: Record<string, unknown> = { mode: 'auto', resolved: 'light' };
  let timer = 0;

  const apply = () => {
    const mode = read();
    const now = Date.now();
    const sky = daylight(now);
    const resolved = mode === 'auto' ? (sky.resolved as string) : mode;

    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themeColor[resolved]);

    info = Object.assign({ mode: mode, resolved: resolved }, sky);
    if (mode !== 'auto') info.nextChangeAt = null;

    // Re-check at the next flip, but never sleep longer than 15 minutes so a
    // laptop waking from suspend corrects itself quickly.
    clearTimeout(timer);
    const wait = Math.min(900000, Math.max(1000, (sky.nextChangeAt ?? now + 900000) - now));
    timer = setTimeout(apply, wait);

    try {
      window.dispatchEvent(new CustomEvent('themechange', { detail: info }));
    } catch {
      /* no CustomEvent — the toggle just won't live-update */
    }
  };

  window.__theme = {
    get: () => info as never,
    set: (mode: string) => {
      write(mode);
      apply();
    },
    cycle: () => {
      const order = ['auto', 'light', 'dark'];
      const next = order[(order.indexOf(read()) + 1) % order.length];
      write(next);
      apply();
      return next as never;
    },
  } as never;

  apply();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) apply();
  });
  // View transitions swap <html>'s attributes — put the theme back before paint.
  document.addEventListener('astro:after-swap', apply);
}

/** Whitespace-separated source list → `;Zone:lat,lon;` lookup string. */
const table = ';' + TZ_COORDS.trim().split(/\s+/).join(';') + ';';

/** Inline <head> script source. */
export const THEME_BOOT = `(${themeBoot.toString()})(${JSON.stringify(table)},${DUSK_LEAD_MINUTES},${JSON.stringify(
  THEME_COLOR,
)});`;
