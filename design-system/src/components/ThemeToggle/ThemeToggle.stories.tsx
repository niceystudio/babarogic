// Ported from src/components/ThemeToggle.astro.
// Most stories set `applyToDocument: false` so the button does not fight the
// Storybook theme toolbar — one story opts back in to show the real behaviour.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ThemeToggle } from './ThemeToggle';

const meta = {
  title: 'Components/ThemeToggle',
  component: ThemeToggle,
  tags: ['autodocs'],
  argTypes: {
    defaultMode: { control: 'inline-radio', options: ['auto', 'light', 'dark'] },
    autoResolvesTo: { control: 'inline-radio', options: ['light', 'dark'] },
  },
  args: { applyToDocument: false },
} satisfies Meta<typeof ThemeToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The resting state: following daylight, sun showing, dot under the icon. */
export const Auto: Story = {
  args: { defaultMode: 'auto', autoResolvesTo: 'light' },
};

/** Auto after dusk — same mode, moon icon, dot still showing. */
export const AutoAfterDusk: Story = {
  args: { defaultMode: 'auto', autoResolvesTo: 'dark' },
};

/** Pinned light: no dot, the sky is no longer driving. */
export const AlwaysLight: Story = {
  args: { defaultMode: 'light' },
};

/** Pinned dark. */
export const AlwaysDark: Story = {
  args: { defaultMode: 'dark' },
};

/** The live control — this one writes `data-theme` onto `<html>` as the app does. */
export const DrivesTheDocument: Story = {
  args: { defaultMode: 'auto', applyToDocument: true },
};

/** All three states side by side. */
export const AllStates: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <ThemeToggle defaultMode="auto" autoResolvesTo="light" applyToDocument={false} />
      <ThemeToggle defaultMode="light" applyToDocument={false} />
      <ThemeToggle defaultMode="dark" applyToDocument={false} />
    </div>
  ),
};
