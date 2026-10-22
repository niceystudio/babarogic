/* ------------------------------------------------------------------ *
 * HOOT — SHORT CUT. The content for /present/hoot-2
 * ------------------------------------------------------------------ *
 *
 * A second reading of the same engagement, seven frames instead of ten.
 * Where /present/hoot argues three trade-offs in sequence and shows the
 * working, this one leads with the product thesis — no followers, no
 * feed, so trust has to come from somewhere else — and spends its middle
 * on the cold start and the trust model, then closes on proof.
 *
 * Use this one when the slot is short or the room is non-specialist.
 * Use /present/hoot when they want to see how the decisions were made.
 *
 * Same shell, same tokens: both pull src/styles/deck.css so they cannot
 * drift apart visually.
 * ------------------------------------------------------------------ */

export const hoot2 = {
  /** Who this run of the deck is prepared for. The one thing to change. */
  client: 'Tide',

  /** Shown on the closing frame under the sign-off. */
  role: 'Product Designer',

  back: { href: '/work/hoot', label: 'Case study' },

  meta: {
    client: 'Hoot App, Inc.',
    role: 'Design Lead',
    engagement: 'Concept through launch',
    platform: 'iOS & Android',
  },

  /** The live listing — the close claims it shipped, so the claim links out. */
  store: {
    href: 'https://apps.apple.com/us/app/hoot-presence-based-social/id6749379954',
    label: 'Hoot: Presence-Based Social — App Store',
  },

  title: 'A social app with no followers and no feed had to earn trust another way.',
  lede: '0 to 1 design, from concept to a shipped v1 — brand, trust model and product design for a location-based social platform.',

  tags: ['0 to 1 product design', 'Brand identity', 'Trust and safety UX', 'Consumer social'],

  context: {
    head: 'People are surrounded by community, and digitally isolated from it.',
    points: [
      'Existing platforms reward performance and popularity, not presence. Users are tired of curated feeds and want to know what is happening around them right now.',
      'Hoot’s answer: a social layer on top of the physical world, where proximity earns access and presence earns trust.',
      'The catch — a brand new platform starts with zero activity. Cold start is the product’s single most critical UX moment.',
      'Tone had to land in a narrow band: local and human, without tipping into childish or corporate.',
    ],
  },

  role_slide: {
    head: 'Joined at concept stage, led every design layer through a shipped v1.',
    steps: [
      'Research and behavioural mapping across four personas, using motivation mapping and journey analysis to find the moments that actually drive or kill adoption.',
      'Designed the trust and reputation system before touching UI, since it had to carry the entire product’s credibility.',
      'Built the brand and illustration system from zero, then the component library and product flows, handed off spec-ready for engineering.',
    ],
    caption: 'Shipped flows across map, Canopy, Deals and profile.',
  },

  tradeoff: {
    head: 'A new user opens the app to an empty local feed. That is the moment the product lives or dies.',
    lede: 'No followers, no history, no proof anyone real is nearby. Push too hard for a first post and it feels performative — the exact thing users are trying to escape. Say nothing and the app feels dead.',
    decision:
      'A low-pressure prompt system: surface real nearby activity where it exists, suggest a low-stakes first action, and give one soft nudge to post. Never fabricated social proof. The goal was emotional permission to act, not another feature.',
    caption:
      'Every module designed empty before it was designed full. “Nothing live within 2 mi.” “Quiet around here.” “Be the first — start one and bring your neighbourhood together.”',
  },

  trust: {
    head: 'Strangers in physical proximity will not trust each other on a self-reported profile.',
    points: [
      'A trust score earned through real behaviour rather than declared credentials — credibility built through presence.',
      'Tiered credibility markers: self-attested, peer-attested and platform-verified.',
      'GPS-verified physical check-ins as the strongest trust signal in the system.',
      'A distinct emergency mode — different visual language, direct wording, no ambiguity — for the one state where a friendly tone has to disappear.',
    ],
    caption: 'How a verified check-in converts into Wingspan and Feathers.',
  },

  /**
   * Four panels, each captioned for the image actually behind it. The source
   * deck captioned the map shot as onboarding and a conversation shot as
   * discovery; the onboarding panel now uses the sign-up flow and the map
   * keeps discovery, so no caption describes a screen the reader cannot see.
   */
  proof: {
    head: 'From concept to a full brand, trust system, and 80+ shipped screens.',
    items: [
      { label: 'Brand system.', note: 'Wordmark, illustration direction and tone, built from zero.' },
      { label: 'Core flow.', note: 'Onboarding through to the first local action.' },
      { label: 'Discovery.', note: 'Map-based, built around presence rather than a feed.' },
      { label: 'Profile and trust display.', note: 'Reputation made visible without turning into a leaderboard.' },
    ],
  },

  outcome: {
    statement:
      'Shipped to iOS and Android. 80+ screens, handed off with edge cases and accessibility annotations, built without a designer re-explaining every decision.',
    stats: [
      { value: '0→1', label: 'Concept to shipped app' },
      { value: '80+', label: 'Screens, lo-fi through hi-fi' },
      { value: '2', label: 'Mobile platforms' },
    ],
  },
};
