// Ported from src/components/ThemeToggle.astro — markup mirrored as JSX.
//
// Theme switch: three states, one button — auto → light → dark → auto.
// "Auto" follows the sun where the visitor is. In the source app all of the
// daylight decision-making lives in an inline boot script (src/lib/theme-boot.ts)
// and this button only reads window.__theme and relabels itself; the port keeps
// the three visual states and the cycle, and leaves the sun maths to the app.
import { useEffect, useState } from 'react';
import './ThemeToggle.css';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type ThemeToggleProps = {
  /** Starting mode. Uncontrolled — the button cycles from here. */
  defaultMode?: ThemeMode;
  /** What "auto" resolves to. In the app this is driven by local sunset time. */
  autoResolvesTo?: 'light' | 'dark';
  /** Reflect the resolved theme onto <html data-theme>, as the app does. */
  applyToDocument?: boolean;
  onModeChange?: (mode: ThemeMode) => void;
};

const NEXT: Record<ThemeMode, ThemeMode> = { auto: 'light', light: 'dark', dark: 'auto' };

const TITLE: Record<ThemeMode, string> = {
  auto: 'Theme: follows daylight where you are',
  light: 'Theme: always light',
  dark: 'Theme: always dark',
};

const NEXT_LABEL: Record<ThemeMode, string> = {
  auto: 'always light',
  light: 'always dark',
  dark: 'daylight',
};

export function ThemeToggle({
  defaultMode = 'auto',
  autoResolvesTo = 'light',
  applyToDocument = true,
  onModeChange,
}: ThemeToggleProps) {
  const [mode, setMode] = useState<ThemeMode>(defaultMode);
  const resolved = mode === 'auto' ? autoResolvesTo : mode;

  useEffect(() => {
    if (applyToDocument) document.documentElement.dataset.theme = resolved;
  }, [applyToDocument, resolved]);

  // functional update: two clicks inside one React batch must advance two
  // steps, not compute NEXT off the same stale `mode` twice
  const cycle = () => {
    setMode((m) => {
      const next = NEXT[m];
      onModeChange?.(next);
      return next;
    });
  };

  return (
    <button
      type="button"
      className="theme-toggle"
      data-mode={mode}
      data-resolved={resolved}
      title={TITLE[mode]}
      aria-label={`${TITLE[mode]}. Switch to ${NEXT_LABEL[mode]}.`}
      onClick={cycle}
    >
      <span className="icon" aria-hidden="true">
        <svg
          className="i-sun"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        >
          <circle cx="8" cy="8" r="3.1" />
          <path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.05 3.05l1.13 1.13M11.82 11.82l1.13 1.13M12.95 3.05l-1.13 1.13M4.18 11.82l-1.13 1.13" />
        </svg>
        <svg className="i-moon" viewBox="0 0 16 16" fill="currentColor">
          <path d="M13.6 10.2A5.8 5.8 0 0 1 5.8 2.4a6.2 6.2 0 1 0 7.8 7.8Z" />
        </svg>
      </span>
    </button>
  );
}

export default ThemeToggle;
