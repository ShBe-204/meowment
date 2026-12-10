# Independent deployment

## Architecture and prerequisites

Meowment now builds as a static React/Vite SPA connected directly to your Supabase project. Existing pages and UI remain; TanStack Router replaces the TanStack Start server runtime. No Pages Functions, Worker, SSR server, service-role credential or Lovable runtime is needed. Static route metadata is client-rendered; social crawlers that do not run JavaScript see the base `index.html` metadata.

Requirements: Node 22.12+ (use Node 22 LTS), npm, a Supabase project, and a Cloudflare Pages project. This implementation does not deploy or modify your hosted database.

## Environment

| Variable | Required | Location |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Local `.env.local` / Pages build environment; own Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Public `sb_publishable_...` key; legacy anon JWT also accepted |
| `VITE_AUTH_GOOGLE_ENABLED` | No, defaults off | `true` only after Google provider is configured |
| `DATABASE_URL` | No | Only an optional operator-side Drizzle connection; never a Vite or Pages variable |

No runtime server secrets are required. Never use `sb_secret_...`, service-role JWTs, SMTP credentials, database passwords or external AI keys in `VITE_*`. Client validation rejects privileged key types, but anything in frontend build variables can enter a bundle: check before building. The app does not use `SUPABASE_*` server variables, Supabase project ID variables, `LOVABLE_*`, `VITE_LOVABLE_*` or `LOVABLE_DB_MIGRATION_URL`.

`.env` was tracked before this migration. Its inspected current contents were a public Supabase URL and publishable key, not a secret. It has been removed from the index while retained locally. `.env`, `.env.*` (except `.env.example`), and `.dev.vars` are ignored. Git history is not rewritten. If a historical/private credential is discovered, rotate it in its provider dashboard; removing a file does not revoke a leaked key.

Copy `.env.example` to `.env.local` and set public values. Vite loads these at build time; changing them requires rebuilding. Configure production and preview environments separately, preferably using a test Supabase project for previews.

## Supabase dashboard actions

1. In Project Settings / API, copy the project URL and public publishable key into local/build configuration. Do not share secret keys.
2. Enable the Email provider and password sign-up. Enable email confirmation. Configure a minimum password length of at least 8 (the registration/update UI also requires 8). Leave anonymous sign-ins disabled.
3. Authentication / URL Configuration: set Site URL to the final HTTPS app origin. Add redirect patterns scoped to the sign-in route: `https://YOUR_DOMAIN/signin**`, `https://YOUR_PROJECT.pages.dev/signin**`, `http://localhost:8080/signin**`, and, if previewing locally, `http://localhost:4173/signin**`. These allow the app's `mode` and invitation `next` query parameters. Add only trusted preview origins; do not allow all `pages.dev` sites.
4. Keep confirmation and recovery email templates using Supabase's `{{ .ConfirmationURL }}` so the requested redirect and verification token are preserved. Recovery must return to `/signin?mode=reset&next=...`, not directly to `/app`. Confirmation returns to `/signin?mode=login&next=...`. The browser SDK consumes callback tokens and restores the session; tokens are never passed to application RPC arguments.
5. Configure custom SMTP for delivery to real users, sender verification and appropriate rate limits. Supabase's default email service has restrictions and is suitable only for limited testing. Test delivery, expired links, confirmation resend and password recovery before release.
6. Optional Google: create a Google OAuth Web client; set its authorized redirect URI to `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`. Store its client ID/secret in Supabase's Google provider settings, enable the provider, and build with `VITE_AUTH_GOOGLE_ENABLED=true`. Credentials never belong in the frontend.

See [Supabase redirect configuration](https://supabase.com/docs/guides/auth/redirect-urls) and [password authentication](https://supabase.com/docs/guides/auth/passwords).

## Database requirements and findings

Already applied by the owner, in this order:

1. `drizzle/migrations/0000_meowment_schema.sql`: six tables, validation helpers, RLS, RPCs and execute grants.
2. `drizzle/migrations/0001_meowment_tighten_grants.sql`: revokes default table privileges and restores read-only/column-specific access.

**No additional migration is required by this code change. Do not rerun the initial CREATE TABLE scripts on your existing database.** For a genuinely empty test project only, manually run these two SQL files in order in the SQL editor. Do not run `drizzle-kit push` or generate replacement schema from `schema.ts`: it does not encode the complete policies/functions. Any later change must use a reviewed additive versioned migration. No SQL was executed against the live project during implementation.

Source review confirms that the client RPC names and parameters match these migrations. `meow_uid()` derives the caller from `auth.uid()`; `meow_member()` checks membership/ownership inside SECURITY DEFINER functions with fixed search paths. Direct SELECT policies restrict spaces, members, activities and links to memberships; user settings to self; invitations to owners. Invitation token hashes are not granted to clients. No client table writes are granted. Activity updates enforce author/owner permissions, limit other members to planning fields, and check versions. Membership helper functions prevent recursive RLS checks. User IDs are plain UUIDs, so Supabase Auth works without an `auth.users` foreign key.

These findings concern checked-in SQL, not verified live policies. Manually confirm RLS and grants in the destination project. Keep the public schema non-writable by untrusted roles. New users cannot inherit old Lovable UUIDs; any historical records require a separately reviewed identity/data migration. Account deletion in Supabase dashboard should be preceded by application data cleanup to avoid orphaned UUID records.

No buckets, file uploads, edge functions, webhooks or scheduled jobs exist in the MVP. Do not create a public bucket for future private albums; implement member-scoped Storage policies when uploads are introduced.

## Cloudflare Pages

1. Locally run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
2. When ready to publish, create a Pages project connected to GitHub. Select the intended branch explicitly (`setup/independent-deployment` for this work); connecting/enabling builds can publish, so this is a manual release step.
3. Build root: repository root. Build command: `npm run build`. Output directory: `dist`. Set `NODE_VERSION=22` and the public build variables above. Use the npm lockfile for reproducible installation.
4. Deploy through the dashboard only after reviewing the changes and completing Supabase setup. Add your custom domain, then update Supabase Site URL and redirect allowlist.
5. Verify direct navigation and refresh at `/app`, `/signin`, `/join?invite=...` and `/demo`.

`public/_redirects` supplies the SPA fallback (`/* /index.html 200`); `_headers` supplies no-referrer, MIME-sniffing and frame protections. Vite copies both into `dist/`. Artwork is local (`public/meadow-wide.png`, `public/meadow-tall.png`); there are no Lovable asset URLs. Do not add a top-level `404.html` that changes Pages SPA behavior. See [Pages SPA serving behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/). Cloudflare currently promotes Workers for new projects, but Pages can serve this static output without a Worker.

## Local and release verification

Local commands: `npm run dev` (8080), `npm run preview` (4173, after build). Windows PowerShell with script restrictions can use `npm.cmd`.

Automated tests use mocked sessions and local business rules, not production credentials. TypeScript and build verification do not establish that hosted Auth, SMTP or RLS are configured correctly. Before public release, manually verify with two test accounts and separate browser profiles:

- Register, confirm email, log in/out, refresh `/app`, and confirm a signed-out `/app` returns to sign-in.
- Resend confirmation; request password reset; follow valid and expired links. Ensure recovery shows the new-password form even though a session is established. Verify old password rejection after update.
- Follow an invitation while signed out, register/confirm and return to that same invitation. Create/join spaces and choose cat profiles.
- Create/edit/delete activities, plan as a non-author, use the calendar and edit profiles. Verify optimistic version conflicts remain friendly.
- Confirm an unrelated account cannot read or mutate another space by calling RPCs directly, cannot SELECT its rows, cannot write tables directly, and cannot list invitation hashes. Verify owner-only actions, expired/revoked invitations, removal and leaving.
- Sign out or switch accounts in another tab; ensure previous private data disappears and guards rerun. Refresh all routes on Pages.
- Verify the demo makes no application data requests and resets on reload; compare meadow/landing artwork with the MVP.

Retained `.lovable/project.json` and `.lovable/migrate-external-project/ledger.json` are historical metadata only. No runtime/build tooling reads them. Do not treat their old verification statuses as results for this migration.

## Local verification record

- TypeScript and the static production build passed during implementation.
- 23 Vitest tests passed, including the existing rules, session restoration/logout, private route guards, recovery routing, invitation return URLs, public-key validation and auth forms. Auth services are mocked in these tests.
- ESLint passed with 0 errors and 10 existing Fast Refresh export warnings. Formatting is a separate Prettier command to avoid reformatting the established UI; new implementation files were formatted.
- Local production-preview HTTP smoke checks returned 200 for `/`, `/app`, `/signin?mode=reset`, `/join?...`, `/demo`, and both meadow PNGs. This is route/asset serving verification, not a full browser visual comparison or a Pages deployment.
- No Lovable or TanStack Start references remain in runtime source, package manifests/lockfile or build configuration. Historical documentation/metadata is retained.
- Five historical `.env` versions were classified without displaying values: public URLs, identifiers and publishable keys only. This is not a guarantee about secrets outside those inspected files/history.
- npm reported four moderate advisories in the retained development-only Drizzle tooling chain (`drizzle-kit` -> `@esbuild-kit/esm-loader` -> `@esbuild-kit/core-utils` -> old `esbuild`). They concern the old esbuild development server, not the static deployed bundle. Avoid exposing Drizzle tooling servers; review the tooling upgrade separately. No forced dependency upgrade was applied.
- npm 10 crashed on the inherited optional peer graph. `.npmrc` selects its legacy peer resolver; the required Testing Library DOM peer is explicitly installed. `package-lock.json` replaces the stale Bun lock/config so Pages uses npm reproducibly.
- Live Supabase Auth, SMTP, data operations and RLS were not tested; no SQL, deployment, push or credential rotation was performed. Complete the dashboard and two-account release checks above before publishing.

## File inventory for this implementation

Created:

```text
.env.example
.npmrc
index.html
package-lock.json
public/_headers
public/_redirects
src/integrations/auth/session.ts
src/main.tsx
src/test/auth-form.test.tsx
src/test/auth.test.ts
src/vite-env.d.ts
```

Modified:

```text
.gitignore
AGENTS.md
DEPLOYMENT.md
README.md
drizzle.config.ts
eslint.config.js
package.json
src/components/meowment/auth-controls.tsx
src/components/meowment/panels.tsx
src/integrations/supabase/client.ts
src/routeTree.gen.ts
src/router.tsx
src/routes/README.md
src/routes/__root.tsx
src/routes/index.tsx
src/routes/join.tsx
src/routes/signin.tsx
src/test/app-routing.test.tsx
supabase/config.toml
vite.config.ts
```

Removed:

```text
.env
bun.lock
bunfig.toml
src/integrations/auth/auth-client.ts
src/integrations/auth/auth.server.ts
src/integrations/auth/setup.ts
src/integrations/lovable-client.ts
src/integrations/lovable.server.ts
src/integrations/supabase/auth-attacher.ts
src/integrations/supabase/auth-factory.server.ts
src/integrations/supabase/auth-factory.ts
src/integrations/supabase/auth-middleware.ts
src/integrations/supabase/client.server.ts
src/integrations/supabase/cloud-audience.ts
src/integrations/supabase/cron-auth.ts
src/integrations/supabase/previewAuthStorage.ts
src/integrations/supabase/realtime-auth.ts
src/lib/error-capture.ts
src/lib/error-page.ts
src/lib/lovable-error-reporting.ts
src/routes/api/auth.$.ts
src/server.ts
src/start.ts
```

The `.env` removal is from Git only; the local ignored file remains. `.lovable/`, existing SQL migrations, database types, artwork and cat sprites are retained. `src/routeTree.gen.ts` was regenerated by the router plugin.
