import { useEffect, useRef, useState, type CSSProperties } from 'react';

/**
 * Multi-step client intake modal.
 * Opens on `window` event 'open-intake' (dispatched by any CTA button).
 *
 * [replace] Set FORM_ENDPOINT to your Formspree / Web3Forms endpoint.
 * While it still contains "REPLACE", the modal runs in demo mode (no network).
 */
const FORM_ENDPOINT = 'https://formspree.io/f/REPLACE_ME';
const RECEIVING_EMAIL = 'goran@nicey.studio';
const CAL_URL = 'https://cal.com/babarogic';

type Choice = { key: string; options: string[] };

const PROJECT_TYPES = [
  '0→1 product design',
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
  const [error, setError] = useState('');

  const [projectType, setProjectType] = useState('');
  const [budget, setBudget] = useState('');
  const [timeline, setTimeline] = useState('');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [details, setDetails] = useState('');
  const honeypotRef = useRef<HTMLInputElement>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const TOTAL = 5;

  const reset = () => {
    setStep(0);
    setDone(false);
    setError('');
    setSubmitting(false);
  };

  const close = () => {
    setOpen(false);
    lastFocus.current?.focus?.();
  };

  useEffect(() => {
    const onOpen = () => {
      lastFocus.current = document.activeElement as HTMLElement;
      reset();
      setOpen(true);
    };
    window.addEventListener('open-intake', onOpen);
    return () => window.removeEventListener('open-intake', onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') trapTab(e);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => {
      const focusable = dialogRef.current?.querySelector<HTMLElement>(
        'button, [href], input, textarea, select',
      );
      focusable?.focus();
    }, 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      clearTimeout(t);
    };
  }, [open, step, done]);

  const trapTab = (e: KeyboardEvent) => {
    const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), textarea, select',
    );
    if (!nodes || nodes.length === 0) return;
    const list = Array.from(nodes).filter((n) => n.offsetParent !== null);
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const canNext = () => {
    if (step === 0) return !!projectType;
    if (step === 1) return !!budget;
    if (step === 2) return !!timeline;
    if (step === 3) return name.trim().length > 1 && emailOk(email);
    return true;
  };

  const next = () => {
    if (!canNext()) return;
    if (step < TOTAL - 1) setStep((s) => s + 1);
    else submit();
  };
  const back = () => setStep((s) => Math.max(0, s - 1));

  const submit = async () => {
    if (honeypotRef.current?.value) return; // bot
    setSubmitting(true);
    setError('');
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
      if (!FORM_ENDPOINT.includes('REPLACE')) {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Network');
      } else {
        await new Promise((r) => setTimeout(r, 600)); // demo mode
      }
      setDone(true);
    } catch {
      setError('Something went wrong. Email me directly at ' + RECEIVING_EMAIL + '.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const anim = isReduced() ? {} : { animation: 'intake-in .22s cubic-bezier(.2,.6,.2,1)' };

  return (
    <div
      style={S.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="intake-title"
        style={{ ...S.dialog, ...anim }}
      >
        <button type="button" aria-label="Close" style={S.close} onClick={close}>
          ✕
        </button>

        {done ? (
          <div style={S.body}>
            <span className="mono">message sent</span>
            <h2 style={S.title} id="intake-title">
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
                Book a call →
              </a>
              <button type="button" className="btn btn-ghost" onClick={close}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <div style={S.body}>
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
                <Cards options={PROJECT_TYPES} value={projectType} onChange={setProjectType} />
              </Step>
            )}
            {step === 1 && (
              <Step title="What’s the budget range?" id="intake-title">
                <Cards options={BUDGETS} value={budget} onChange={setBudget} cols={2} />
              </Step>
            )}
            {step === 2 && (
              <Step title="What’s your timeline?" id="intake-title">
                <Cards options={TIMELINES} value={timeline} onChange={setTimeline} cols={2} />
              </Step>
            )}
            {step === 3 && (
              <Step title="A little about you." id="intake-title">
                <div style={S.fields}>
                  <Field label="Name" value={name} onChange={setName} placeholder="Jane Doe" autoFocus />
                  <Field
                    label="Company / website"
                    value={company}
                    onChange={setCompany}
                    placeholder="acme.com (optional)"
                  />
                  <Field
                    label="Email"
                    value={email}
                    onChange={setEmail}
                    placeholder="jane@acme.com"
                    type="email"
                    invalid={email.length > 0 && !emailOk(email)}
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

            {error && <p style={S.error}>{error}</p>}

            <div style={S.footer}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={back}
                style={{ visibility: step === 0 ? 'hidden' : 'visible' }}
              >
                ← Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={next}
                disabled={!canNext() || submitting}
                style={!canNext() || submitting ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
              >
                {submitting ? 'Sending…' : step === TOTAL - 1 ? 'Send inquiry →' : 'Continue →'}
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`@keyframes intake-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}`}</style>
    </div>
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

function Cards({
  options,
  value,
  onChange,
  cols = 1,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  cols?: number;
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 10 }}>
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            aria-pressed={active}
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
  autoFocus,
  invalid,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  autoFocus?: boolean;
  invalid?: boolean;
}) {
  return (
    <label style={{ display: 'block' }}>
      <span className="mono" style={{ display: 'block', marginBottom: 7 }}>
        {label}
      </span>
      <input
        type={type}
        value={value}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        style={{ ...S.input, borderColor: invalid ? '#c0564f' : 'var(--color-line-strong)' }}
      />
    </label>
  );
}

const S: Record<string, CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 90,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    background:
      'linear-gradient(160deg, rgba(42,51,56,.42) 0%, rgba(71,88,92,.5) 100%)',
    backdropFilter: 'blur(3px)',
  },
  dialog: {
    position: 'relative',
    width: '100%',
    maxWidth: 560,
    maxHeight: 'calc(100vh - 48px)',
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
    fontSize: 13,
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
  error: { color: '#a3473f', fontSize: 14, marginTop: 14 },
  footer: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 30 },
  doneActions: { display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8 },
};
