import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { EMAIL } from '../consts';

/**
 * Multi-step client intake modal.
 * Opens on `window` event 'open-intake' (dispatched by any CTA button).
 * While FORM_ENDPOINT is the placeholder, that event opens the booking page instead.
 *
 * [replace] Set FORM_ENDPOINT to your Formspree / Web3Forms endpoint.
 *
 * Until it is set, submitting does NOT report success. The old behaviour was to
 * wait 600ms and show "Your inquiry is in" while posting nowhere — every
 * inquiry silently discarded, and the sender given no reason to follow up. An
 * unconfigured endpoint and a failed request are now the same path: say it
 * didn't send, and hand the visitor their answers back as a prefilled email so
 * the words they already typed still reach someone.
 */
const FORM_ENDPOINT = 'https://formspree.io/f/REPLACE_ME';
const RECEIVING_EMAIL = EMAIL;
const CAL_URL = 'https://cal.com/babarogic';

/** false while FORM_ENDPOINT is still the placeholder */
const CONFIGURED = !FORM_ENDPOINT.includes('REPLACE');

type Choice = { key: string; options: string[] };

const PROJECT_TYPES = [
  'Product design',
  'Design system',
  'Product audit / UX review',
  'Ongoing design partner',
  'Something else',
];
const BUDGETS = ['Under $5k', '$5–15k', '$15–40k', '$40k+'];
const TIMELINES = ['Ready now', '1–3 months', '3–6 months', 'Just exploring'];

const isReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function IntakeModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  /* validation messages stay hidden until the visitor actually tries to move
     on — no scolding them mid-keystroke for an address they're still typing */
  const [showErrors, setShowErrors] = useState(false);
  /** bumped on each refused attempt, to drive focus to what's blocking */
  const [blockedAt, setBlockedAt] = useState(0);

  const [projectType, setProjectType] = useState('');
  const [budget, setBudget] = useState('');
  const [timeline, setTimeline] = useState('');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [details, setDetails] = useState('');
  const honeypotRef = useRef<HTMLInputElement>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const TOTAL = 5;

  const reset = () => {
    setStep(0);
    setDone(false);
    setFailed(false);
    setShowErrors(false);
    setBlockedAt(0);
    setSubmitting(false);
  };

  // showModal() gives us Esc, the focus trap, initial focus, focus restore on
  // close and an inert background for free — so none of that is hand-rolled.
  //
  // State is set here rather than waiting on the element's `close` event: if
  // that event is ever missed, React would still believe the modal is open and
  // it could never be reopened — and this modal is the site's primary CTA, so
  // that failure is silent and total. The native listener below stays as the
  // path for Esc, which closes the element without coming through here.
  const close = () => {
    dialogRef.current?.close();
    setOpen(false);
  };

  useEffect(() => {
    const onOpen = () => {
      // No endpoint, no form: five steps that can't be delivered cost the
      // visitor their effort and us the lead. Send them to the calendar.
      if (!CONFIGURED) {
        const tab = window.open(CAL_URL, '_blank');
        if (tab) tab.opener = null;
        else window.location.assign(CAL_URL); // popup blocked
        return;
      }
      reset();
      setOpen(true);
    };
    window.addEventListener('open-intake', onOpen);
    return () => window.removeEventListener('open-intake', onOpen);
  }, []);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  // `close` does not bubble, so React's synthetic onClose is not dependable
  // here — a native listener is. Without this, Esc closes the element while
  // React still thinks it is open, and it never reopens.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onNativeClose = () => setOpen(false);
    d.addEventListener('close', onNativeClose);
    return () => d.removeEventListener('close', onNativeClose);
  }, []);

  // the page behind a modal <dialog> is inert, but it can still scroll
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Where focus goes whenever the visible content changes.
  //
  // Two problems, one mechanism. showModal()'s focusing steps land on the first
  // focusable element — the close button — so the modal opened by offering the
  // way out. And submitting unmounts the form along with whatever had focus,
  // dropping it to the body where the result is never announced.
  //
  // React's autoFocus can't fix the first: it calls .focus() during mount,
  // before the effect that calls showModal(), so showModal simply moves focus
  // again afterwards. This effect runs after it and wins. Exactly one element
  // is marked at a time — a step's first control, or a result heading.
  useEffect(() => {
    if (!open) return;
    dialogRef.current?.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
  }, [open, step, done, failed]);

  // A refused attempt sends focus to the first field holding it up. This has to
  // be an effect: the aria-invalid attributes it looks for are set by the very
  // render this attempt triggers, so anything scheduled inside the handler —
  // requestAnimationFrame included — can fire before React has committed them
  // and find nothing.
  useEffect(() => {
    if (!blockedAt) return;
    dialogRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [blockedAt]);

  // What's blocking this step, in words. Empty string means nothing is.
  const nameError = name.trim().length > 1 ? '' : 'Enter your name.';
  const emailError = !email.trim()
    ? 'Enter your email so I can reply.'
    : emailOk(email)
      ? ''
      : 'That doesn’t look like an email address.';
  const choiceError =
    step === 0 && !projectType
      ? 'Pick a project type to continue.'
      : step === 1 && !budget
        ? 'Pick a budget range to continue.'
        : step === 2 && !timeline
          ? 'Pick a timeline to continue.'
          : '';

  const canNext = () => {
    if (step < 3) return !choiceError;
    if (step === 3) return !nameError && !emailError;
    return true;
  };

  // Continue is never disabled for validation — a greyed-out button states that
  // something is wrong without ever saying what. Activating it is what surfaces
  // the reason, and moves focus to the field that owns it.
  const next = () => {
    if (!canNext()) {
      setShowErrors(true);
      // counter, not a boolean: showErrors is already true on a second failed
      // attempt, so an effect keyed on it alone would not re-run
      setBlockedAt((n) => n + 1);
      return;
    }
    setShowErrors(false);
    if (step < TOTAL - 1) setStep((s) => s + 1);
    else submit();
  };
  const back = () => {
    setShowErrors(false);
    setStep((s) => Math.max(0, s - 1));
  };

  /** the answers so far, as an email the visitor can send themselves */
  const mailtoHref = () => {
    const body = [
      `Project type: ${projectType}`,
      `Budget: ${budget}`,
      `Timeline: ${timeline}`,
      `Name: ${name}`,
      company && `Company: ${company}`,
      `Email: ${email}`,
      details && `\n${details}`,
    ]
      .filter(Boolean)
      .join('\n');
    return `mailto:${RECEIVING_EMAIL}?subject=${encodeURIComponent(
      `New project inquiry — ${projectType} (${budget})`,
    )}&body=${encodeURIComponent(body)}`;
  };

  const submit = async () => {
    if (honeypotRef.current?.value) return; // bot
    // Nowhere to post to. Don't run a fake delay and don't claim it arrived.
    if (!CONFIGURED) {
      setFailed(true);
      return;
    }
    setSubmitting(true);
    const payload = {
      projectType,
      budget,
      timeline,
      name,
      company,
      email,
      details,
      _subject: `New project inquiry — ${projectType} (${budget})`,
    };
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Network');
      setDone(true);
    } catch {
      setFailed(true);
    } finally {
      setSubmitting(false);
    }
  };

  const anim = isReduced() ? {} : { animation: 'intake-in .22s cubic-bezier(.2,.6,.2,1)' };

  return (
    <dialog
      ref={dialogRef}
      className="intake-dialog"
      aria-labelledby="intake-title"
      onMouseDown={(e) => {
        // the panel fills the dialog box, so a click that lands on the dialog
        // element itself came from the backdrop
        if (e.target === dialogRef.current) close();
      }}
    >
      <div style={{ ...S.dialog, ...anim }}>
        <button type="button" aria-label="Close" style={S.close} onClick={close}>
          <svg aria-hidden="true" focusable="false" className="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        {failed ? (
          <div style={S.body}>
            <span className="mono" style={{ color: 'var(--color-danger)' }}>
              not sent
            </span>
            <h2 style={S.title} id="intake-title" tabIndex={-1} data-initial-focus="">
              This didn’t send.
            </h2>
            <p style={S.lead}>
              {CONFIGURED
                ? 'The form couldn’t reach me just now — nothing has been delivered.'
                : 'The form isn’t connected yet, so nothing has been delivered.'}{' '}
              Your answers aren’t lost: the button below opens them as an email to{' '}
              {RECEIVING_EMAIL}, ready to send.
            </p>
            <div style={S.doneActions}>
              <a className="btn btn-primary" href={mailtoHref()}>
                Open in email
              </a>
              <a className="btn btn-ghost" href={CAL_URL} target="_blank" rel="noopener">
                Book a call instead
              </a>
            </div>
          </div>
        ) : done ? (
          <div style={S.body}>
            <span className="mono">message sent</span>
            <h2 style={S.title} id="intake-title" tabIndex={-1} data-initial-focus="">
              Thanks, {name.split(' ')[0] || 'there'}.
            </h2>
            <p style={S.lead}>
              Your inquiry is in. I’ll reply within 2 business days — usually sooner.
              Want to skip the wait? Grab a time and let’s talk.
            </p>
            <div style={S.doneActions}>
              <a
                className="btn btn-primary"
                href={CAL_URL}
                target="_blank"
                rel="noopener"
              >
                Book a call
              </a>
              <button type="button" className="btn btn-ghost" onClick={close}>
                Done
              </button>
            </div>
          </div>
        ) : (
          /* A real <form>, so Enter submits the step from any field the way
             every other form on the web does. noValidate because the step's
             own messages are the single source of truth — native validation
             bubbles would talk over them and say something different. */
          <form
            style={S.body}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              next();
            }}
          >
            <div style={S.progressRow}>
              <span className="mono">
                {String(step + 1).padStart(2, '0')} / {String(TOTAL).padStart(2, '0')}
              </span>
              <div style={S.track}>
                <div style={{ ...S.fill, width: `${((step + 1) / TOTAL) * 100}%` }} />
              </div>
            </div>

            {step === 0 && (
              <Step title="What kind of project is it?" id="intake-title">
                <Cards
                  options={PROJECT_TYPES}
                  value={projectType}
                  onChange={setProjectType}
                  labelledBy="intake-title"
                  onAdvance={next}
                />
              </Step>
            )}
            {step === 1 && (
              <Step title="What’s the budget range?" id="intake-title">
                <Cards
                  options={BUDGETS}
                  value={budget}
                  onChange={setBudget}
                  cols={2}
                  labelledBy="intake-title"
                  onAdvance={next}
                />
              </Step>
            )}
            {step === 2 && (
              <Step title="What’s your timeline?" id="intake-title">
                <Cards
                  options={TIMELINES}
                  value={timeline}
                  onChange={setTimeline}
                  cols={2}
                  labelledBy="intake-title"
                  onAdvance={next}
                />
              </Step>
            )}
            {step === 3 && (
              <Step title="A little about you." id="intake-title">
                <div style={S.fields}>
                  <Field
                    label="Name"
                    value={name}
                    onChange={setName}
                    placeholder="Jane Doe"
                    name="name"
                    autoComplete="name"
                    initialFocus
                    error={showErrors ? nameError : ''}
                  />
                  <Field
                    label="Company / website"
                    value={company}
                    onChange={setCompany}
                    placeholder="acme.com (optional)"
                    name="company"
                    autoComplete="organization"
                  />
                  <Field
                    label="Email"
                    value={email}
                    onChange={setEmail}
                    placeholder="jane@acme.com"
                    type="email"
                    name="email"
                    autoComplete="email"
                    error={showErrors ? emailError : ''}
                  />
                </div>
              </Step>
            )}
            {step === 4 && (
              <Step title="Anything else I should know?" id="intake-title">
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="A sentence or two about the product, the problem, links… (optional)"
                  style={S.textarea}
                  rows={5}
                  name="details"
                  data-initial-focus=""
                />
              </Step>
            )}

            <input
              ref={honeypotRef}
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1 }}
            />

            {showErrors && choiceError && (
              <p role="alert" style={S.error}>
                {choiceError}
              </p>
            )}

            <div style={S.footer}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={back}
                style={{ visibility: step === 0 ? 'hidden' : 'visible' }}
              >
                Back
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
                style={submitting ? { opacity: 0.5, cursor: 'progress' } : undefined}
              >
                {submitting ? 'Sending…' : step === TOTAL - 1 ? 'Send inquiry' : 'Continue'}
              </button>
            </div>
          </form>
        )}
      </div>

      <style>{`
        @keyframes intake-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        /* the dialog box IS the panel slot — the panel div inside fills it, so
           padding/border stay at zero and backdrop clicks stay unambiguous */
        .intake-dialog{
          width:calc(100% - 48px);
          max-width:560px;
          max-height:calc(100vh - 48px);
          margin:auto;
          padding:0;
          border:0;
          background:transparent;
          overflow:visible;
        }
        /* The scrim is deliberately dark in BOTH themes, so it does not read
           from a mode-flipping token — same reasoning as the ProofRail zoom. */
        .intake-dialog::backdrop{
          background:linear-gradient(160deg, rgba(42,51,56,.42) 0%, rgba(71,88,92,.5) 100%);
          backdrop-filter:blur(3px);
        }
      `}</style>
    </dialog>
  );
}

function Step({ title, id, children }: { title: string; id: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 style={S.title} id={id}>
        {title}
      </h2>
      <div style={{ marginTop: 22 }}>{children}</div>
    </div>
  );
}

/**
 * One choice out of several — a radio group, not a row of toggles.
 *
 * These were `aria-pressed` buttons, which announce as independent toggles:
 * nothing said the choice was exclusive or that one was required, and every
 * option cost its own Tab. As a radiogroup the set is one stop, arrow keys
 * move between options, and the group is announced with its count.
 */
function Cards({
  options,
  value,
  onChange,
  cols = 1,
  labelledBy,
  onAdvance,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  cols?: number;
  /** id of the step heading that names this group */
  labelledBy?: string;
  /** Enter on an option moves on, matching Enter anywhere else in the form */
  onAdvance?: () => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  // roving tabindex: the group is a single tab stop, resting on the current
  // choice (or the first option before anything is chosen)
  const activeIndex = Math.max(0, options.indexOf(value));

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onAdvance?.();
      return;
    }
    const dir =
      e.key === 'ArrowDown' || e.key === 'ArrowRight'
        ? 1
        : e.key === 'ArrowUp' || e.key === 'ArrowLeft'
          ? -1
          : 0;
    if (!dir) return;
    e.preventDefault();
    const i = (activeIndex + dir + options.length) % options.length;
    onChange(options[i]);
    refs.current[i]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
      style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 10 }}
    >
      {options.map((opt, i) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={i === activeIndex ? 0 : -1}
            /* opening focus lands on the choice, not on the way out */
            data-initial-focus={i === activeIndex ? '' : undefined}
            ref={(el) => {
              refs.current[i] = el;
            }}
            onClick={() => onChange(opt)}
            style={{
              ...S.card,
              borderColor: active ? 'var(--color-accent)' : 'var(--color-line-strong)',
              background: active ? 'color-mix(in srgb, var(--color-accent) 8%, transparent)' : 'transparent',
            }}
          >
            <span style={{ fontSize: 15, fontWeight: 500 }}>{opt}</span>
            <span style={{ ...S.radio, borderColor: active ? 'var(--color-accent)' : 'var(--color-line-strong)' }}>
              {active && <span style={S.radioDot} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  initialFocus,
  error,
  name,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  /** marks this as the control focus lands on for its step */
  initialFocus?: boolean;
  /** message to show and announce; empty string means valid */
  error?: string;
  /** submitted key, and what the browser should offer to fill */
  name?: string;
  autoComplete?: string;
}) {
  const errorId = `${useId()}-error`;
  return (
    <label style={{ display: 'block' }}>
      <span className="mono" style={{ display: 'block', marginBottom: 7 }}>
        {label}
      </span>
      <input
        type={type}
        value={value}
        data-initial-focus={initialFocus ? '' : undefined}
        placeholder={placeholder}
        /* without these the browser and password managers can't fill anything,
           so a phone visitor types every character of what they already have
           saved — the quiet reason mobile forms get abandoned */
        name={name}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        /* the red border was the ONLY signal this field was rejected: nothing
           for a screen reader, nothing for anyone who can't separate that red
           from the resting grey. The border now only reinforces the text. */
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        style={{
          ...S.input,
          borderColor: error ? 'var(--color-danger)' : 'var(--color-line-strong)',
        }}
      />
      {error && (
        <p id={errorId} role="alert" style={S.fieldError}>
          {error}
        </p>
      )}
    </label>
  );
}

const S: Record<string, CSSProperties> = {
  // The overlay is gone — <dialog>::backdrop draws the scrim now, and the
  // top layer replaces the z-index. Sizing lives on .intake-dialog; this is
  // just the panel that fills it.
  dialog: {
    position: 'relative',
    width: '100%',
    maxHeight: '100%',
    overflowY: 'auto',
    background: 'var(--color-page)',
    border: '1px solid var(--color-line)',
    borderRadius: '16px',
    boxShadow: '0 30px 80px rgba(42,51,56,.22)',
    padding: '0',
  },
  body: { padding: '40px 34px 30px' },
  close: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 8,
    border: '1px solid var(--color-line)',
    background: 'transparent',
    cursor: 'pointer',
    color: 'var(--color-muted)',
    display: 'grid',
    placeItems: 'center',
  },
  progressRow: { display: 'flex', alignItems: 'center', gap: 14, marginBottom: 26, paddingRight: 40 },
  track: { flex: 1, height: 3, background: 'var(--color-surface)', borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', background: 'var(--color-accent)', transition: 'width .3s ease' },
  title: { fontSize: 24, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.1, margin: 0 },
  lead: { color: 'var(--color-muted)', fontSize: 15, margin: '14px 0 22px', lineHeight: 1.6 },
  card: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    textAlign: 'left',
    padding: '14px 16px',
    border: '1px solid var(--color-line-strong)',
    borderRadius: 10,
    cursor: 'pointer',
    transition: 'border-color .15s ease, background .15s ease',
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: '50%',
    border: '1.5px solid var(--color-line-strong)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioDot: { width: 9, height: 9, borderRadius: '50%', background: 'var(--color-accent)' },
  fields: { display: 'flex', flexDirection: 'column', gap: 16 },
  input: {
    width: '100%',
    height: 44,
    padding: '0 14px',
    borderRadius: 10,
    border: '1px solid var(--color-line-strong)',
    background: 'var(--color-page)',
    color: 'var(--color-ink)',
    fontSize: 15,
    fontFamily: 'var(--font-sans)',
  },
  textarea: {
    width: '100%',
    padding: '12px 14px',
    borderRadius: 10,
    border: '1px solid var(--color-line-strong)',
    background: 'var(--color-page)',
    color: 'var(--color-ink)',
    fontSize: 15,
    fontFamily: 'var(--font-sans)',
    resize: 'vertical',
  },
  error: { color: 'var(--color-danger)', fontSize: 14, marginTop: 14 },
  fieldError: { color: 'var(--color-danger)', fontSize: 13, marginTop: 6, lineHeight: 1.45 },
  footer: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 30 },
  doneActions: { display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8 },
};
