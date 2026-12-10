## Independent infrastructure

- This branch uses Supabase Auth/PostgreSQL and a static Vite build for Cloudflare Pages. No Lovable runtime is required; `.lovable/` is retained historical metadata.
- Never rewrite published Git history or push/deploy without user authorization.
- Never execute SQL against the hosted project without explicit authorization. Preserve applied migrations; use additive versioned SQL for new schema/policy changes, applied manually by the owner.
- Never expose service-role/database/SMTP/AI secrets in browser code or Git. Only the public Supabase URL and publishable key belong in Vite configuration.
- Generate `src/routeTree.gen.ts` using the router plugin; do not hand-edit it. Retain the existing SQL and generated database types unless a schema change calls for regeneration.


## Meowment architecture

- All private data access goes through `SECURITY DEFINER` database functions (`src/lib/meowment/api.ts` wraps them); tables grant `SELECT` only, behind member-scoped RLS. Why: one checked place for ownership, invitation and versioning rules; add a new write as a new function, never as a table grant.
- Functions raise friendly sentences with the default `P0001` code; `api.ts` shows those and hides every other error. Why: database messages are the user-facing copy.
- Sign-in is Supabase Auth (`supabase.auth`). Restore sessions before guarded routes; clear private caches when identity changes. Database identity comes from `auth.uid()`. User ids are plain UUIDs with no foreign key to `auth.users`.
- `/demo` keeps its state in component memory and must never import `api.ts`. Why: the public demo stays isolated from real spaces.
- The meadow has three layers: `MeadowScene` (art and ambient motion, no pointer events), `MeadowCats` (one cat per real member), then navigation and panels. Keep them separate components.
- Cat sprites are character maps in `pixel-cat.tsx`; add poses or breeds there instead of adding image files.
- Date-only values stay `YYYY-MM-DD` strings end to end and are formatted in UTC (`src/lib/meowment/format.ts`). Why: avoids timezone day shifts.
- Client validation in `src/lib/meowment/validation.ts` mirrors the database rules; change both together.
- On the meadow view, summary cards stay collapsed behind round buttons (`meadow-info.tsx`) and the greeting shows once per space visit; nothing permanent may cover the artwork. Why: the owner wants the meadow visible.
