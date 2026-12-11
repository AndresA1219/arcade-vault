# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: an online platform to play games and compete for the highest score. The project is at an early stage (still the Create Next App scaffold: `app/page.tsx`, default metadata). The README (in Spanish) states it follows Spec Driven Design, using the `/spec` and `/spec-impl` workflow from the `Klerith/fernando-skills` skills (`npx skills@latest add Klerith/fernando-skills`).

## Commands

- `npm run dev` — dev server (http://localhost:3000)
- `npm run build` / `npm run start` — production build / serve
- `npm run lint` — ESLint (flat config in `eslint.config.mjs`, uses `eslint-config-next`)
- No test runner is configured.

## Stack and gotchas

- **Next.js 16.5 / React 19.3 with the App Router** (`app/` only). `AGENTS.md` warns this Next.js has breaking changes versus common knowledge: read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code.
- `next.config.ts` enables `cacheComponents` and `partialPrefetching` (plus `experimental.agentFeedback`), so caching and prerendering follow the Cache Components model. Check the bundled docs before using data fetching, `"use cache"` or dynamic APIs.
- Layouts use the globally generated `LayoutProps<"/">` type (see `app/layout.tsx`) instead of hand-written props; route types are generated into `.next/types`.
- Tailwind CSS v4 is wired through Turbopack rules in `next.config.ts` (`@tailwindcss/turbopack` loader on `*.css`). There is no `postcss.config`, and styling is set up in `app/globals.css` via `@import "tailwindcss"` and `@theme inline`. Don't add a PostCSS-based setup.
- Path alias: `@/*` maps to the repo root.
- `AGENTS.md` is rewritten by `next dev`. Keep it committed with your changes so the tree stays clean.
