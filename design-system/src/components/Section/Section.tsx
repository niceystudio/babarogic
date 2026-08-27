// Ported from src/components/Section.astro — markup mirrored as JSX.
//
// The page's structural unit: a sticky mono label in the narrow left rail, the
// content in the wide column, separated from the section above by a hairline.
import type { ReactNode } from 'react';
import '../../styles/primitives.css';
import './Section.css';

export type SectionProps = {
  /** The small uppercase index shown in the left rail. */
  label: string;
  /** Optional headline above the content. */
  title?: string;
  /** Anchor id, so the section can be linked to from the header nav. */
  id?: string;
  children?: ReactNode;
};

export function Section({ label, title, id, children }: SectionProps) {
  return (
    <section id={id} className="section">
      <div className="wrap section-grid">
        <aside className="section-aside">
          <span className="mono lbl">{label}</span>
        </aside>

        <div className="section-main">
          {title && <h2 className="section-title">{title}</h2>}
          <div className="section-content">{children}</div>
        </div>
      </div>
    </section>
  );
}

export default Section;
