// Ported from src/components/Button.astro — variants mirror real call sites in
// Header.astro, Footer.astro, index.astro and present/index.astro.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'ghost'] },
    href: { control: 'text' },
  },
  args: { children: 'Start a project' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The solid ink pill — the page's single primary action. */
export const Primary: Story = {
  args: { variant: 'primary' },
};

/** Hairline-outlined, for secondary actions sitting next to a primary. */
export const Ghost: Story = {
  args: { variant: 'ghost', children: 'View work' },
};

/** With `href` the control renders as an `<a>` — same pill, real link semantics. */
export const AsLink: Story = {
  args: { variant: 'ghost', href: '/work', children: 'All work' },
};

/** The external-link call site: `target`/`rel` pass straight through. */
export const ExternalLink: Story = {
  args: {
    variant: 'ghost',
    href: 'https://github.com/babarogic',
    target: '_blank',
    rel: 'noopener',
    children: 'GitHub',
  },
};

/** Both variants side by side — the real pairing in the header and footer. */
export const Pairing: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <Button variant="primary">Start a project</Button>
      <Button variant="ghost" href="/work">
        View work
      </Button>
    </div>
  ),
};
