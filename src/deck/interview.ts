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
 *      finiti-legal · clerky-design-system · qbench-design-system ·
 *      qbench-status-workflows). Order = talk order.
 *      Add `angle` to reframe a project for this specific audience, and
 *      `points` for the 2–3 things you want to remember to say.
 *   4. Edit `closing`.
 * ------------------------------------------------------------------ */

export interface FeaturedProject {
  /** Project file id, e.g. 'finiti-legal' (matches src/content/projects/*.mdx). */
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
      id: 'finiti-legal',
      angle: 'Founding designer: first discovery call to shipped v1 in under six months.',
      points: [
        'Why a lawyer won’t sign a sentence they can’t trace to its source',
        'I proposed the filing-centric structure; the CEO cut the versioning depth',
        'Design system in Figma, then the same components merged in the repo',
      ],
    },
    {
      id: 'clerky-design-system',
      angle: 'Design handoff breaks when the recipient is an AI, not a person.',
      points: [
        'Three-tier tokens, with AI-context docs so agents parse intent instead of inferring it',
        'A component was inferring a CSS slot it should have declared — fixed in the architecture',
        'T1/T2/T3 defects, with zero T1 as the hard gate',
      ],
    },
    {
      id: 'qbench-design-system',
      angle: 'No one owned the system, so nothing in the product agreed with itself.',
      points: [
        'Years of a B2B product built with no designer in the room',
        'Semantic tokens across libraries, piloted before a system-wide rollout',
        'Code Connect as the contract between design and engineering',
      ],
    },
  ],

  closing: 'Where I’d add the most value on your team.',
};
