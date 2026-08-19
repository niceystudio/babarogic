// Ported from src/components/WorkTeaser.astro.
// Fixtures are the real case studies from src/content/projects/, so the story
// exercises both branches of the copy logic (client-backed vs self-directed)
// and the pending-cover placeholder.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { WorkTeaser, type WorkTeaserProject } from './WorkTeaser';

const fintelli: WorkTeaserProject = {
  id: 'fintelli',
  title: 'People lose track of where their money actually goes',
  client: 'Fintelli',
  outcome: '60% user retention (self-reported)',
  type: 'Fintech',
  year: 2021,
  summary:
    'Money apps are built for people who already understand money. Everyone else opens one, sees a wall of transactions, and closes it.',
  capabilities: ['0 to 1 product design', 'Mobile', 'Research'],
};

const omnisafe: WorkTeaserProject = {
  id: 'omnisafe',
  title: 'Staff who had used terminals for years needed new software',
  client: 'Omnisafe',
  outcome: 'The full system was tested with real employees before engineering started',
  type: 'Insurance',
  year: 2023,
  summary:
    'Policies, claims, appointments and client records lived in separate terminal systems people had used for years.',
  capabilities: ['0 to 1 product design', 'Design system', 'Enterprise UX'],
};

const qbench: WorkTeaserProject = {
  id: 'qbench-design-system',
  title: 'No one owned the design system, so nothing in the product agreed with itself',
  client: 'QBench',
  type: 'LIMS software',
  year: 2025,
  summary:
    'A B2B SaaS product built for years without a single designer in the room. Every screen was a developer’s best guess.',
  capabilities: ['Design system architecture', 'Figma to code workflow', 'Token systems'],
};

const meta = {
  title: 'Components/WorkTeaser',
  component: WorkTeaser,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof WorkTeaser>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The homepage list as it ships — three cases, covers still pending. */
export const Default: Story = {
  args: { projects: [fintelli, omnisafe, qbench] },
};

/** One row, so the grid and the copy hierarchy are easy to read. */
export const SingleRow: Story = {
  args: { projects: [fintelli] },
};

/** A client-backed case with no confirmed outcome falls back to the capability list. */
export const NoOutcome: Story = {
  args: { projects: [qbench] },
};

/** Self-directed work (no `client`) leads with the outcome and trails the name. */
export const SelfDirected: Story = {
  args: {
    projects: [
      {
        id: 'clerky-design-system',
        title: 'Clerky — a design system built in the open',
        type: 'Design system',
        year: 2024,
        summary: 'A system built end to end, in public, to show the working rather than the result.',
        capabilities: ['Design system architecture', 'Tokens', 'Documentation'],
      },
    ],
  },
};
