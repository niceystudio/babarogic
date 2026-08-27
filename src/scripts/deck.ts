const track = document.querySelector<HTMLElement>('[data-track]')!;
const slides = Array.from(track.children) as HTMLElement[];
const counter = document.querySelector<HTMLElement>('[data-counter]')!;
const bar = document.querySelector<HTMLElement>('[data-bar]')!;
const hint = document.querySelector<HTMLElement>('[data-hint]')!;
const live = document.querySelector<HTMLElement>('[data-live]')!;
const prevBtn = document.querySelector<HTMLButtonElement>('[data-prev]')!;
const nextBtn = document.querySelector<HTMLButtonElement>('[data-next]')!;
const total = slides.length;
let i = 0;

const pad = (n: number) => String(n).padStart(2, '0');

function render() {
  track.style.transform = `translateX(-${i * 100}%)`;
  counter.textContent = `${pad(i + 1)} / ${pad(total)}`;
  bar.style.width = `${((i + 1) / total) * 100}%`;
  prevBtn.disabled = i === 0;
  nextBtn.disabled = i === total - 1;
  /* Off-screen slides are still in the DOM and still reachable by
     keyboard and screen reader, which turns one frame into nine. inert
     takes them out of both trees; the on-screen one comes back in. */
  slides.forEach((s, n) => s.toggleAttribute('inert', n !== i));
  // a slide left mid-scroll should come back from the top next time
  slides[i].scrollTop = 0;
  if (i > 0) hint.classList.add('faded');
}
const go = (n: number) => {
  const next = Math.max(0, Math.min(total - 1, n));
  if (next === i) return;
  i = next;
  render();
  live.textContent = `Slide ${i + 1} of ${total}: ${slides[i].querySelector('h1, h2, blockquote')?.textContent ?? ''}`;
};

nextBtn.addEventListener('click', () => go(i + 1));
prevBtn.addEventListener('click', () => go(i - 1));

/* Back means "back" when there is somewhere on the site to go back TO —
   otherwise the href stands, so a pasted link never dead-ends. */
const back = document.querySelector<HTMLAnchorElement>('[data-back]')!;
back.addEventListener('click', (e) => {
  const from = document.referrer;
  if (from && new URL(from).origin === location.origin && history.length > 1) {
    e.preventDefault();
    history.back();
  }
});

window.addEventListener('keydown', (e) => {
  switch (e.key) {
    case 'ArrowRight':
    case 'PageDown':
    case ' ':
      e.preventDefault();
      go(i + 1);
      break;
    case 'ArrowLeft':
    case 'PageUp':
      e.preventDefault();
      go(i - 1);
      break;
    case 'Home':
      go(0);
      break;
    case 'End':
      go(total - 1);
      break;
    case 'f':
    case 'F':
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
      break;
  }
});

/* Swipe — the link gets sent to people who will open it on a phone, and
   there is no keyboard there. Horizontal intent only, so a slide that
   scrolls vertically still scrolls. */
let startX = 0;
let startY = 0;
let tracking = false;
track.addEventListener(
  'touchstart',
  (e) => {
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    tracking = true;
  },
  { passive: true },
);
track.addEventListener(
  'touchend',
  (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
    go(dx < 0 ? i + 1 : i - 1);
  },
  { passive: true },
);

render();
