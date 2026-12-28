// Elyx adapter: makes the rows of a WorkTeaser (`projects: WorkTeaserProject[]`).
//
// Elyx calls it once per row with the row's index, so each row takes the next
// real case study from src/content/projects/, in the homepage's `order`.
import type { WorkTeaserProject } from '../components/WorkTeaser/WorkTeaser';

type Case = Required<Pick<WorkTeaserProject, 'id' | 'title' | 'client' | 'type' | 'year' | 'summary' | 'capabilities'>> &
  Pick<WorkTeaserProject, 'outcome'>;

/** The published case studies, sorted by their `order` frontmatter. */
const CASES: Case[] = [
  {
    id: 'finiti-legal',
    title: 'Small companies face the same SEC scrutiny as giants',
    client: 'Finiti Legal',
    outcome: 'First discovery call to shipped v1 in under six months',
    type: 'Legal tech',
    year: 2025,
    summary:
      'A 300 million dollar company faces the same SEC scrutiny as a 30 billion dollar one, without the 30 person legal team.',
    capabilities: ['0 to 1 product design', 'Design system', 'Shipped in code'],
  },
  {
    id: 'clerky-design-system',
    title: 'Design handoff breaks the moment the recipient is an AI, not a person',
    client: 'Clerky',
    outcome: 'AI-ready token and component model validated at pilot scale',
    type: 'Legal tech',
    year: 2026,
    summary:
      "An engineering team moving to AI coding agents can't rely on a human catching what the agent misreads.",
    capabilities: ['Design system architecture', 'AI-ready documentation', 'Figma to code handoff'],
  },
  {
    id: 'qbench-design-system',
    title: 'No one owned the design system, so nothing in the product agreed with itself',
    client: 'QBench',
    type: 'LIMS software',
    year: 2025,
    summary:
      "A B2B SaaS product built for years without a single designer in the room. Every screen was a developer's best guess.",
    capabilities: ['Design system architecture', 'Figma to code workflow', 'Token systems'],
  },
  {
    id: 'qbench-status-workflows',
    title: 'A status change could skip the compliance step it legally needed',
    client: 'QBench',
    type: 'LIMS software',
    year: 2026,
    summary: "A test's status could change from eight different places in QBench, and none of them agreed.",
    capabilities: ['Workflow and compliance UX', '0 to 1 feature design', 'Cross-surface systems design'],
  },
  {
    id: 'flyr-hospitality',
    title: 'Hotels could not tell if a group booking made money',
    client: 'FLYR Hospitality',
    outcome: 'Group Quotation MVP shipped, with collaboration rolled out across modules',
    type: 'Hospitality',
    year: 2024,
    summary:
      'A hotel quoting a 200 room group had no way to see whether that group actually made money.',
    capabilities: ['Product design', 'Complex workflows', 'Research'],
  },
  {
    id: 'omnisafe',
    title: 'Staff who had used terminals for years needed new software',
    client: 'Omnisafe',
    outcome: 'The full system was tested with real employees before engineering started',
    type: 'Insurance',
    year: 2023,
    summary:
      'Policies, claims, appointments and client records lived in separate terminal systems people had used for years.',
    capabilities: ['0 to 1 product design', 'Design system', 'Enterprise UX'],
  },
  {
    id: 'fintelli',
    title: 'People lose track of where their money actually goes',
    client: 'Fintelli',
    outcome: '60% user retention (self-reported)',
    type: 'Fintech',
    year: 2021,
    summary:
      'Money apps are built for people who already understand money. Everyone else opens one, sees a wall of transactions, and closes it.',
    capabilities: ['0 to 1 product design', 'Mobile', 'Research'],
  },
];

export function workTeaserProject(
  {
    scenario = 'client-cases',
  }: {
    /**
     * client-cases: the real case studies in homepage order, client-backed.
     * self-directed: the same work without a client, which leads with the
     * outcome and trails the project name.
     */
    scenario?: 'client-cases' | 'self-directed';
  } = {},
  index = 0,
): WorkTeaserProject {
  const c = CASES[index % CASES.length];
  if (scenario === 'self-directed') {
    return {
      id: c.id,
      title: `${c.client} — ${c.capabilities[0]}`,
      type: c.type,
      year: c.year,
      summary: c.summary,
      capabilities: c.capabilities,
      outcome: c.outcome,
    };
  }
  return { ...c, capabilities: [...c.capabilities] };
}
