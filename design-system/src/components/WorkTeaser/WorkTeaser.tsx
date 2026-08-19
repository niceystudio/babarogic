// Ported from src/components/WorkTeaser.astro — markup mirrored as JSX.
//
// Homepage work teaser — the "trailer". Leads with the OUTCOME, not the title.
// Deliberately shallow: it teases a few projects and links out to the case
// pages, but the deep storytelling lives in the in-person deck, not here.
//
// Decoupled from astro:content — the Astro version takes CollectionEntry<'projects'>[];
// this takes the plain shape below so the workshop needs no content layer.
import '../../styles/primitives.css';
import './WorkTeaser.css';

export type WorkTeaserProject = {
  /** Slug — the row links to /work/{id}. */
  id: string;
  title: string;
  type: string;
  year: string | number;
  summary: string;
  capabilities: string[];
  /** Client-backed cases lead differently from self-directed ones. */
  client?: string;
  outcome?: string;
  /** Cover image src. When absent the slot is held by a gradient placeholder. */
  cover?: string;
};

export type WorkTeaserProps = {
  projects: WorkTeaserProject[];
  /** Href for the trailing "All work" link. */
  allHref?: string;
};

const name = (title: string) => title.split(' — ')[0];

export function WorkTeaser({ projects, allHref = '/work' }: WorkTeaserProps) {
  return (
    <>
      <ol className="teaser">
        {projects.map((p) => (
          <li key={p.id}>
            <a className="teaser-row" href={`/work/${p.id}`}>
              <span className="teaser-cover">
                {p.cover ? (
                  <img src={p.cover} alt={name(p.title)} width={640} height={400} />
                ) : (
                  /* hero shot pending — hold the slot rather than collapse the row */
                  <span className="teaser-empty grad-cover grid-bg" aria-hidden="true" />
                )}
              </span>

              <span className="teaser-text">
                <span className="mono teaser-meta">
                  {p.client ? `${p.client} · ${p.type}` : `${p.type} · ${p.year}`}
                </span>
                {/* the case-study title IS the hook — lead with it, and let the
                    outcome (where one is confirmed) sit under it as the payoff */}
                <span className="teaser-outcome">
                  {p.client ? p.title : (p.outcome ?? p.summary)}
                </span>
                <span className="teaser-name">
                  {p.client ? (p.outcome ?? p.capabilities.join(' · ')) : name(p.title)}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ol>

      <a className="link teaser-all" href={allHref}>
        All work
      </a>
    </>
  );
}

export default WorkTeaser;
