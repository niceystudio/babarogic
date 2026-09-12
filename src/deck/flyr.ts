/* ------------------------------------------------------------------ *
 * FLYR CASE-STUDY DECK — the content for /present/flyr
 * ------------------------------------------------------------------ *
 *
 * A single-case presentation: the FLYR Hospitality group-quotation work,
 * walked through end to end. Unlike src/deck/interview.ts (the multi-project
 * "close"), this one is dense on purpose — it is the case study itself,
 * argued slide by slide, and it has to hold up both when Goran drives it
 * live and when a hiring manager clicks through the link alone.
 *
 * Edit `client` before each call — it is the only company-specific string,
 * and it appears on the title slide and again in the closing frame.
 * The narrative below stays the same across companies.
 * ------------------------------------------------------------------ */

export const flyr = {
  /** Who this run of the deck is prepared for. The one thing to change. */
  client: 'Tide',

  /** Shown on the title slide under the "prepared for" kicker. */
  role: 'Senior Product Designer',

  /**
   * Where the back control leaves to. It only applies when the deck was opened
   * cold (pasted link, new tab) — arriving from somewhere on the site, the
   * control walks the history back instead, so it returns you to the row you
   * clicked rather than dumping you at a fixed page.
   */
  back: { href: '/work/flyr-hospitality', label: 'Case study' },

  meta: {
    client: 'FLYR Hospitality',
    role: 'Senior Product Designer',
    engagement: 'May 2024 — November 2024',
    industry: 'Hospitality revenue management',
  },

  title: 'Making group booking profitability visible to hotel revenue teams.',
  lede: 'Embedded in an existing platform and engineering team, on the Group Quotation and Collaboration tools.',

  tags: ['Financial data UX', 'Cross-functional collaboration', 'Embedded in an existing product', 'B2B SaaS'],

  context: {
    head: 'Hotels could not tell whether a group booking was actually profitable.',
    points: [
      'Group quotation was slow and manual, so deals dropped off before a quote was even finished.',
      'The financial data that decides the deal — incremental profit, VAT handling — was missing or scattered across tools.',
      'Revenue teams had no way to discuss a quote inside the platform, so decisions happened over email, outside the system.',
      'Every property runs its own tax and revenue setup, so nothing could be a fixed layout.',
    ],
  },

  role_slide: {
    head: 'Embedded in FLYR’s product and team, not building from zero.',
    steps: [
      'Ran research and interviews with hotel partners and advisory board members to learn how group deals are really evaluated.',
      'Designed and tested interactive prototypes for the profitability metrics and the collaboration layer.',
      'Worked directly with product managers and engineers, so every decision was checked against business goals and technical reality.',
    ],
  },

  tradeoff: {
    head: 'Show the real financial complexity without burying the non-financial user.',
    lede: 'Group revenue, group profit, incremental revenue, incremental profit — each of them inclusive and exclusive of VAT. Too much to show flat. Too important to hide.',
    decision:
      'Expandable KPI cards. The default view stays simple and scannable; anyone who needs the VAT and incremental breakdown can open into it. One page, two levels of depth, instead of two pages for two kinds of user.',
  },

  collaboration: {
    head: 'The decisions were happening in email. We moved them into the product.',
    points: [
      'In-app commenting with tagging and thread resolution, built directly with engineering.',
      'Live user indicators, so a revenue team could see who else was in the module.',
      'Consolidated notifications in place of scattered email threads.',
      'Rolled out module by module, so it could be validated before it spread.',
    ],
  },

  proof: {
    head: 'From a flat quote to a workflow with visible profitability and live collaboration.',
    captions: [
      'Every future quotation in one list, with incremental accommodation revenue on the row — the number that decides the deal, visible before you open anything.',
      'Setup split across three steps, so a single form did not have to carry every tax and revenue configuration a property might run.',
    ],
  },

  outcome: {
    head: 'From an invisible number to a tool teams actually made decisions in.',
    stats: [
      { value: 'MVP', label: 'Group Quotation shipped' },
      { value: 'In-app', label: 'Commenting, tagging, and thread resolution' },
      { value: 'Phased', label: 'Collaboration rollout across modules' },
    ],
    footnote: 'Delivery outcomes. No percentage impact is claimed without a traceable measurement source.',

  },

  closing: 'Financial data made legible, inside a live product, working directly with an existing PM and engineering team.',
};
