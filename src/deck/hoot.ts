/* ------------------------------------------------------------------ *
 * HOOT CASE-STUDY DECK — the content for /present/hoot
 * ------------------------------------------------------------------ *
 *
 * The sibling of src/deck/flyr.ts: one case argued end to end, same
 * machinery, same nine-frame discipline. Where FLYR is the B2B financial
 * data story, this one is the 0-to-1 consumer story — a trust system
 * designed before a screen, and a design lead scaling across fifteen people.
 *
 * Cut down from a 17-slide source deck. The spine is three trade-offs
 * (identity, cold start, language); everything that did not survive
 * contact with that spine — the process slide, the collaboration slide,
 * the scope-cut slide, the whole 3b appendix — is gone on purpose. Anything
 * that lives only in the room belongs in Goran's head, not on the frame.
 *
 * Edit `client` before each call — it is the only company-specific string,
 * and it appears on the title slide and again in the closing frame.
 * ------------------------------------------------------------------ */

export const hoot = {
  /** Who this run of the deck is prepared for. The one thing to change. */
  client: 'Tide',

  /** Shown on the closing frame under the sign-off. */
  role: 'Product Designer',

  /**
   * Where the back control leaves to. It only applies when the deck was opened
   * cold (pasted link, new tab) — arriving from somewhere on the site, the
   * control walks the history back instead.
   */
  back: { href: '/work', label: 'Work' },

  meta: {
    client: 'HOOT',
    role: 'Product Designer & Design Lead',
    engagement: '12+ months, through launch',
    platform: 'iOS & Android · React Native',
  },

  /**
   * The live listing. The deck asserts "it shipped" on the outcome frame, and
   * an assertion in a deck about earned credibility should itself be checkable
   * — so the frame links out rather than asking to be believed.
   */
  store: {
    href: 'https://apps.apple.com/us/app/hoot-presence-based-social/id6749379954',
    label: 'Hoot: Presence-Based Social — App Store',
  },

  title: 'Designing a trust system for an app where showing up is the product.',
  lede: 'Pokémon Go meets Reddit meets real life. Product designer and design lead, 0 to 1 — discovery through to a shipped app, with two designers reporting to me.',

  tags: ['Trust & safety systems', 'Design leadership', '0 to 1', 'iOS & Android'],

  context: {
    head: 'Real life is happening. Digital is missing it.',
    points: [
      'People want to share without performing. No followers, no feed — proximity decides what is relevant.',
      'Proximity puts strangers in the same room, so credibility had to be the safety layer, not a feature bolted on later.',
      'A presence app is empty on day one. Cold start is the hardest UX moment the product has.',
    ],
    caption: 'Four personas mapped across discover, adapt, daily use and level up.',
  },

  role_slide: {
    head: 'I owned every design layer, and led the design team.',
    steps: [
      'Discovery — four personas, journey maps, and a behaviour model built on the Fogg framework.',
      'System and product — trust architecture, 80+ annotated screens, handoff specs.',
      'Brand and design system — identity, Figma library, copy and tone standards.',
      'Two designers, one on UX and one on brand. I set direction, reviewed, and held sign-off.',
    ],
    constraint:
      'A founder-led product moving weekly, distributed engineering, and no design language to inherit. Most of the job was building enough shared structure that fifteen people could build the same thing without me in every conversation.',
  },

  /**
   * Restored from the cut. It came back because the journey map exists as a
   * real artefact — the emotional curve carries the dip, and the behaviour row
   * carries the Fogg tags — so the frame now shows its working instead of
   * asserting three moments and moving on.
   */
  research: {
    head: 'She did not need more features. She needed permission to act.',
    lede: 'Four personas journey-mapped against the Fogg model — motivation, prompt and ability scored at every step. The curve is where the argument is.',
    moments: [
      { kind: 'The jump', name: 'Live activity nearby', note: 'Curiosity turns into action, but only against real-time proof that other people are here.' },
      { kind: 'The peak', name: 'First Landing earned', note: 'The habit loop closes. Feedback has to be immediate or it does not close at all.' },
      { kind: 'The pit', name: 'Before the first Echo', note: 'No friends visible, no certainty it is safe. This is the dip in the curve, and where we lose people.', key: true },
    ],
    caption: 'Mia’s journey map. The dip before the first Echo is the pit.',
  },

  system: {
    head: 'Trust had to be earned by behaviour, not declared.',
    lede: 'Four primitives, designed before a single screen. Every later decision resolves against them.',
    primitives: [
      { kind: 'Presence', name: 'Landings', note: 'GPS-verified check-ins. Rate limited, dwell required.' },
      { kind: 'Identity', name: 'Feathers', note: 'Six ranked markers across three tiers: self, user and platform attested.' },
      { kind: 'Reputation', name: 'Wingspan', note: 'A 1–100 trust score. Unlocks privileges, weights moderation.' },
      { kind: 'Proof', name: 'Nest', note: 'A public record of places actually visited. Not a follower count.' },
    ],
    caption: 'How a verified check-in converts into Wingspan and Feathers — and how it surfaces on a profile.',
  },

  /**
   * The spine. Three decisions, each with the option that lost, so the frame
   * argues rather than asserts. Order is deliberate: identity is the one that
   * shaped everything downstream, language is the one that proves the leadership.
   */
  tradeoffs: [
    {
      kicker: 'Trade-off 01 · Identity',
      head: 'Anonymity protects people. It also destroys trust.',
      lede: 'Weeks before launch, sign-up was auto-filling real names as public usernames. Working exactly as built. Wrong for the product.',
      rejected: {
        title: 'Real identity by default',
        note: 'Stronger trust and easier moderation — but it reintroduces performance, which is the problem we were there to solve.',
      },
      chosen: {
        title: 'Pseudonymous, revealed progressively',
        note: 'Generated handle and avatar at sign-up. Real name revealed only to confirmed connections. Trust carried by Wingspan and Feathers instead.',
      },
      effect:
        'Hide identity and reputation has to do identity’s job. That made Wingspan and the moderation flows load-bearing rather than secondary.',
      caption: 'Sign-up: social login, generated handle, then Feathers. The real name never becomes the public identity.',
    },
    {
      kicker: 'Trade-off 02 · Cold start',
      head: 'Never show a user an empty world.',
      lede: 'A map full of empty rooms is worse than a sparse map. Every tap is a disappointment, and the user learns the product is dead.',
      rejected: {
        title: 'Seed Canopies everywhere',
        note: 'Looks alive on day one. Teaches users that Canopies are empty — and that lesson is not reversible.',
      },
      chosen: {
        title: 'Landings everywhere, Canopies density-gated',
        note: 'Check-ins work solo from day one. The social layer only appears once activity thresholds are met, and an empty Canopy answers with matched Feathers and one soft nudge rather than a blank room.',
      },
      effect:
        'The rule I would point to is the 30-minute grace period: leave a Canopy and you keep access for half an hour. It costs almost nothing to build and it stops presence from becoming physical lock-in — the difference between a place you visit and a place you are trapped in.',
      caption:
        'Every module designed empty before it was designed full. “Nothing live within 2 mi.” “Quiet around here.” “Be the first — start one and bring your neighbourhood together.”',
    },
  ],

  language: {
    kicker: 'Trade-off 03 · Design system',
    head: 'One feature, three names, depending on who was talking.',
    lede: 'Users “claimed” or “checked into” the same thing. Engineering could not tell a Landing from a business in the feed. Not a UI bug — a language failure, and mine to fix.',
    deliverables: [
      { title: 'Copy & style guidelines', note: 'Casing, pluralisation and terminology per feature — with the logic, so others could extend it.' },
      { title: 'Feed & notification schema', note: 'One structure across every module: actor, location, time. Tone tiers running from playful up to a distinct emergency mode — red, no emoji, ARIA assertive.' },
      { title: 'Activity framework', note: '30+ event types with copy structure and data fields, extendable without new design input.' },
    ],
    effect:
      'Slow, invisible, no screenshots. It was also the only thing that scaled me across fifteen people, including the two designers working to it.',
    caption:
      'The Canopy flow mid-argument. Every red mark is an open question — including “Should this be a Conversation or a Thread?”',
  },

  outcome: {
    head: 'It shipped, on both stores, with the trust system intact.',
    stats: [
      { value: '2', label: 'Platforms live, launched at a physical community event' },
      { value: '80+', label: 'Screens with annotated specs, ARIA labels and edge-case logic' },
      { value: '30+', label: 'Documented event types the team built against' },
    ],
    footnote:
      'Still shipping — the App Store build is on 1.2.5. No retention or activation numbers, though: post-launch analytics sat outside my scope. What I can defend is decision quality. Continuing, I would instrument the pit first — the drop-off between entering a Canopy and posting a first Echo.',
    captions: [
      'The four core concepts, taught in app.',
      'Shipped flows across map, Canopy, Deals and profile.',
    ],
  },

  closing:
    'A system designed before a screen, a language fifteen people could build in, and a product that shipped.',
};
