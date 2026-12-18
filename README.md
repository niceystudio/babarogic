# babarogic

Personal portfolio for **Goran Babarogić** — product designer (0→1 & design systems).
Live at [babarogic.com](https://babarogic.com).

---

## Quick start

You need **Node 22** (see `.nvmrc`).

```bash
npm install
```

```bash
npm run dev
```

That's it — the site is at `http://localhost:4321`. Edit any file and the page reloads itself.

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (once) |
| `npm run dev` | Dev server with live reload |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve `dist/` locally, exactly as it'll deploy |

Run `npm run build` before pushing anything big — it catches broken content and bad image paths that the dev server lets slide.

---

## How the project is put together

Astro builds everything to plain HTML at build time. There's **no server** — the deployed site is a folder of static files. React is used for exactly one thing (the intake modal); everything else is Astro components and vanilla JS.

```
src/
  pages/          every URL on the site
  components/     the building blocks
  content/        your case studies + services, as .mdx files
  layouts/        the shared page shell (<head>, header, footer)
  styles/         global.css — all design tokens live here
  lib/            theme boot script, timezone table
  deck/           the private presentation deck's content
public/           favicon, robots.txt, OG image — copied as-is
```

**The four URLs:**

| URL | File | What it is |
|---|---|---|
| `/` | `pages/index.astro` | Homepage — hero, work, capabilities, experience, activity |
| `/work` | `pages/work/index.astro` | Full project index |
| `/work/<name>` | `pages/work/[...slug].astro` | One case study, generated per `.mdx` file |
| `/present` | `pages/present/index.astro` | Private deck for live calls (see below) |

---

## The things you'll actually edit

### Adding or editing a case study

Each case study is one file in `src/content/projects/`. The filename becomes the URL — `finiti-legal.mdx` → `/work/finiti-legal`.

The top of the file (between the `---` lines) is the data; below it is the write-up. The fields are defined and validated in `src/content.config.ts` — **if you get a field name wrong, the build fails and tells you exactly which file and field**, which is the intended safety net.

Useful ones:

- `order` — controls sort position. The homepage shows the **first 4**.
- `draft: true` — hides it everywhere without deleting it.

The current public selection is QBench status workflows, QBench design system,
Everbreed, and FLYR Hospitality, in that order. Everbreed is a starter page awaiting
the full case study. Clerky, Finiti Legal, Fintelli, and Omnisafe are archived with
`draft: true`; their source content stays available for future use.
- `outcome` — the short, result-first hook line on the homepage.
- `evidence` — a real quote or a real metric. Never both, never invented; leave it out until you have one.
- `proof` — image + caption blocks, shown as a draggable horizontal rail. Keep it to 4; that's a house rule, not something the schema enforces. A block can have a caption before its image exists and renders as a labelled placeholder — but **never ship a caption without its image** behind it.

### Editing services

Same idea, in `src/content/services/`. These feed both the Capabilities list and the four floating tags in the hero.

### Changing links and identity

`src/consts.ts` is the single source of truth for your Cal.com link, email, and GitHub username. Change them once there.

### Colours, spacing, type

Everything lives at the top of `src/styles/global.css` as CSS variables. Change a value there and it updates site-wide. Light values sit in `@theme` / `:root`; the night palette overrides them under `html[data-theme='dark']`.

Two conventions worth knowing before you touch them:

- **`.mono` vs `.meta`** — `.mono` is 11px uppercase, for labels only (section indexes, column headings, field labels). `.meta` is 13px sentence case, for content people actually read (client names, employers, tools, the clock). Uppercase destroys word shapes, so don't use `.mono` for proper nouns.
- **`--color-muted` and `--color-danger` are contrast-tuned.** Muted is 4.61:1 on the page in light and 5.48:1 in dark — the legal minimum for body text is 4.5:1, so lightening it breaks accessibility. Danger has separate light/dark values for the same reason.

---

## Features that aren't obvious

**The theme follows the sun.** Not a system-preference toggle — the site is light while the sun is up *where the visitor is* and dark from 30 min before their sunset. It runs as a blocking inline script (`src/lib/theme-boot.ts`) so the page never flashes light at night. The toggle cycles auto → light → dark; a manual choice is remembered in `localStorage`.

**The GitHub graph is real.** The Activity section pulls live contributions for the `GITHUB_USER` in `consts.ts` — fetched at build time so it renders with zero JS, then refreshed in the browser so it stays current between deploys. If the API is unreachable at build time it renders an empty grid and fills in client-side.

**The animated backgrounds are canvas**, not video or GIF — `PixelField` in the hero, `PixelSphere` in the footer. Click either to send a ripple.

**All motion respects `prefers-reduced-motion`**, including the smooth scrolling. If you add an animation, guard it the same way.

**`/present` is private** — `noindex, nofollow` and excluded from the sitemap. Edit `src/deck/interview.ts` before a call to set the client, pick which projects to walk through, and add per-project talking points. Drive it full-screen with `→` / `←` / `Space`, `F` for fullscreen.

---

## Before launch

These are known and still open:

- [ ] **The intake form isn't connected.** `FORM_ENDPOINT` in `src/components/IntakeModal.tsx` is still `REPLACE_ME`. Until you set a Formspree/Web3Forms endpoint, submitting **honestly reports that it didn't send** and offers the visitor a prefilled email instead — it does not fake success. Set the endpoint and that fallback becomes a real network-error handler.
- [ ] **Two placeholder employers** — `[Company]` and `[Agency]` in the `experience` array in `src/pages/index.astro`.
- [ ] **Two placeholder social links** — "X" and "Contra" in `src/components/Footer.astro` point at bare homepages.
- [ ] **No case study has a cover image yet.** Add `cover:` to the frontmatter; until then the cards show a gradient placeholder.
- [ ] **OG image** is a generic `public/og/default.svg`.

---

## Deploying

Cloudflare Pages, from the `main` branch:

- **Build command:** `npm run build`
- **Output directory:** `dist/`
- **Node version:** 22

`astro.config.mjs` sets `site: 'https://babarogic.com'`, which is what canonical URLs, OG tags, and the sitemap are built from. Change it there if the domain changes.

---

## Troubleshooting

**Dev server won't start / port already in use.** Astro picks the next free port and prints the real one — read the terminal rather than assuming 4321.

**`ENOENT ... design-system/...` and every page 500s.** `design-system/` is a separate Storybook package sitting alongside the site. Tailwind scans the whole repo root, so one missing asset referenced by a story breaks `global.css` compilation and takes every page down with it. Restore the missing file, or exclude the folder from Tailwind's scan. Production builds are unaffected — `npm run build` still passes.

**Content change not showing.** Restart the dev server — the content collection cache is generated at startup.
