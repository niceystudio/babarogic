// What the intake form can send. Shared by the form (IntakeModal.tsx) and the
// function that emails it (api/inquiry.ts), so the two can't drift apart.

export const PROJECT_TYPES = [
  'Product design',
  'Design system',
  'Product audit / UX review',
  'Ongoing design partner',
  'Something else',
];
export const BUDGETS = ['Under $5k', '$5–15k', '$15–40k', '$40k+'];
export const TIMELINES = ['Ready now', '1–3 months', '3–6 months', 'Just exploring'];

export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Longest answer accepted per text field. */
export const LIMITS = { name: 100, company: 200, email: 200, details: 5000 };

/** The form can't be sent sooner than this after it opens. Nobody is that fast. */
export const MIN_FILL_MS = 3000;
