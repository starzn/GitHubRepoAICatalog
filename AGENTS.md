# Repository Guidelines

## Project Structure & Module Organization

This is a Next.js 16 App Router application written in TypeScript. Pages and route handlers live in `app/`; API endpoints are under `app/api/repos/`. Reusable UI belongs in `components/`, while GitHub access, AI analysis, validation, and Prisma orchestration live in `src/lib/`. Shared types are in `types/`. Database definitions are split between `prisma/schema.prisma` and `supabase/migrations/`. Consult `docs/references/` before changing architecture, APIs, deployment, or persistence behavior. Static files belong in `public/`, and one-off maintenance scripts belong in `scripts/`.

## Build, Test, and Development Commands

Use pnpm and Node.js 20 or newer.

- `pnpm install` installs locked dependencies.
- `pnpm dev` starts the local app at `http://localhost:3000`.
- `pnpm lint` runs the Next.js ESLint configuration.
- `pnpm build` performs the production build and catches type/build errors.
- `pnpm start` serves a completed production build.
- `pnpm prisma:generate` regenerates Prisma Client after schema changes.
- `pnpm prisma:migrate` creates and applies a development migration.
- `pnpm prisma:studio` opens the database browser.

Copy `.env.example` to `.env` before running workflows that use GitHub, AI, or the database. Never commit credentials.

## Coding Style & Naming Conventions

Follow the existing ESLint rules and TypeScript strict mode. Use two-space indentation, semicolons, double quotes, and trailing commas in multiline constructs. Name React components and their files in PascalCase (`RepoCard.tsx`); use camelCase for functions and variables; use kebab-case for utility module filenames (`repo-analyzer.ts`). Prefer the `@/` alias for root-relative imports. Add `"use client"` only to components that require browser APIs, state, or event handlers.

## Testing Guidelines

No automated test framework is currently configured. For every change, run `pnpm lint` and `pnpm build`, then manually exercise affected pages and API routes. If adding tests, colocate focused `*.test.ts` or `*.test.tsx` files with the module and add the runner command to `package.json` and this guide.

## Commit & Pull Request Guidelines

Commits follow Conventional Commits with a Chinese summary, enforced by `.githooks/commit-msg`, for example `fix: 修复仓库筛选状态`. Allowed types include `feat`, `fix`, `refactor`, `docs`, `chore`, `test`, `build`, `ci`, `perf`, and `revert`. Keep commits scoped. Pull requests should explain the motivation and behavior change, link related issues, list validation performed, note schema or environment changes, and include screenshots for UI work. Update relevant files under `docs/` when behavior or architecture changes.
