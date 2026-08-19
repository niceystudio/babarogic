// Ported from src/components/ProofRail.astro — markup mirrored as JSX, and the
// inline <script> behaviour rewritten as React state/refs.
//
// Proof rail — the case-study image section, sized to the document column.
//
// A horizontal, draggable snap track: the next slide peeks in at the edge, the
// reader drags it (or uses the arrows / arrow keys), and clicking a shot zooms
// it into a lightbox they can navigate. Captions are lifted out of the slides
// into one grouped index under the track — the active row follows the scroll,
// and clicking a row drives the track to its shot. Slides whose image hasn't
// been produced yet render as a labelled placeholder so the block is visible
// without faking a screenshot.
//
// Decoupled from astro:assets — the Astro version takes ImageMetadata and
// builds a large `zoomed` source at build time; this takes plain `src` /
// `zoomSrc` strings so the workshop needs no image pipeline.
import { useCallback, useEffect, useRef, useState } from 'react';
import '../../styles/primitives.css';
import './ProofRail.css';

/** px of travel before a press counts as a drag, not a click */
const DRAG_THRESHOLD = 6;

export type ProofItem = {
  /** Rail thumbnail source. Omit for a not-yet-shot slide. */
  src?: string;
  /** Full-size source for the lightbox. Falls back to `src`. */
  zoomSrc?: string;
  caption: string;
  label?: string;
  /** Placeholder text shown when there is no image yet. */
  pending?: string;
};

export type ProofRailProps = {
  items: ProofItem[];
  label?: string;
  title?: string;
};

const pad = (n: number) => String(n).padStart(2, '0');

export function ProofRail({ items, label = 'proof', title = 'Proof' }: ProofRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [active, setActive] = useState(0);
  const [zoomIndex, setZoomIndex] = useState(0);
  const [open, setOpen] = useState(false);

  // index a programmatic scroll is travelling toward (-1 = none). Kept in a ref
  // so the scroll listener reads it without re-subscribing.
  const pendingRef = useRef(-1);
  const settleRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const total = pad(items.length);
  const hasIndex = items.some((it) => it.caption || it.label);
  const hasLabels = items.some((it) => it.label);

  const slidesOf = () =>
    Array.from(railRef.current?.querySelectorAll<HTMLElement>('[data-slide]') ?? []);

  const offsetOf = (i: number) => {
    const slides = slidesOf();
    if (!slides[i] || !slides[0]) return 0;
    return slides[i].offsetLeft - slides[0].offsetLeft;
  };

  const nearestIndex = useCallback(() => {
    const rail = railRef.current;
    const slides = slidesOf();
    if (!rail || !slides.length) return 0;

    const target = rail.scrollLeft;
    let best = 0;
    let bestDist = Infinity;
    slides.forEach((_, i) => {
      const dist = Math.abs(offsetOf(i) - target);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    // at the very end the last slide is pinned right, so claim it outright
    if (rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2) best = slides.length - 1;
    return best;
  }, []);

  // `active` is the slide we mean to be on. Buttons step off it rather than off
  // the live scroll position, so two quick clicks move two slides instead of
  // fighting the in-flight smooth scroll.
  const scrollToIndex = useCallback(
    (i: number) => {
      const rail = railRef.current;
      if (!rail) return;
      const index = Math.max(0, Math.min(items.length - 1, i));

      pendingRef.current = index;
      clearTimeout(settleRef.current);
      settleRef.current = setTimeout(() => (pendingRef.current = -1), 700);

      const smooth: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth';
      rail.scrollTo({ left: offsetOf(index), behavior: smooth });
      setActive(index);
    },
    [items.length],
  );

  /* ---------------- track ---------------- */

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const onScroll = () => {
      if (pendingRef.current !== -1) {
        // mid-animation: don't let intermediate positions rewrite `active`
        const target = Math.min(offsetOf(pendingRef.current), rail.scrollWidth - rail.clientWidth);
        if (Math.abs(rail.scrollLeft - target) > 2) return;
        pendingRef.current = -1;
        clearTimeout(settleRef.current);
      }
      setActive(nearestIndex());
    };

    rail.addEventListener('scroll', onScroll, { passive: true });
    return () => rail.removeEventListener('scroll', onScroll);
  }, [nearestIndex]);

  useEffect(() => () => clearTimeout(settleRef.current), []);

  /* ---------------- drag to swap ---------------- */

  const drag = useRef({ active: false, startX: 0, startScroll: 0, travel: 0, suppressClick: false });

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // touch already has momentum scrolling that beats anything done by hand
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const rail = railRef.current;
    if (!rail) return;

    drag.current = {
      active: true,
      startX: e.clientX,
      startScroll: rail.scrollLeft,
      travel: 0,
      suppressClick: false,
    };
    pendingRef.current = -1; // the hand wins over any scroll still animating
    clearTimeout(settleRef.current);
    rail.classList.add('is-dragging');
    try {
      rail.setPointerCapture(e.pointerId);
    } catch {
      // pointer already gone — the drag still tracks, it just won't capture
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const rail = railRef.current;
    if (!d.active || !rail) return;
    const dx = e.clientX - d.startX;
    d.travel = Math.max(d.travel, Math.abs(dx));
    rail.scrollLeft = d.startScroll - dx;
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const rail = railRef.current;
    if (!d.active || !rail) return;
    d.active = false;
    rail.classList.remove('is-dragging');
    if (rail.hasPointerCapture(e.pointerId)) rail.releasePointerCapture(e.pointerId);
    // settle on whichever slide the release landed nearest
    if (d.travel > DRAG_THRESHOLD) {
      d.suppressClick = true;
      scrollToIndex(nearestIndex());
    }
  };

  // a drag that ends over a slide must not also open the lightbox. The flag is
  // one-shot, so a later keyboard activation isn't swallowed with it.
  const onCaptureClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!drag.current.suppressClick) return;
    drag.current.suppressClick = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const onRailKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToIndex(active + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToIndex(active - 1);
    }
  };

  /* ---------------- lightbox ---------------- */

  const show = useCallback(
    (i: number) => {
      const index = Math.max(0, Math.min(items.length - 1, i));
      setZoomIndex(index);
      // keep the track behind the lightbox on the same image
      scrollToIndex(index);
    },
    [items.length, scrollToIndex],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const current = items[zoomIndex];
  const zoomSrc = current?.zoomSrc ?? current?.src;

  return (
    <section className="rail-section" aria-roledescription="carousel" aria-label={title}>
      <div className="rail-head">
        <span className="mono">{label}</span>

        <div className="rail-controls">
          <span className="mono rail-count">
            <span>{pad(active + 1)}</span> / {total}
          </span>
          <button
            type="button"
            className="rail-btn"
            aria-label="Previous image"
            disabled={active === 0}
            onClick={() => scrollToIndex(active - 1)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 2 4 8l6 6" />
            </svg>
          </button>
          <button
            type="button"
            className="rail-btn"
            aria-label="Next image"
            disabled={active === items.length - 1}
            onClick={() => scrollToIndex(active + 1)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M6 2l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>

      <div
        className="rail"
        ref={railRef}
        tabIndex={0}
        role="group"
        aria-label={`${title} — drag, or use the arrow keys, to move between images`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onCaptureClick}
        onKeyDown={onRailKeyDown}
      >
        {items.map((it, i) => (
          <button
            key={i}
            type="button"
            className="slide"
            data-slide
            aria-label={`Zoom image ${i + 1} of ${items.length}`}
            onClick={() => {
              show(i);
              setOpen(true);
            }}
          >
            {it.src ? (
              <img src={it.src} alt={it.caption} className="slide-img" draggable={false} />
            ) : (
              <span className="slide-pending grad-cover grid-bg">
                <span className="mono">{it.pending ?? 'image pending'}</span>
              </span>
            )}
            <span className="mono slide-index">{pad(i + 1)}</span>
          </button>
        ))}
      </div>

      {/* the legacy gallery fallback has no captions — then the grouped index
          would render as empty rows, so it is dropped entirely */}
      {hasIndex && (
        <div className={['cap-list', hasLabels && 'has-labels'].filter(Boolean).join(' ')}>
          {items.map((it, i) => (
            <button
              key={i}
              type="button"
              className={['cap-row', i === active && 'is-active'].filter(Boolean).join(' ')}
              onClick={() => scrollToIndex(i)}
            >
              <span className="mono cap-num">{pad(i + 1)}</span>
              {hasLabels && <span className="mono cap-label">{it.label}</span>}
              <span className="cap-text">{it.caption}</span>
            </button>
          ))}
        </div>
      )}

      <dialog
        className="zoom"
        ref={dialogRef}
        aria-label={`${title} — image viewer`}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          // click anywhere off the figure closes it (Esc is handled by <dialog>)
          const target = e.target as HTMLElement;
          if (target === dialogRef.current || target.classList.contains('zoom-img')) setOpen(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            show(zoomIndex + 1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            show(zoomIndex - 1);
          }
        }}
      >
        <button
          type="button"
          className="zoom-close"
          aria-label="Close image"
          onClick={() => setOpen(false)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>

        <button
          type="button"
          className="zoom-arrow zoom-arrow--prev"
          aria-label="Previous image"
          disabled={zoomIndex === 0}
          onClick={() => show(zoomIndex - 1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 2 4 8l6 6" />
          </svg>
        </button>

        <figure className="zoom-figure">
          {zoomSrc ? (
            <img className="zoom-img" src={zoomSrc} alt={current?.caption ?? ''} />
          ) : (
            <div className="zoom-pending grad-cover grid-bg">
              <span className="mono">{current?.pending ?? 'image pending'}</span>
            </div>
          )}
          <figcaption className="zoom-caption">
            <span className="mono">{`${pad(zoomIndex + 1)} / ${total}`}</span>
            <span>
              {current?.label ? `${current.label} — ${current.caption}` : current?.caption}
            </span>
          </figcaption>
        </figure>

        <button
          type="button"
          className="zoom-arrow zoom-arrow--next"
          aria-label="Next image"
          disabled={zoomIndex === items.length - 1}
          onClick={() => show(zoomIndex + 1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M6 2l6 6-6 6" />
          </svg>
        </button>
      </dialog>
    </section>
  );
}

export default ProofRail;
