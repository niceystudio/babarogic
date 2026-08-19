// Ported from src/components/ProofRail.astro.
// Fixtures are the real `proof:` entries from src/content/projects/ — which are
// all still `pending:` in the repo, so the placeholder path is the default here
// too. `WithImages` exercises the image path with generated data-URI shots.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProofRail, type ProofItem } from './ProofRail';

/** A flat 16:10 shot, so the image path can be demoed without binary fixtures. */
const shot = (text: string, bg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000">
       <rect width="1600" height="1000" fill="${bg}"/>
       <text x="800" y="520" font-family="ui-sans-serif, system-ui" font-size="64"
             fill="#26251f" text-anchor="middle">${text}</text>
     </svg>`,
  )}`;

const omnisafe: ProofItem[] = [
  {
    label: 'Flow map',
    pending: 'proof-01-flow-map.jpg',
    caption: 'One flow map for 16 modules, drawn before any interface existed.',
  },
  {
    label: 'Tokens',
    pending: 'proof-02-tokens.jpg',
    caption:
      'Primitive and semantic token layers across light and dark, each marked ready for dev.',
  },
  {
    label: 'Modules',
    pending: 'proof-03-modules.jpg',
    caption: 'Sixteen modules designed at once, tested with real employees before engineering.',
  },
];

const meta = {
  title: 'Components/ProofRail',
  component: ProofRail,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ProofRail>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The shipping state: images not yet produced, so every slide is a labelled
 * placeholder and the block stays visible in build.
 */
export const Pending: Story = {
  args: { items: omnisafe },
};

/** With real shots — drag the track, or use the arrows and arrow keys. */
export const WithImages: Story = {
  args: {
    items: omnisafe.map((it, i) => ({
      ...it,
      src: shot(it.label ?? `Shot ${i + 1}`, ['#d9d2ef', '#f6d9c4', '#cbdac4'][i % 3]),
    })),
  },
};

/** No `label` on any item — the caption index drops to two columns. */
export const CaptionsOnly: Story = {
  args: {
    items: [
      {
        src: shot('Payday budgets', '#f2e6bc'),
        caption: 'Budgets follow the payday cycle instead of the calendar month.',
      },
      {
        src: shot('Categorisation', '#d9d2ef'),
        caption: 'Spending sorts itself, so the first screen is already useful.',
      },
    ],
  },
};

/** A single shot — both arrows sit disabled at the ends of the track. */
export const SingleItem: Story = {
  args: {
    items: [{ src: shot('Flow map', '#cbdac4'), label: 'Flow map', caption: 'One flow map for 16 modules.' }],
  },
};

/** A longer run, so the counter and the grouped caption index carry more weight. */
export const LongRun: Story = {
  args: {
    items: Array.from({ length: 7 }, (_, i) => ({
      src: shot(`Shot ${i + 1}`, ['#d9d2ef', '#f6d9c4', '#cbdac4', '#f2e6bc'][i % 4]),
      label: `Step ${i + 1}`,
      caption: `Frame ${i + 1} of the walkthrough — the active row follows the scroll.`,
    })),
  },
};
