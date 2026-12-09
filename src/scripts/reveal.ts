/**
 * Scroll reveals for the case study pages. CSS keeps every element visible by
 * default; an element only animates if it is still below the viewport when this
 * runs, and every reveal plays once.
 *
 * data-reveal: "rise" (16px up), "list" (8px up), "media" (frame content settles
 * from 1.025 inside a clipped frame). data-reveal-delay: ms, capped at 240.
 */
export function installReferenceReveals(root: ParentNode = document) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Map<HTMLElement, Animation>();
  let active = true;
  const elements = [...root.querySelectorAll<HTMLElement>('[data-reveal]')];
  const finish = (element: HTMLElement) => {
    element.dataset.revealPlayed = 'true';
    animations.get(element)?.cancel();
    animations.delete(element);
  };
  const observer =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            if (!active) return;
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              const element = entry.target as HTMLElement;
              observer!.unobserve(element);
              element.dataset.revealPlayed = 'true';
              if (
                reduced.matches ||
                document.visibilityState === 'hidden' ||
                entry.boundingClientRect.bottom <= 0
              )
                finish(element);
              else animations.get(element)?.play();
            }
          },
          { threshold: 0, rootMargin: '0px 0px 96px 0px' },
        )
      : undefined;
  const stop = () => {
    observer?.disconnect();
    elements.forEach(finish);
  };
  const onPreference = () => {
    if (reduced.matches) stop();
  };
  reduced.addEventListener('change', onPreference);
  for (const element of elements) {
    if (element.dataset.revealPlayed === 'true') continue;
    const rect = element.getBoundingClientRect();
    if (
      reduced.matches ||
      !observer ||
      !element.animate ||
      rect.top < innerHeight ||
      document.visibilityState === 'hidden'
    ) {
      finish(element);
      continue;
    }
    const kind = element.dataset.reveal;
    const transform =
      kind === 'media' ? 'scale(1.025)' : kind === 'list' ? 'translateY(8px)' : 'translateY(16px)';
    const delay = Math.min(Number(element.dataset.revealDelay ?? 0) || 0, 240);
    const animation = element.animate(
      [
        { opacity: 0, transform },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: kind === 'media' ? 750 : kind === 'list' ? 500 : 650,
        delay,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'backwards',
      },
    );
    animation.pause();
    animation.onfinish = () => finish(element);
    animations.set(element, animation);
    observer.observe(element);
  }
  return () => {
    active = false;
    observer?.disconnect();
    for (const animation of animations.values()) {
      animation.onfinish = null;
      animation.cancel();
    }
    animations.clear();
    reduced.removeEventListener('change', onPreference);
  };
}
