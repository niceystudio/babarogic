// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://babarogic.com',
  output: 'static',
  integrations: [
    react(),
    mdx(),
    // Keep the private presenter deck, the unlisted /field pattern tool, and the
    // Nicey site (a guest here until it moves to nicey.studio) out of the
    // public sitemap.
    sitemap({
      filter: (page) =>
        !page.includes('/present') && !page.includes('/field') && !page.includes('/nicey'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      // Pre-bundle the dev-only Agentation widget together with React in the
      // initial optimize pass. Discovering it mid-session forces a dep
      // re-optimization, and the island scripts already on the page keep the
      // old-hash React while fresh requests get the new one — two React
      // copies, "Invalid hook call" on every page.
      include: ['agentation', 'react', 'react-dom', 'react-dom/client'],
    },
    resolve: {
      // Belt and braces: never allow a second copy of React into the graph.
      dedupe: ['react', 'react-dom'],
    },
  },
});
