import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      /** Browser tab and search result title. Name the client and the kind of work;
          the page headline stays `title`. Longer than 60 gets cut off in results. */
      seoTitle: z.string().max(60).optional(),
      /** Search result description. Falls back to `summary`. */
      seoDescription: z.string().max(155).optional(),
      // Short, outcome-first hook line used on the homepage teaser (the "trailer").
      // Lead with the result, not the title. e.g. "0→1 fintech MVP shipped in 14 weeks".
      outcome: z.string().optional(),
      role: z.string(),
      year: z.number(),
      team: z.string().optional(),
      platform: z.string().optional(),
      // Industry tag shown above the title on the card and the case page
      // (card slot 2 in the briefs under /resources/work). Two words max.
      type: z.string(),
      /** Makes the industry tag on the case page a link, e.g. to the client's product page. */
      typeLink: z.string().url().optional(),
      tools: z.array(z.string()).default([]),

      // ---- case-study slots (source: /resources/work/*.md) ----
      client: z.string().optional(),
      /** Human-readable engagement span, e.g. "November 2025 — now". */
      engagement: z.string().optional(),
      /** Card slot 5. What the engagement actually bought them. */
      capabilities: z.array(z.string()).default([]),
      externalLink: z.string().url().optional(),
      /** Path to this project's presentation deck, e.g. "/present/flyr". When
          set, the homepage teaser sends the row here instead of to the case
          page — the deck IS the case study for projects that have one. */
      deck: z.string().optional(),
      /** Homepage teaser: the situation before the problem, one or two sentences. */
      context: z.string().optional(),
      /** Homepage teaser impact row: big number + label. */
      metrics: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      /** Homepage teaser impact bullets. */
      results: z.array(z.string()).default([]),
      /** Card slot 6. An attributed quote or a real metric — never both, never
          invented. Omit the field entirely until a real value exists. */
      evidence: z
        .object({
          text: z.string(),
          attribution: z.string().optional(),
        })
        .optional(),
      /** Case page rail: several attributed quotes, shown as a slideshow.
          When set, it replaces `evidence` on the case page only; the
          homepage teaser keeps `evidence`. Real quotes only. */
      quotes: z
        .array(
          z.object({
            text: z.string(),
            attribution: z.string().optional(),
          }),
        )
        .default([]),

      cover: image().optional(),
      /**
       * Proof blocks — rendered as one horizontal, draggable rail (not a
       * stacked grid). One image + one caption per slide, cap 4.
       * `image` is optional so a block can be scaffolded before its screenshot
       * exists; those slides render as a labelled pending placeholder. A
       * caption must never ship live without its image behind it.
       */
      proof: z
        .array(
          z.object({
            image: image().optional(),
            caption: z.string(),
            /** Short mono label above the caption, e.g. "Provenance". */
            label: z.string().optional(),
            /** Filename still to be produced, shown on the placeholder. */
            pending: z.string().optional(),
          }),
        )
        .default([]),
      /** Legacy flat gallery — falls back into the same rail. */
      gallery: z.array(image()).default([]),
      order: z.number().default(99),
      draft: z.boolean().default(false),
    }),
});

const services = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    order: z.number().default(99),
  }),
});

export const collections = { projects, services };
