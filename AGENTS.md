# AGENTS.md

Single Next.js app (App Router) — not a monorepo. `README.md` says "Next.js 14"; `package.json` is the truth (next 16.1.7, React 19, Tailwind 4, Mongoose, Zustand). Path alias `@/*` → repo root, so imports look like `@/app/...`.

## Commands & verification

- `npm run dev` → localhost:3000. `npm run build` → production build.
- `npm run lint` = `eslint` over the whole repo (flat config, `eslint.config.mjs`).
- **Lint baseline is dirty: ~291 problems / 258 errors, mostly `@typescript-eslint/no-explicit-any`.** It exits 1 today. Do not try to fix the backlog; lint only your changed files (`npx eslint path/to/file`) and keep them clean.
- There is **no test suite and no `typecheck` script**. Use `npx tsc --noEmit` as the gate — it passes clean today, as does `npm run build`. Order: `npx tsc --noEmit` → `npx eslint <changed files>` → `npm run build`.

## Auth (most common mistake)

- The request gate is root **`proxy.ts`** — Next 16's rename of `middleware.ts`. Do not create `middleware.ts`.
- Its matcher **excludes `/api`**, so API routes get no protection from it. Every route handler must call `await getSession()` from `@/app/lib/auth` itself (pattern: `app/api/jobs/route.ts`). Some existing handlers skip this (e.g. `/api/resume*`, `/api/jobs/linkedin-webhook`) — don't copy the unprotected ones.
- Cookie `resume_auth_token`, HS256, 7-day expiry, secret from `JWT_SECRET` (both `app/lib/auth.ts` and `proxy.ts` silently fall back to a hardcoded default).

## Environment

- Config lives in `.env.local` (gitignored, already present locally); key list in `.env.example`. Code also reads `CRON_SECRET`, `NEXT_PUBLIC_BASE_URL`, `OUTLOOK_TENANT_ID`, `MY_EMAIL`/`YOUR_EMAIL_ADDRESS`, which are missing from `.env.example` — the README's env list is incomplete too. New env hook → add the dummy key to `.env.example` (CONTRIBUTING rule).
- `app/utils/mongodb.ts` throws at import time if `MONGODB_URI` is unset, breaking build/dev for anything importing it.
- `package-lock.json` is gitignored on purpose — don't commit it.
- OAuth callbacks (Google/Outlook) and email links require `NEXT_PUBLIC_BASE_URL` to match the origin you're browsing.

## Structure

- `app/api/**` — route handlers: JSON APIs plus PDF generation. `app/api/resume/route.tsx` and `app/api/resume/preview/route.tsx` are `.tsx` and return `@react-pdf/renderer` streams.
- `app/(pages)/**` — pages. `/` renders `(pages)/(public)/LandingPage` via `app/page.tsx`; auth pages under `auth/`; dashboard shell under `(authenticated)/dashboard/` with subroutes `job-apply`, `resume-design`, `profile-data`, `analytics`, `targets`, `settings`.
- `app/components/**` — unrouted UI, shared by pages *and* by the react-pdf routes: keep these isomorphic (no browser-only APIs at module top level).
- `app/models/**` Mongoose schemas; `app/utils/mongodb.ts` `dbConnect()` (cached connection) before any query; `app/store/useJobBoardStore.ts` Zustand.
- `app/utils/emailSending/` — decorator-pattern email: Resend by default, Gmail/Outlook OAuth per user.
- New routes must stay inside the `app/(pages)/...` / `app/api/...` structure (CONTRIBUTING).

## Non-obvious flows

- **CV snapshot handoff**: resume-design page calls `useJobBoardStore.getState().setPendingResumeConfig(payload)` then `router.push("/dashboard/job-apply?newApplication=true")`; `AddJobModal` consumes it and clears it (500ms timer + on submit). The store is sessionStorage-backed (`job-board-storage`) and wiped on `beforeunload` — it's a cross-page handoff, not durable state.
- `/api/cron/process-emails?secret=...` validates `CRON_SECRET` only when `NODE_ENV=production`; dev accepts anything.
- New accounts get default exec-summary/cover-letter templates seeded via `app/utils/seedUserDefaults.ts` (dynamic import in the register route).
- `app/utils/defaultData.ts` holds the seed/fallback template content; `app/utils/consts.ts` is just the author's social/repo links.

## Repo facts

- No CI (`.github` absent), no pre-commit hooks. The only gates are lint (dirty baseline), `tsc`, `build`.
- Current branch `02-09-2026__new_features`; CONTRIBUTING says branch from `main`. PR titles follow `feat(PDF): ...`.
- `TODO.md` lists known open bugs (e.g. job-apply can send a CV with a template before details are filled) — check it before "fixing" that behavior.
