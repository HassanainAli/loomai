# Architecture rules

- Homepage share images use a share-sized CDN asset with an absolute public URL in the leaf head, so hosting does not inject a legacy fallback image.

- Use the existing TanStack Start file router for navigation, not a second router; this preserves SSR and typed route integration.
- Keep the application state machine and desktop landing on `/`; public legal routes use a shared standalone layout outside the app frames so they work without authentication on any screen size.- Nightly matching runs entirely in Postgres (`generate_nightly_matches`, scheduled by pg_cron at both possible 8pm Pacific UTC hours, idempotent); tunable weights live in `match_settings` so scoring changes need no migration.
- Embeddings are created server-side in `src/lib/embeddings.server.ts` with one fixed model/dimension (OpenAI REST first, AI gateway fallback) so every stored vector stays comparable and the code stays portable.
- Roles live only in `public.user_roles` (checked via `has_role`); accounts with the `admin` role are excluded from the eligible pool inside `generate_nightly_matches`, so staff never match regardless of user-editable settings.
- Focus Mode chat access is enforced in the database by `match_threads` membership (RLS + `end_connection` RPC); a thread is created only by the matches trigger when both rows are greenlit, and users with an active thread are excluded from `generate_nightly_matches`.
- A student can have only one active Focus Mode thread: the first mutual green light closes their other open matches (status `closed`) in the `sync_match_partner_status` trigger; this keeps chats 1:1 without app-side checks.
- Idle threads (48h since `last_activity_at`) are ended by `auto_end_stale_threads()` via hourly pg_cron at :00, before the :01 drop job, so freed students rejoin that night's drop.
- Match actions go exclusively through `respond_to_match` (ok/expired/invalid/already_greenlit), with a persistent per-user/drop choice and serialized decisions; direct status updates are revoked so tabs, retries and ended chats cannot bypass the single final green light.
- Keep guest decision transitions in the browser-safe match-decisions module, and filter both live and demo queues with its shared open-state rule, so exploration is harmless and automatic closures never count as passes.
- Drops only run for campuses whose onboarded non-admin count meets `match_settings.min_campus_participants`; the queue shows progress via `get_campus_status`.
- Exit/recalibrate feedback lives in `match_history` (`source` column) and is applied inside `generate_nightly_matches` via `match_settings` feedback weights with a decay window; per-match score components are stored on `matches` for diagnostics.
- Loom+ access is the `loom_plus_members` table (admin-write only), read through `get_match_diagnostics`; never a user-editable profile column.
- Demo shortcuts (skip to drop, sample data) render only in guest mode; signed-in landing is chosen by `landingScreen` in `src/loom/flow.ts`.

- God Mode (`/admin`): every admin action is a security-definer RPC starting with `require_admin()` and writing `admin_actions`; drops run through `run_drop` (pause switch + `match_drop_runs` log). Test-account seeding was removed before launch, so the shipped app has no path that creates synthetic accounts; admin confirmation copy lives in `src/loom/admin/`.

- The `loom.` wordmark is rendered only via `src/loom/Wordmark.tsx`; font families come from `--font-sans`/`--font-mono` tokens in styles.css (no inline fontFamily) so branding stays consistent.
- App emails use the managed email service through the server-only template helper, not application queues or generic browser send endpoints, because this project's sending and delivery tracking are platform-managed.
- Keep `/lovable/*` email routes outside login redirects and request guards; each handler authenticates its own caller so managed previews remain reachable.

- Match cards, self-preview, and guest cards use the same Profile renderer and public-field order, including saved daily answers; only partner comparisons, alignment, and actions differ, preventing demo and live layout drift.

- Guest account Alex has his own fixture content (shared with the demo script, never with Eli or Maya) and starts with no photo; guest edits use a mutable copy so preview updates cannot overwrite either sample match.
- Keep account overlay navigation in the root app state and the guest reviewer bar above it, so direct demo jumps and account back actions never reopen stale menus.
- Keep guest main-journey and optional account navigation separate in the guest navigation module; restarting from Focus resets only demo match state, so repeated demos cannot alter live chat behavior.

- Store private profile photo paths, not signed URLs; storage policies authorize owners and current unblocked matches, with five-minute signed URLs so files are not publicly accessible.
- Use the shared photo editor for onboarding and account editing; photo changes save independently with compare-and-set ordering, and guest selections remain session-local to avoid writing demo data into live storage.
- Delete account photo objects through the Storage API before deleting their owner, so storage ownership does not block account deletion.
- Keep the mobile welcome outside Shell and gate it on resolved session state; explicit auth-mode entry preserves desktop sign-in and skips the cover for signed-in students and guest journeys.
- Energy pacing (Mirror/Counterweight) is a soft preference: `energy_bonus` adds `match_settings.energy_weight` x pacing fit only when both choices agree; cross-energy pairs stay eligible on chemistry so tight pilot pools never leave empty drops.
- The presenter autoplay demo (`src/loom/demo/`, started by triple-tapping the wordmark period or `?autoplay=1`) drives the real guest screens through the DOM and only ever runs in guest mode, so it never writes live data and stays in sync with the actual UI; delete it with guest mode.
- Demo step-back rewinds guest state via the root demo seek. The demo is keyboard-only (waits for Space; Space/arrows/1-3/Escape; touch: tap the status label) so no controls cover the app.
- Embedded demo (`/?demo=1&embed=1`) is the same guest-only presenter demo in a bare shell: it skips the session lookup, starts paused, and is driven only by `postMessage` commands validated in `src/loom/demo/embed.ts` (fixed command list, origin allowlist `EMBED_ALLOWED_ORIGINS`), so outside sites reuse the demo without a second copy or any account access.
