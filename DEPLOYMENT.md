# Deploying Meowment independently

This describes the app as it is today and what has to change to run it outside Lovable. Steps marked **(untested)** have not been tried from this project.

## 1. Technology stack

- **Framework:** TanStack Start 1.x (React 19, TypeScript, server-side rendering, file-based routes) built with Vite 8.
- **Styling:** Tailwind CSS v4 (`src/styles.css`), shadcn/ui primitives, lucide icons.
- **Data fetching:** TanStack Query + `@supabase/supabase-js` calling PostgreSQL functions (RPC).
- **Database:** PostgreSQL with row-level security (Supabase-compatible).
- **Sign-in:** Lovable Auth (`@lovable.dev/lovable-auth-js`), a hosted identity provider.
- **Server build target:** Cloudflare Workers (via Nitro, configured inside `@lovable.dev/vite-tanstack-config`).
- **Package manager / tests:** Bun, Vitest.

## 2. Directory structure

```text
drizzle/migrations/        SQL migrations (schema, RLS, functions, grants)
drizzle/schema.ts          Drizzle description of the tables
public/                    favicon.svg, auth-logo-512.png, robots.txt
src/routes/                Pages: index, signin, app, join, demo, api/auth.$
src/components/meowment/   Meadow scene, cats, workspace, panels, forms
src/components/ui/         shadcn/ui primitives
src/lib/meowment/          types, validation, formatting, rules, api.ts (database calls), demo data
src/integrations/auth/     Lovable Auth client/server setup
src/integrations/supabase/ Database client and auth glue (generated)
src/assets/                Pointers to the two meadow background images
src/test/                  Vitest tests
```

## 3. Local development and production build

```bash
bun install
bun run dev        # development server
bun run test       # rule tests
bun run build      # production build
bun run preview    # serve the production build locally
```

## 4. Environment variables

All current values are public identifiers; the app uses no secret keys.

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL`, `SUPABASE_URL` | Database API URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PUBLISHABLE_KEY` | Public (anon) API key |
| `VITE_SUPABASE_PROJECT_ID`, `SUPABASE_PROJECT_ID` | Project reference |
| `VITE_LOVABLE_AUTH_TENANT_ID`, `LOVABLE_AUTH_TENANT_ID` | Lovable Auth tenant (Lovable only) |
| `VITE_LOVABLE_AUTH_CLIENT_ID`, `LOVABLE_AUTH_CLIENT_ID` | Lovable Auth client (Lovable only) |

`VITE_*` values are compiled into the browser bundle at build time; the unprefixed ones are read by the server at runtime. The app never uses a service-role key.

## 5. Current backend

The backend is **Lovable Cloud** (a Supabase-compatible PostgreSQL instance managed by Lovable), not a Supabase project in your own account. Its database password and service-role key are not available, so an independent deployment needs a new database. There is no production data to move.

## 6. Recreating the database in your own Supabase project

Everything is in two files, to be run in order:

1. `drizzle/migrations/0000_meowment_schema.sql` — tables (`spaces`, `user_settings`, `space_members`, `invitations`, `activities`, `activity_links`), constraints, RLS policies, helper functions and every RPC (`get_session`, `get_space`, `mark_space_seen`, `create_space`, `select_space`, `update_space`, `delete_space`, `create_invitation`, `revoke_invitation`, `inspect_invitation`, `join_space`, `update_profile`, `remove_member`, `delete_my_data`, `create_activity`, `update_activity`, `delete_activity`).
2. `drizzle/migrations/0001_meowment_tighten_grants.sql` — revokes write grants; tables are `SELECT`-only for signed-in users.

There are no triggers, no edge functions, no scheduled jobs and no storage buckets.

Steps:

1. Create a Supabase project.
2. Run both files in the SQL editor, or `psql "$DATABASE_URL" -f <file>` for each.
3. Set the six `SUPABASE` variables above to the new project's URL, anon key and reference.

The functions identify the caller with `auth.uid()` and store user ids as plain uuids, so they work unchanged with Supabase Auth.

## 7. Sign-in outside Lovable

Lovable Auth is tied to this Lovable project, and it is what lets the current database accept signed-in requests. Whether it can serve an app hosted elsewhere is not confirmed, so plan to replace it with Supabase Auth **(untested, requires code changes)**:

Supabase and Google settings:

1. Google Cloud Console → OAuth client (Web). Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`. Authorized JavaScript origin: your site's URL.
2. Supabase → Authentication → Providers: enable Google with that client id and secret; enable Email (password) if wanted.
3. Supabase → Authentication → URL Configuration: Site URL `https://<your-domain>`; additional redirect URLs `https://<your-domain>/app`, `https://<your-domain>/join`, `https://<your-domain>/signin`, and `http://localhost:8080/**` for development.

Code to replace:

- `src/integrations/auth/*`, `src/integrations/lovable-client.ts`, `src/integrations/lovable.server.ts`, `src/routes/api/auth.$.ts` — remove.
- `src/integrations/supabase/*` — replace with a plain `createClient(url, anonKey)`.
- `src/routes/__root.tsx` (session loading and provider), `src/components/meowment/auth-controls.tsx`, `src/routes/signin.tsx`, the guards in `src/routes/app.tsx` and `src/routes/join.tsx`, and the account buttons in `src/components/meowment/panels.tsx` — switch to `supabase.auth` (`signInWithOAuth`, `signInWithPassword`, `signUp`, `signOut`, `onAuthStateChange`).

Supabase keeps its session in the browser, so the simplest version checks sign-in on the client for `/app` and `/join`. Data stays protected either way: the database checks every request.

## 8. Artwork and external assets

- **Meadow backgrounds:** `src/assets/meadow-wide.webp.asset.json` and `meadow-tall.webp.asset.json` point to Lovable's asset storage (`/__l5e/assets-v1/...`), which only resolves on Lovable hosting. Download both files from `<your Lovable preview URL><url field in the json>`, save them in `public/`, and change the two imports in `src/components/meowment/meadow-scene.tsx` to those paths.
- **Fonts:** Pixelify Sans, Caveat and Nunito load from Google Fonts (`src/routes/__root.tsx`).
- **Cats, hearts, favicon:** drawn in code or stored in `public/`; no external dependency.

## 9. Deploying on Cloudflare (untested)

The build already targets Cloudflare Workers. After sections 6–8:

1. `bun run build`.
2. Deploy the generated worker output with Wrangler (`npx wrangler deploy`), pointing `wrangler.toml` at the server entry and static assets folder the build prints.
3. Add the unprefixed `SUPABASE_*` variables as Worker variables; set the `VITE_*` ones in the build environment.

If the Lovable build preset is removed (section 10), configure `@tanstack/react-start`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `vite-tsconfig-paths` and Nitro with the `cloudflare-module` preset directly in `vite.config.ts`.

## 10. Remaining Lovable-specific pieces

| Piece | What to do |
| --- | --- |
| `@lovable.dev/lovable-auth-js`, `src/integrations/auth/` | Replace with Supabase Auth (section 7) |
| `src/integrations/supabase/*` (generated glue) | Replace with a plain Supabase client |
| `@lovable.dev/vite-tanstack-config` in `vite.config.ts` | Optional: replace with explicit plugins (section 9) |
| `*.asset.json` image pointers | Move images into `public/` (section 8) |
| `src/lib/lovable-error-reporting.ts`, `src/lib/error-capture.ts` | Optional: remove the reporting calls |
| `drizzle.config.ts` (`LOVABLE_DB_MIGRATION_URL`), `supabase/config.toml` | Point at your own database or delete |
| `.lovable/`, `AGENTS.md` | Editor metadata; safe to delete |

## 11. Known limitations

- Albums show completed activities; photo uploads are not built.
- Updates from friends appear on refresh or when moving between sections, not live.
- "Delete my Meowment data" removes spaces and profiles, not the sign-in account.
- Meowgic is a reserved name only; no AI features exist.
- No email notifications.
