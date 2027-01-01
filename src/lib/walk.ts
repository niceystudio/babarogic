/** The part of a [data-walk] track that sticks: its last child. What comes before it scrolls away first. */
export const walkStage = (track: HTMLElement) => track.lastElementChild as HTMLElement;

/**
 * How far the page has scrolled through a tall track with one sticky child,
 * 0..1. A track with nothing to scroll (short screens, see the homepage hero)
 * counts from its own height instead, so it runs while it leaves the screen.
 */
export function walkProgress(track: HTMLElement): number {
  const { top, height } = track.getBoundingClientRect();
  const stage = walkStage(track);
  const room = getComputedStyle(stage).position === 'sticky' ? height - stage.offsetHeight : height;
  return Math.min(1, Math.max(0, -top / room));
}
