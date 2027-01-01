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

Astro builds everything to plain HTML at build time. The deployed site is a folder of static files, plus **one small server function**, `api/inquiry.ts`, that emails the intake form. React is used for exactly one thing (the intake modal); everything else is Astro components and vanilla JS.

```
src/
  pages/          every URL on the site
  components/     the building blocks
  content/        your case studies + services, as .mdx files
  layouts/        the shared page shell (<head>, header, footer)
  styles/         global.css — all design tokens live here
  lib/            shared helpers
  deck/           the private presentation deck's content
api/              inquiry.ts, which emails the intake form (Vercel Function)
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
- `outcome` — the short, result-first hook line on the homepage.
- `seoTitle`, `seoDescription`: what Google shows for the page. Name the client and the kind of work. The build fails above 60 and 155 characters. The page headline stays `title`.
- `evidence` — a real quote or a real metric. Never both, never invented; leave it out until you have one.
- `proof` — image + caption blocks, shown as a draggable horizontal rail. Keep it to 4; that's a house rule, not something the schema enforces. A block can have a caption before its image exists and renders as a labelled placeholder — but **never ship a caption without its image** behind it.

### Editing services

Same idea, in `src/content/services/`. These feed both the Capabilities list and the four floating tags in the hero.

### Changing links and identity

`src/consts.ts` is the single source of truth for your Cal.com link, email, and GitHub username. Change them once there.

### Colours, spacing, type

Everything lives at the top of `src/styles/global.css` as CSS variables. Change a value there and it updates site-wide. Light values sit in `@theme` / `:root`. The site is light only.

Two conventions worth knowing before you touch them:

- **`.mono` vs `.meta`** — `.mono` is 11px uppercase, for labels only (section indexes, column headings, field labels). `.meta` is 13px sentence case, for content people actually read (client names, employers, tools, the clock). Uppercase destroys word shapes, so don't use `.mono` for proper nouns.
- **`--color-muted` and `--color-danger` are contrast-tuned.** Muted is 4.61:1 on the page — the legal minimum for body text is 4.5:1, so lightening it breaks accessibility.

---

## Features that aren't obvious

**The GitHub graph is real.** The Activity section pulls live contributions for the `GITHUB_USER` in `consts.ts` — fetched at build time so it renders with zero JS, then refreshed in the browser so it stays current between deploys. If the API is unreachable at build time it renders an empty grid and fills in client-side.

**The animated backgrounds are canvas**, not video or GIF — `PixelField` in the hero, `PixelSphere` in the footer. Click either to send a ripple.

**All motion respects `prefers-reduced-motion`**, including the smooth scrolling. If you add an animation, guard it the same way.

**`/present` is private** — `noindex, nofollow` and excluded from the sitemap. Edit `src/deck/interview.ts` before a call to set the client, pick which projects to walk through, and add per-project talking points. Drive it full-screen with `→` / `←` / `Space`, `F` for fullscreen.

---

## Before launch

These are known and still open:

- [ ] **The intake form needs two settings in Vercel** before it can send (Settings, Environment Variables, for Production and Preview):
  - `SMTP_USER`: the Gmail address that sends the email. It also gets a copy.
  - `SMTP_PASS`: a [Google app password](https://myaccount.google.com/apppasswords) for that Gmail, not the normal password. Google cancels it when you change your Google password, so make a new one then.

  Redeploy after changing them. Inquiries go to `EMAIL` in `src/consts.ts`. If a send fails, the visitor sees "This didn't send" and can open their answers as an email. `npm run dev` doesn't run the function; test on a Vercel preview.
- [ ] **Two placeholder employers** — `[Company]` and `[Agency]` in the `experience` array in `src/pages/index.astro`.
- [ ] **Two placeholder social links** — "X" and "Contra" in `src/components/Footer.astro` point at bare homepages.
- [ ] **No case study has a cover image yet.** Add `cover:` to the frontmatter; until then the cards show a gradient placeholder.
- [x] **Social previews** are in `public/og/`: `home.png` (the default), `work.png`, and one per case study in `work/`, named after its `.mdx` file. A new case study uses `home.png` until it has its own.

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
