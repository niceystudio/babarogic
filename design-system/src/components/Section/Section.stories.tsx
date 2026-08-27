// Ported from src/components/Section.astro — labels and titles are the real
// ones observed in src/pages/index.astro.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Section } from './Section';

const meta = {
  title: 'Components/Section',
  component: Section,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  args: {
    label: 'work',
    title: 'Selected work',
    children: (
      <p style={{ maxWidth: '58ch', color: 'var(--color-ink-2)' }}>
        Section content owns its own inner layout — the shell only supplies the label rail, the
        headline and the hairline above.
      </p>
    ),
  },
} satisfies Meta<typeof Section>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The standard shape: mono label, headline, content. */
export const Default: Story = {};

/** `title` is optional — some sections carry only the label rail. */
export const LabelOnly: Story = {
  args: { label: 'activity', title: undefined },
};

/** Stacked sections, showing how the hairline rules separate them. */
export const Stacked: Story = {
  render: () => (
    <>
      <Section id="work" label="work" title="Selected work">
        <p style={{ maxWidth: '58ch', color: 'var(--color-ink-2)' }}>
          Leads with the outcome, not the title.
        </p>
      </Section>
      <Section id="capabilities" label="capabilities" title="What I can help with">
        <p style={{ maxWidth: '58ch', color: 'var(--color-ink-2)' }}>
          Design systems, design engineering, product design, strategy.
        </p>
      </Section>
      <Section id="experience" label="experience" title="Where I've worked">
        <p style={{ maxWidth: '58ch', color: 'var(--color-ink-2)' }}>
          The label rail goes sticky once the section is taller than the viewport.
        </p>
      </Section>
    </>
  ),
};
