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

## Plan transfer
- Keep the versioned JSON plan schema in a browser-safe module; export only names and targets, never account IDs or workout history.
- Share immutable plan snapshots in the /share URL fragment, with links pointing to this project's own published origin in editor previews once it is published, never to another project's address; this avoids exposing private plan tables or requiring public reads.
- Import through the authenticated SECURITY INVOKER import_training_plan database function; one transaction prevents partial plans and existing owner-only access rules remain in force.

## Exercise value editing
- Keep wheel selection in a reusable browser-safe component and stage set edits in the drawer until Done, so dismissing the picker never changes a set or writes workout data.
- Keep cardio duration in the nullable duration_minutes field on plan_exercises and training_sets, with zero reps/weight in timed logs; this preserves plan ordering and transfer without applying strength or deload rules to cardio.
- Keep optional cardio values (distance, heart rate, watts, zone) in nullable training_sets columns and derive averages in the pure cardio helper instead of storing them; only the time stays required, so simple logging never depends on expert values.

## Plan ordering
- Reorder visible blocks with the pure workout helper and persist contiguous positions through owner-scoped client updates; this keeps superset members together and uses the existing ordering in training and exports.

## Superset logging
- Group training selection before filtering and log paired exercises in one dedicated route with interleaved draft sets; save each completed set under its own exercise and set number so history remains compatible.

## Personalization and languages
- Keep account preferences in the owner-only user_settings table; use PreferencesProvider and the translation dictionary for interface text, so language, color and layout follow the account without device-storage copies.
- Keep the default home widgets in the preferences helper and normalize missing widgets once; preserve hidden widgets so users can restore them.
- Keep legal drafts explicitly provisional and bilingual until the operator supplies and reviews complete legal notices; never present draft gaps as confirmed legal or provider facts.

## Health data
- Keep health entries in the owner-only health_profiles table (one row per account) and validate them with the browser-safe health helper; never include them in plan exports, share links or device storage, because they are specially protected data.

## Training cycles
- Keep periodization rules (rep ranges, phase lengths, deload math, week calculation) in the pure cycles helper and derive weeks from the cycle start date and its phases instead of storing them; training screens read the running week through the shared cycle hook, so one rule change reaches every screen.

## Calendar
- Store only which plan is planned on which day (owner-only plan_days) and the plan color on the plan; compute the month grid, repeats and cycle weeks in pure helpers, so the calendar never duplicates plan or cycle data.

## Plan templates
- Build ready-made plans in the pure plan-templates helper from catalog exercise names and create them through the existing plan import; templates then are ordinary plans and need no table of their own.

## Circuit training
- Store circuits under plans and per-station work/rest seconds separately from cardio minutes; group them through planBlocks so reordering, training and transfer keep stations together.
- Keep the circuit schedule and measured station time in the pure circuits helper; log each station under its circuit and round in training_sets, retaining strength reps/weight and isolating current circuit logs from ordinary set editing.
