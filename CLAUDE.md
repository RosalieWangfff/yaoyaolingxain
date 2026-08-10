# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**窑窑领先 (Yao Yao Ling Xian)** — a 3D digital ceramic workshop demo. Frontend is vanilla TypeScript with Three.js driving the 3D scenes; backend is Express + Vite integrated into a single Node process. Project was scaffolded by the Coze coding CLI (扣子编程).

The product spec is in `assets/窑窑领先readme.txt` — it describes a much larger envisioned system (multiplayer collab, AIGC patterns, AR preview, C2M ordering). The current codebase implements only the single-user 3D core: 拉坯 (throwing) → 上釉 (glazing) → 开窑 (firing). When extending features, treat the spec as the product north star, not the current state of the code.

## Commands

Package manager is **locked to pnpm** (the `preinstall` script invokes `only-allow pnpm`). npm/yarn will hard-fail.

| Task | Command | Notes |
|---|---|---|
| Install | `pnpm install` | |
| Dev server | `pnpm dev` | Runs `scripts/dev.sh`. Kills anything on port 5000, then `tsx watch server/server.ts`. App at http://localhost:5000. |
| Build | `pnpm build` | `vite build` → `dist/`; `tsup server/server.ts --format cjs` → `dist-server/server.js`. |
| Prod start | `pnpm start` | `node dist-server/server.js`. Requires `pnpm build` first. |
| Type check | `pnpm ts-check` | `tsc -p tsconfig.json` (no emit). |
| Lint | `pnpm lint` | `eslint` with `eslint.config.mjs`. |

The `scripts/*.sh` files are bash; on Windows they need Git Bash or WSL.

`server.ts` reads `COZE_PROJECT_ENV`: anything other than `PROD` is treated as development (Vite middleware mode); `PROD` switches to static-file serving from `dist/`.

## Architecture

### Three pages, three apps, one server

This is a **multi-page Vite app**, not an SPA. Each top-level HTML file at the repo root is a Vite entry, and each loads exactly one module from `src/`:

```
index.html  → src/index.ts → src/main.ts           (PotteryApp — 拉坯/throwing)
glaze.html  → src/glaze-main.ts                    (GlazeApp   — 上釉/glazing)
kiln.html   → src/kiln-main.ts                     (KilnApp    — 开窑/firing)
```

Each `*-main.ts` is **self-contained**: it instantiates its own `THREE.Scene`, camera, renderer, `OrbitControls`, materials, and event bindings. There is no shared 3D infrastructure, no scene/state library, and no router. If you change a 3D concept (e.g. the `LatheGeometry` profile model used for the pot body), update all three files — they each build their own pot mesh from a profile array.

Navigation between pages happens via `<a class="nav-btn" data-href="...">` elements. The click handlers explicitly use `window.top.location.href` when running inside an iframe (the Coze preview embeds the app in one) and fall back to `window.location.href` otherwise. Preserve this when adding new nav links — plain `<a href>` alone won't always work in the preview.

### Cross-page state: `localStorage`

The kiln page **writes** results to `localStorage` under the key `kiln_unlocked_patterns` (array, max 50 entries), and the glaze page **reads** it to render the "窑变" pattern category. This is the only data flow between pages. If you change the schema in `KilnApp.saveKilnPattern`, update the consumer in `GlazeApp.renderKilnPatterns` to match.

### Pottery model

All three pages model the vessel as a 1D radius profile (an array of ~17 numbers) → `THREE.LatheGeometry` revolved around the Y axis. This is the core data structure:

- **`src/main.ts`** owns the *editable* profile. `shapePresets` (bottle/bowl/cup/teapot/sculpture) seed the array; `expandPottery` / `pullUpPottery` / `pressDownPottery` mutate it with `smoothProfile` low-pass filtering. The teapot adds non-revolved extras (spout via `TubeGeometry`, handle via `CubicBezierCurve3`).
- **`src/glaze-main.ts`** uses a fixed profile and segments it into 6 vertical *bands* (`rim/neck/shoulder/belly/lower/base`). Each band is an independent `LatheGeometry` slightly scaled up (1.008×) so it sits as an overlay on the body, letting patterns be applied per-band with independent materials and opacity.
- **`src/kiln-main.ts`** uses a fixed profile and applies a single material that mutates during the firing animation.

### Server

`server/server.ts` wires Express, parses JSON, registers `server/routes/index.ts`, then calls `setupVite(app)`:

- **Dev**: `createViteServer({ middlewareMode: true, appType: 'spa' })` is mounted as middleware. Vite handles all non-API requests including HMR.
- **Prod**: `express.static(dist)` + a catch-all that returns `dist/index.html` (SPA fallback).

API routes live in `server/routes/index.ts` and must be prefixed `/api/...` to avoid the SPA fallback. Add new routers by importing them in `server.ts` and calling `app.use(...)`.

`vite.config.ts` is minimal (port 5000, HMR via `/hot/vite-hmr` on port 6000, polling watch). HMR config is tuned for the Coze sandbox preview, so be cautious editing it.

### Kiln algorithm

`KilnApp.computeKilnResult` is the gameplay core:

1. Look up base glaze from `glazeMatrix[clay][atmosphere]`.
2. Perturb the color hex with `perturbColor` (noise depends on `tempCurve`).
3. Compute rarity by rolling against `rarityTable` cumulative probabilities, with additive boosts for fast firing, reduction atmosphere, feldspar clay, and "solar term" months. Final cap: `SSR` unless the unboosted roll already cleared the UR threshold.
4. Pick a culture-blurb from `cultureEggs[rarity]`.
5. SSR/UR override the glaze name with a curated list ("曜变天目", "千窑一梦·绝色", …).

The animation in `startKilnAnimation` is a single `requestAnimationFrame` loop driven by `phaseTimer` with hardcoded phase boundaries at 1.2 / 2.0 / 2.8 / 3.5 seconds. The DOM is mutated directly throughout (HUD, thermometer, smoke overlay, result panel). There's no animation library — keep this in mind before adding one.

## Conventions (from AGENTS.md)

- **TypeScript strict mode**: no implicit `any`, no `as any`. Type function params, return values, destructured items, event objects, Express `req`/`res`, and `catch` errors before using them.
- **Tailwind CSS** is set up (`tailwind.config.js`, `postcss.config.js`, `@tailwind` directives in `src/index.css`), but most actual styling lives in `<style>` blocks inside the per-page HTML files (`kiln.html`, `glaze.html`) and in `src/index.css` proper. Tailwind utility classes are used sparingly. Match the existing style of the page you're editing.
- API routes go under `/api/...`.
- Environment variables exposed to the client must start with `VITE_`.

## Asset pipeline note

The HTML/CSS in this repo references background images via absolute URLs to `code.coze.cn/api/sandbox/...` (a Coze sandbox proxy). These URLs are **environment-specific** and will not resolve outside the Coze preview. If you're testing locally and see missing backgrounds, that's why — replace with local paths under `public/` or `assets/` (note: `public/` does not currently exist; create it for static files Vite should serve at root).
