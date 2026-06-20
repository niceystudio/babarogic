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
    // Keep the private presenter deck out of the public sitemap.
    sitemap({ filter: (page) => !page.includes('/present') }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
