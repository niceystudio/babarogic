import './preview.css';
import type { Preview, Decorator } from '@storybook/react-vite';
import { useEffect } from 'react';

/**
 * Theme decorator.
 *
 * The extracted tokens ship two modes (Light / Dark). The source app switches
 * on `html[data-theme='dark']`; the generated tokens.css also answers to a
 * `.dark` class, and preview.css's @custom-variant covers both. So the wrapper
 * sets the class AND the attribute, and mirrors the attribute onto <html> too —
 * components like ThemeToggle read it from the document.
 */
const withTheme: Decorator = (Story, context) => {
  const theme = (context.globals.theme as 'light' | 'dark') ?? 'light';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <div
      className={theme === 'dark' ? 'dark' : undefined}
      data-theme={theme}
      style={{ background: 'var(--color-desk)', color: 'var(--color-ink)', padding: '24px' }}
    >
      <Story />
    </div>
  );
};

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Token mode',
      toolbar: {
        title: 'Theme',
        icon: 'sun',
        items: [
          { value: 'light', icon: 'sun', title: 'Light' },
          { value: 'dark', icon: 'moon', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },

  initialGlobals: { theme: 'light' },

  decorators: [withTheme],

  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo',
    },
  },
};

export default preview;
