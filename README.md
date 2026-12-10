# Meowment

**Little paws, big moments.** A cozy shared activity planner: friends create private spaces, appear as pixel-art cats in a meadow, collect ideas on a shared Meowdo list, and schedule them on a calendar.

## Stack

- TanStack Start (React 19, TypeScript, file-based routes in `src/routes`), Tailwind CSS v4 (`src/styles.css`).
- PostgreSQL on Lovable Cloud with row-level security; migrations in `drizzle/migrations/`.
- Lovable Auth for accounts (Google, email + password, email code; password reset on the hosted sign-in page).

## Routes

| Path | What it is |
| --- | --- |
| `/` | Landing page |
| `/signin` | Sign in / create account, and sign-in errors |
| `/app` | The private meadow (signed-in only) |
| `/join?invite=…` | Invitation onboarding; the key survives sign-in |
| `/demo` | Fictional demo, kept in page memory, never touches the database |

## Data model

`spaces`, `space_members` (one cat profile per person per space), `invitations` (hashed keys, 7-day expiry, revocable), `activities`, `activity_links`, `user_settings` (last opened space).

Security model:

- Tables grant `SELECT` only to signed-in users, filtered by RLS to spaces they belong to. Signed-out callers have no access.
- Every write is a `SECURITY DEFINER` function that checks the caller: `create_space`, `update_space`, `delete_space`, `create_invitation`, `revoke_invitation`, `inspect_invitation`, `join_space`, `update_profile`, `remove_member`, `create_activity`, `update_activity`, `delete_activity`, `mark_space_seen`, `select_space`, `delete_my_data`; reads use `get_session` and `get_space`.
- Rules: only the owner manages the space, invitations and other members; the owner cannot leave without deleting the space; an activity's author or the owner edits or deletes it, other members may only change status and scheduling; edits carry a version number so two people cannot overwrite each other.

## Environment variables

Set automatically by Lovable (`.env`, public values only): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`, plus the Lovable Auth entries. No secret keys are used in browser code.

## Tests

`bunx vitest run` covers the activity, profile, invitation and permission rules in `src/test/meowment-rules.test.ts`.

## Source layout

- `src/lib/meowment/` – types, validation, date helpers, database calls (`api.ts`), demo data.
- `src/components/meowment/` – `meadow-scene` (artwork + ambient motion), `meadow-cats` (member cats), `pixel-cat` (sprites), `workspace` (navigation + panels), forms and panels.
