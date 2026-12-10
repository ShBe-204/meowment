# Meowment

**Little paws, big moments.** A cozy shared activity planner with private spaces, pixel-art cats, a meadow, Meowdo activities, and a calendar.

## Independent stack

React 19, TypeScript, Vite, TanStack Router (file-based routes), TanStack Query, and Tailwind CSS. Supabase provides PostgreSQL and Auth. Cloudflare Pages serves the static `dist/` build; no application server, Worker, Lovable account, or subscription is required.

The existing artwork, components, space/profile onboarding, invitations, activities, calendar and in-memory demo are preserved. Supabase Storage is available through the same client for future work; the MVP has no uploads or storage buckets. Google Fonts remains an optional external asset request (fallback fonts are defined).

## Development

Use Node 22.12 or newer (Node 22 LTS recommended) and npm:

```sh
npm ci
cp .env.example .env.local
# Fill in your project's public Supabase URL and publishable key.
npm run dev
```

Open http://localhost:8080. Do not overwrite an existing local environment file without checking it. `VITE_*` variables are public build-time configuration, never secrets. Real `.env` files are ignored. See [DEPLOYMENT.md](DEPLOYMENT.md) for dashboard configuration and release verification.

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

## Routes and accounts

| Route | Purpose |
| --- | --- |
| `/` | Existing landing page |
| `/signin` | Email/password login, registration, verification resend, recovery, password management; optional Google |
| `/app` | Private meadow; session restoration precedes route guards |
| `/join?invite=...` | Invitation onboarding, preserved across sign-in and email confirmation |
| `/demo` | Fictional data in component memory; no application data calls |

Supabase persists and refreshes browser sessions. Authentication changes invalidate route guards; switching accounts or signing out clears the private query cache. Password reset links use `/signin?mode=reset`; this screen stays open even when recovery creates a session. Only local `/app` and validated invitation return URLs are accepted.

## Data and authorization

The existing six tables and SQL migrations remain unchanged in `drizzle/migrations/`. They are already applied to the owner's Supabase project; do not rerun them there. `src/lib/meowment/api.ts` calls typed RPCs with the user's Supabase JWT. Caller identity comes from `auth.uid()`, never a supplied user ID. Tables are read-only to authenticated clients and protected by membership RLS; writes use checked SECURITY DEFINER functions. Invitation reads use owner-only RLS and column grants. Database `P0001` messages are shown as friendly errors; other errors use generic copy.

`src/components/meowment/` contains the preserved UI, scene and cat sprites. Date-only values remain strings formatted in UTC. `src/integrations/auth/session.ts` manages session restoration and updates; `src/integrations/supabase/client.ts` creates the independent client.

## Scope and history

`.lovable/` is retained historical project/migration metadata, assessed and unused at runtime. The historical SQL and Drizzle schema are retained. The former Lovable Auth/proxy/telemetry and TanStack Start server scaffolding have been replaced with browser Supabase Auth and a static Vite entry.

Existing Lovable identities and records are not automatically migrated by schema SQL: new Supabase users get new UUIDs. If real historical data must be retained, plan and test an explicit identity mapping/import before cutover; never assign ownership by client-provided email or ID.

Future uploads need private Storage policies tied to space membership. Future model APIs/vLLM need a trusted server or function to hold secrets and verify users. Neither feature is implemented now. ?Delete my Meowment data? deletes app profiles and owned spaces, not the Supabase Auth identity. Updates still appear through refresh/navigation, not realtime.
