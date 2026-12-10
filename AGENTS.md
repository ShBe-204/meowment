<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Meowment architecture

- All private data access goes through `SECURITY DEFINER` database functions (`src/lib/meowment/api.ts` wraps them); tables grant `SELECT` only, behind member-scoped RLS. Why: one checked place for ownership, invitation and versioning rules; add a new write as a new function, never as a table grant.
- Functions raise friendly sentences with the default `P0001` code; `api.ts` shows those and hides every other error. Why: database messages are the user-facing copy.
- Sign-in is Lovable Auth (`lovable.auth`); never call `supabase.auth`. User ids are plain uuids with no foreign key to `auth.users`.
- `/demo` keeps its state in component memory and must never import `api.ts`. Why: the public demo stays isolated from real spaces.
- The meadow has three layers: `MeadowScene` (art and ambient motion, no pointer events), `MeadowCats` (one cat per real member), then navigation and panels. Keep them separate components.
- Cat sprites are character maps in `pixel-cat.tsx`; add poses or breeds there instead of adding image files.
- Date-only values stay `YYYY-MM-DD` strings end to end and are formatted in UTC (`src/lib/meowment/format.ts`). Why: avoids timezone day shifts.
- Client validation in `src/lib/meowment/validation.ts` mirrors the database rules; change both together.
- On the meadow view, summary cards stay collapsed behind round buttons (`meadow-info.tsx`) and the greeting shows once per space visit; nothing permanent may cover the artwork. Why: the owner wants the meadow visible.
