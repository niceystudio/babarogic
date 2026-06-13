# babarogic

Personal portfolio for **Goran Babarogić** — product designer (0→1 & design systems).

## Stack

- **Astro 5** (static, zero-JS base) + **React islands** (intake modal)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Content Collections** (Markdown/MDX) for case studies & services
- **Geist Sans / Geist Mono** (`@fontsource-variable`)
- Hosting: **Cloudflare Pages** (static `dist/`)

## Commands

| Command | Action |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server at `localhost:4321` |
| `npm run build` | Build static site to `dist/` |
| `npm run preview` | Preview the production build |

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `dist/`

## Structure

```
src/
  components/   Header, Footer, Section, ProjectCard, IntakeModal.tsx
  content/      projects/*.mdx, services/*.mdx  (+ content.config.ts)
  layouts/      BaseLayout.astro
  pages/        index.astro, work/[...slug].astro
  styles/       global.css  (design tokens)
resources/      brand references (colors, etc.) — not shipped
```

## Notes

Content is currently **placeholder/dummy** (marked in the plan). Replace before launch:
hero copy, 5 case studies, services, about/experience, LinkedIn URL, intake budget tiers +
receiving email, socials, logo, OG images. The intake form posts to a 3rd-party form
service (Formspree/Web3Forms) — set the endpoint in `IntakeModal`.
