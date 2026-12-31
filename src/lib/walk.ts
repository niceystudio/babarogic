/**
 * How far the page has scrolled through a tall track with one sticky child,
 * 0..1. A track with nothing to scroll (short screens, see the homepage hero)
 * counts from its own height instead, so it runs while it leaves the screen.
 */
export function walkProgress(track: HTMLElement): number {
  const { top, height } = track.getBoundingClientRect();
  const room = height - (track.firstElementChild as HTMLElement).offsetHeight;
  return Math.min(1, Math.max(0, -top / (room > 100 ? room : height)));
}
