import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      // Short, outcome-first hook line used on the homepage teaser (the "trailer").
      // Lead with the result, not the title. e.g. "0→1 fintech MVP shipped in 14 weeks".
      outcome: z.string().optional(),
      role: z.string(),
      year: z.number(),
      team: z.string().optional(),
      platform: z.string().optional(),
      type: z.string(),
      tools: z.array(z.string()).default([]),
      cover: image().optional(),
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
