# Runbook

## Environments and deploys

Vercel's GitHub integration deploys `main` to production
(<https://trysplithero.vercel.app>) and other branches to previews. Supabase is
the database and auth provider. Which Supabase project previews use is
unverified; check Vercel's environment variable settings before testing writes on
a preview.

Database migrations are not run by the build. Apply them before deploying code
that needs them.

## Environment variables

Names only; see the root README for what each is for.

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL` (falls back to Vercel's `VERCEL_URL`, then localhost)
- `SUPABASE_SERVICE_ROLE_KEY` (server only)

## Migrations

Files in `supabase/migrations` are applied in filename order. Add a new numbered
file; do not edit an applied one. `npm run verify:migrations` (also run before
every build) checks naming and order, row level security on each table, function
grants and `search_path`. If you add a table or a server-only function, add it to
`scripts/verify-migrations.mjs`.

## Checks

| Command | Does |
| --- | --- |
| `npm run lint`, `npm run type-check` | ESLint, TypeScript |
| `npm test` | Node test runner; needs Node 22.18 or newer |
| `npm run verify` | Lint, type-check, tests, build |
| `npm run verify:supabase` | Checks the live schema has the expected paths |
| `npm run check:production` | All of the above plus production variable checks |

The tests need no database: they cover the calculations and validation, and
assert on the text of migrations and source files. They do not exercise a running
app. The repository has no CI workflow, so run `npm run verify` before merging.

## When something fails

- **`npm ci` reports the lock file is out of sync:** run
  `npm install --package-lock-only` and commit `package-lock.json`.
- **`npm test` fails with `ERR_UNKNOWN_FILE_EXTENSION`:** Node is older than 22.18.
- **"Unable to verify the action rate limit" or actions always fail:** check the
  service-role key and that migration 08 is applied.
- **Group pages error after a deploy:** check that every migration is applied
  (`npm run verify:supabase`).
- **Email links go to the wrong host:** check `NEXT_PUBLIC_SITE_URL` and the
  redirect allow list in Supabase Auth.
