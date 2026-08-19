import tailwindcss from "@tailwindcss/vite";
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  "stories": [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"
  ],
  "addons": [
    "@chromatic-com/storybook",
    "@storybook/addon-vitest",
    "@storybook/addon-a11y",
    "@storybook/addon-docs",
    "@storybook/addon-mcp"
  ],
  "framework": "@storybook/react-vite",
  async viteFinal(viteConfig) {
    viteConfig.plugins = [...(viteConfig.plugins ?? []), tailwindcss()];
    // No vite.config in this package → react-vite injects no React
    // plugin; without the automatic JSX runtime, stories throw
    // "React is not defined" at runtime.
    viteConfig.esbuild = { ...viteConfig.esbuild, jsx: "automatic" };
    return viteConfig;
  },
};
export default config;