/* ------------------------------------------------------------------ *
 * INTERVIEW DECK — edit this file before each call, then open /present
 * ------------------------------------------------------------------ *
 *
 * This is the in-person presentation deck (the "close"), NOT the public
 * site (the "hook"). It is meant to be driven live by you, full-screen,
 * with the keyboard (→ / ← / Space). Slides are intentionally SPARSE —
 * big visuals, few words. You tell the story; the slide is the prompt.
 *
 * It is noindex + excluded from sitemaps. Customise it per interview:
 *   1. Set `client`, `role`, `date`.
 *   2. Edit `opening` — your one-line positioning for THIS company.
 *   3. Pick which projects to walk through in `featured` (by file id:
 *      ledger · atlas · vitals · northwind · cadence). Order = talk order.
 *      Add `angle` to reframe a project for this specific audience, and
 *      `points` for the 2–3 things you want to remember to say.
 *   4. Edit `closing`.
 * ------------------------------------------------------------------ */

export interface FeaturedProject {
  /** Project file id, e.g. 'ledger' (matches src/content/projects/*.mdx). */
  id: string;
  /** Optional: reframe this project's headline for THIS audience. */
  angle?: string;
  /** Optional: 2–3 sparse talking-point prompts (you narrate the rest). */
  points?: string[];
}

export interface Interview {
  /** Who you're presenting to — shown on the title slide. */
  client: string;
  /** The role / context you're presenting for. */
  role: string;
  /** Human date string, e.g. 'June 2026'. */
  date: string;
  /** Big opening positioning line — your thesis for this company. */
  opening: string;
  /** Projects to walk through, in talk order. */
  featured: FeaturedProject[];
  /** Closing line before the contact slide. */
  closing: string;
}

export const interview: Interview = {
  client: '[Company]',
  role: 'Senior Product Designer',
  date: 'June 2026',

  opening:
    'I design 0→1 products and the systems that let teams keep shipping them.',

  featured: [
    {
      id: 'ledger',
      angle: 'From a founder thesis to a launched MVP in 14 weeks.',
      points: [
        'Why I started with the riskiest flows, not the visuals',
        'How the seed design system paid off post-launch',
        'What I’d do differently with more runway',
      ],
    },
    {
      id: 'atlas',
      angle: 'Turning three diverging products into one shared system.',
      points: [
        'How I quantified the drift to get buy-in',
        'Governance is what makes a system survive',
      ],
    },
    {
      id: 'vitals',
      angle: 'Designing for expert users where a wrong pixel has real cost.',
      points: [
        'Shadowing data managers reshaped the whole model',
        'Role-based surfaces beat one crowded screen',
      ],
    },
  ],

  closing: 'Where I’d add the most value on your team.',
};
