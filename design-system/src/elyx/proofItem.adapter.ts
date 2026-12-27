// Elyx adapter: makes the slides of a ProofRail (`items: ProofItem[]`).
//
// Elyx calls it once per slide with the slide's index, so each slide takes the
// next real `proof:` entry of the chosen case study in src/content/projects/.
import type { ProofItem } from '../components/ProofRail/ProofRail';

type CaseStudy = 'omnisafe' | 'finiti-legal' | 'flyr-hospitality' | 'clerky' | 'fintelli';

const PROOF: Record<CaseStudy, { label: string; pending: string; caption: string }[]> = {
  omnisafe: [
    {
      label: 'Flow map',
      pending: 'proof-01-flow-map.jpg',
      caption: 'One flow map for 16 modules, drawn before any interface existed.',
    },
    {
      label: 'Tokens',
      pending: 'proof-02-tokens.jpg',
      caption: 'Primitive and semantic token layers across light and dark, each marked ready for dev.',
    },
    {
      label: 'Living prototype',
      pending: 'proof-03-living-prototype.mp4',
      caption:
        'The prototype consumes the same published libraries as the design files. A token change updates every screen in it.',
    },
  ],
  'finiti-legal': [
    {
      label: 'Provenance',
      pending: 'proof-01-provenance.jpg',
      caption: "The peer sentence sits next to the founder's own paragraph. Source first, then the suggestion.",
    },
    {
      label: 'Filing model',
      pending: 'proof-02-filing-model.jpg',
      caption: 'I proposed the filing centric structure. The CEO cut the versioning depth. Both calls were right.',
    },
    {
      label: 'Figma to code',
      pending: 'proof-03-figma-to-code.jpg',
      caption: 'Components in Figma, then the same components merged into the product repo.',
    },
    {
      label: 'Verification',
      pending: 'proof-04-verification.jpg',
      caption: 'Verification flows built from how tick and tie is actually done by hand today.',
    },
  ],
  'flyr-hospitality': [
    {
      label: 'Incremental revenue',
      pending: 'proof-01-incremental.jpg',
      caption: 'Incremental revenue opens into the displacement it accounts for. The number explains itself.',
    },
    {
      label: 'Configuration',
      pending: 'proof-02-configuration.jpg',
      caption:
        'Quotation setup split into three steps, so one form did not have to carry every tax and revenue configuration.',
    },
    {
      label: 'Comments',
      pending: 'proof-03-comments.jpg',
      caption: 'Commenting and tagging inside the forecast, where the argument was already happening.',
    },
  ],
  clerky: [
    {
      label: 'CSS slot bug',
      pending: 'proof-01-css-slot.jpg',
      caption:
        'A component was inferring a CSS slot it should have declared. Caught in review, the fix went into the architecture.',
    },
    {
      label: 'Pilot build',
      pending: 'proof-02-pilot.jpg',
      caption:
        'The token and component model shipped through a real build pipeline and held up at pilot scale on the Documents App.',
    },
    {
      label: 'Defect gate',
      pending: 'proof-03-defect-classification.jpg',
      caption: 'T1 blocking, T2 architectural, T3 minor, with zero T1 defects as the hard gate for the whole system.',
    },
  ],
  fintelli: [
    {
      label: 'Payday budgets',
      pending: 'proof-01-payday.jpg',
      caption: 'Budgets follow the payday cycle instead of the calendar month.',
    },
    {
      label: 'Categorisation',
      pending: 'proof-02-categorisation.jpg',
      caption: 'Automatic categorisation with a manual override, so the system can be wrong without being useless.',
    },
    {
      label: 'Shipped',
      pending: 'proof-03-shipped.jpg',
      caption: 'Live on the App Store and Google Play.',
    },
  ],
};

/** Pastel fills from the site's palette, one per slide in turn. */
const SHOT_FILLS = ['#d9d2ef', '#f6d9c4', '#cbdac4', '#f2e6bc'];

/** A flat 16:10 stand-in screenshot, as the ProofRail stories use. */
const shot = (text: string, fill: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000"><rect width="1600" height="1000" fill="${fill}"/><text x="800" y="520" font-family="ui-sans-serif, system-ui" font-size="64" fill="#26251f" text-anchor="middle">${text}</text></svg>`,
  )}`;

export function proofItem(
  {
    caseStudy = 'omnisafe',
    images = false,
    labels = true,
  }: {
    /** Whose `proof:` entries the slides show. */
    caseStudy?: CaseStudy;
    /** Off: every slide is the labelled "image pending" placeholder, as all of them ship today. */
    images?: boolean;
    /** Off: the caption index under the track drops its label column. */
    labels?: boolean;
  } = {},
  index = 0,
): ProofItem {
  const entries = PROOF[caseStudy];
  const entry = entries[index % entries.length];
  return {
    caption: entry.caption,
    label: labels ? entry.label : undefined,
    pending: entry.pending,
    src: images ? shot(entry.label, SHOT_FILLS[index % SHOT_FILLS.length]) : undefined,
  };
}
