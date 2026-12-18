# ByteSized
Offline-first cybersecurity micro-incident PWA (ISC2 CC, Security+, CySA+, PenTest+). Vite + React + TS + Tailwind, Supabase, Vercel.

## Setup
1. Create a Supabase project. In SQL editor (or `supabase db push`) run `supabase/migrations/0001_schema.sql` then `0002_seed.sql`.
2. Auth > Providers: enable GitHub (or email). Sign in once, then promote yourself:
   `update public.profiles set role='admin' where id = (select id from auth.users where email='you@example.com');`
3. `cp .env.example .env.local` and fill `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
4. `npm i && npm run dev`.
5. Push to GitHub, import the repo in Vercel, add the same two env vars (Production + Preview). `main` auto-deploys; PRs get previews.

## How to update anytime
**Add a scenario in 60 seconds:** /admin > paste JSON (clone an existing one) > *Validate and save* (saves as draft) > *Publish*. Learners get it on next open or *Sync latest pack* (a DB trigger bumps `content_meta.content_version`).
**Import a reviewed AI batch:** put scenarios in a JSON array with `status:"published"` and a `reviewed_at` timestamp (published rows without it are rejected) > paste in /admin > save. One bad item rejects the batch with its path.
**Roll back a bad scenario:** /admin > *Unpublish* (back to draft) or *Archive*. Learners drop it on next sync. Never hard-delete.
**Schema / UI changes:** add `supabase/migrations/000N_*.sql` (idempotent) and run `supabase db push`; commit UI changes to a branch, check the Vercel preview, merge to `main`. Bump `schema_version` and extend `src/lib/schema.ts` when payload shapes change.
