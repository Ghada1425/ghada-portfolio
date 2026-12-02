# Ghada Alaidi — Portfolio

Personal interactive portfolio of Ghada Alaidi — Creative Design, Computer Information Systems, AI & Digital Innovation.

**Live site:** https://ghada1425.github.io/ghada-portfolio/

A bilingual (English · العربية), scroll-driven editorial experience built with React, TypeScript and Vite,
with Three.js / React Three Fiber for the 3D atmosphere and GSAP ScrollTrigger for every reversible,
scroll-controlled animation.

## Tech stack

- React 19 + TypeScript + Vite 6
- three.js + @react-three/fiber (atmosphere, hanging lamp, the SADA phones and the GROW laptop)
- GSAP + ScrollTrigger (native scroll, no hijacking — every scene reverses cleanly)
- Canvas 2D and SVG for the hero network, chapter constellation, diagrams and award sculptures

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev       # http://localhost:5173  (append ?lang=ar or ?lang=en to force a language)
```

## Build

```bash
npm run build     # type-checks, then writes the production site to dist/
npm run preview   # serves dist/ at http://localhost:4173/ghada-portfolio/
```

## Deployment (GitHub Pages)

Every push to `main` runs `.github/workflows/deploy.yml`, which installs dependencies, builds the site
and publishes `dist/` to GitHub Pages. The workflow can also be started manually from the **Actions** tab.

The site is served from the `/ghada-portfolio/` sub-path. The base path is set in `vite.config.ts`
and can be overridden with the `BASE_PATH` environment variable — for a custom domain later, change
`BASE_PATH` in the workflow to `/` and add the domain under **Settings → Pages**.

## Project structure

```
src/
  content.ts          all copy, English and Arabic (single source of truth for text)
  sections/           the story chapters
  components/         hero network, constellation, case studies, trophies, diagrams…
  world/              the fixed WebGL scene (camera, atmosphere, lamp)
  hooks/scroll.ts     ScrollTrigger plumbing shared by every scene
  components/devices/ 3D device showcases with the real SADA and GROW screens
  mocha.css           the dark colour system (loaded last)
public/               brand assets and project imagery
```

## Language

English is the default on first visit. The header switch changes to Arabic (RTL) and the choice is
remembered on later visits.

## Accessibility

- Respects `prefers-reduced-motion` (animations settle to their final state)
- Semantic landmarks, skip link, keyboard-reachable navigation and dialogs
- Correct `lang` / `dir` for each language

---

© Ghada Alaidi. All rights reserved.
