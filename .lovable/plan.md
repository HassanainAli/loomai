# Loom migration handoff package

## Goal

Produce a self-contained handoff folder for rebuilding Loom in an independent development environment. The package is saved to your Files as a single zip plus the individual documents. Nothing in the app, the repository, or the live backend is changed: every step is a read or a download.

## What the package contains

```text
loom-handoff/
  README.md                     how to use the package, in rebuild order
  seed/daily_prompts.sql        30 prompts
  assets/                       six original image files
  assets/ASSET_MAP.md           filename and reference mapping
  storage/profile-photos.md     bucket configuration and policies
  env/ENVIRONMENT.md            variable names and purposes only
  config/AUTH_EMAIL_CRON.md     sign-in, email and scheduled-job requirements
  DISCREPANCIES.md              blockers to a clean database rebuild
```

## Steps

1. Daily prompts seed
   - Read all 30 rows (ids 1 to 30, sequence 1 to 30, five categories, all active) from the live database.
   - Write idempotent inserts with explicit id, sequence, prompt_text, category and is_active, followed by a sequence reset so new prompts continue at 31.
   - Verify by parsing the file back and comparing it row by row to the live table.

2. Original images
   - Download each of the six files through its existing public asset address.
   - Check each file against the byte size and type recorded in its pointer, and record a SHA-256 checksum.
   - Write the mapping: pointer file, stored original filename, size, type, dimensions, and every source file that imports it. Note that the Alex pointer stores a file originally named `eli-portrait.webp`.

3. Photo bucket configuration
   - Document the live settings: name `profile-photos`, private, 2 MB (2097152 bytes) limit, `image/webp` only.
   - Include the three access policies as they exist today, the path rule (`<user id>/<uuid>.webp`), the five-minute signed link behaviour, and the database checks that depend on the bucket.
   - Provide a ready-to-run creation statement for a self-managed backend, clearly marked as not applied anywhere.

4. Environment variable inventory
   - List every variable the code reads, with its purpose, where it is read, and whether it is public or server-only.
   - Mark which ones are platform-provided, which are yours, which are legacy (`WEBHOOK_SECRET`), and which only make sense on Lovable (`LOVABLE_API_KEY`, `LOVABLE_SEND_URL`).
   - Names and purposes only. No values are read or written.

5. Sign-in, email and scheduled jobs
   - Sign-in: email and password only, `.edu` and 18+ enforcement in database triggers, emailed codes for signup and reset, required redirect addresses.
   - Email: the six auth templates and the mutual green light email, the sender domain and its nameserver delegation, the auth email hook address, and what must be replaced if email moves off Lovable.
   - Scheduled jobs: the three live jobs with their exact schedules and commands, and the two-UTC-hour reasoning for the 8pm drop.
   - Settings I cannot read from here are listed as "verify manually" with where to find them, not guessed.

6. Rebuild discrepancies
   - Prompts are not seeded by any migration.
   - The bucket is not created by any migration, and photo saving fails without it.
   - Admin role is granted only if the account exists before that migration runs.
   - Two migration systems must run in a fixed order (five earlier files, then the 22 numbered ones).
   - Legacy leftovers: the unused 384-dimension column, the still-deployed `embed-prompt` function, and the stale data dictionary.
   - Image addresses are relative paths served only by Lovable hosting.
   - The build depends on a Lovable build preset.
   - The migrations were compared by object name, not replayed on an empty database; this is stated as an open risk.

7. Package and deliver
   - Scan every file for secrets, emails and user identifiers before zipping, and fail the build of the package if any are found.
   - Save the folder and `loom-handoff.zip` to your Files and attach them to the reply.

## Exclusions

- No user rows, profiles, answers, matches, messages, logs or photos.
- No secret values, keys, passwords or tokens. The admin email inside one migration is referenced only as "the admin account", not copied.
- No changes to code, migrations, backend settings, secrets, storage or the published site.

## Technical details

- Prompt rows come from a read-only query; the seed uses `INSERT ... ON CONFLICT (id) DO UPDATE` and `setval('daily_prompts_id_seq', 30)`.
- Images are fetched with curl from `/__l5e/assets-v1/...` into a temporary folder, then copied to Files. Pointer files in `src/assets` are read, not edited.
- Policies are read from `pg_policies`; jobs from `cron.job`.
- The variable list comes from a search of `src` and `supabase/functions` for environment reads, cross-checked against the list of configured secret names.
- The package is assembled outside the project folder, so the repository has no new or changed files.
