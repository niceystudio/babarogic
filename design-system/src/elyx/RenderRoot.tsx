// Elyx render root — wraps every render of this package's components in Elyx,
// as the `withTheme` decorator in .storybook/preview.tsx does in Storybook.
//
// It loads the extracted tokens and the site's base styles, and passes Elyx's
// colour scheme on the way the site does: tokens.css answers to a `.dark`
// class, the site to `data-theme='dark'`, so the wrapper carries both.
import type { ReactNode } from 'react';
import '../../tokens/tokens.css';
import '../styles/primitives.css';
import './root.css';

export type RenderRootProps = {
  colorScheme?: 'light' | 'dark';
  children?: ReactNode;
};

export function RenderRoot({ colorScheme = 'light', children }: RenderRootProps) {
  const dark = colorScheme === 'dark';
  return (
    <div
      className={dark ? 'elyx-root dark' : 'elyx-root'}
      data-theme={colorScheme}
      style={{ colorScheme }}
    >
      {children}
    </div>
  );
}

export default RenderRoot;
