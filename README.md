# SplitHero

SplitHero is a lightweight expense-splitting application for roommates, friends, families, classmates, and travel groups. Create a group, add people and shared expenses, see who owes whom, and record payments as the group settles up.

Accounts remain optional. Public groups use permanent unlisted share-link access,
while private groups require an authenticated owner, member, or viewer role.

Live app: <https://trysplithero.vercel.app>

## Documentation

Detailed pages live in [`docs/`](docs/README.md): how the system fits together,
one page per feature, the decision record, the changelog and the runbook. Update
them in the same pull request as the code they describe.

## Features

- Create an expense-sharing group with a unique shareable link
- Add members without requiring email addresses or accounts
- Rename, archive, restore, and safely remove unused guest members
- Edit a group's name and description, archive and restore it, or permanently delete it (signed-in owner)
- Review member-specific balances, expense totals, and payment summaries
- Record expenses with a payer, participants, date, and optional notes
- Enter expenses quickly: add several in a row, type sums as amounts, copy an expense, reuse earlier names, and pick up unsaved drafts
- Split expenses equally, by exact amounts, or by percentage, with deterministic remainder-cent handling
- Save a default split per group, equal or by percentage, that new expenses start from
- Edit and delete expenses, with a warning about the effect on balances and recorded payments
- See recent group activity: who added, changed, or removed what
- Calculate each member’s current balance using integer cents
- Generate simplified payment recommendations
- Record full or partial settlement payments and update balances immediately
- View expense and settlement-payment history
- Responsive dashboard with loading, empty, error, and invalid-link states
- Optional email/password accounts with persistent Supabase Auth sessions
- Account-owned groups created while signed in and listed on the dashboard
- Secure invitations with expiring, single-lifecycle tokens and replay-safe acceptance
- Private groups with server-enforced owner, member, and viewer permissions
- Database-backed rate limits and minimal security audit events for sensitive actions

## Tech stack

- **Framework:** Next.js 16 App Router
- **UI:** React 19, TypeScript, Tailwind CSS 4, shadcn/ui, and Base UI
- **Validation:** Zod
- **Backend:** Next.js Server Components and Server Actions
- **Database:** Supabase PostgreSQL
- **Database access:** Supabase JavaScript and SSR clients
- **Testing:** Node.js test runner
- **Hosting:** Vercel with Supabase as the production database

## Installation and setup

### Requirements

- Node.js 20.9 or newer to run the app; 22.18 or newer to run the tests, which import TypeScript files directly
- npm
- A Supabase project
- Supabase CLI, or access to the Supabase SQL Editor

### 1. Install dependencies

```bash
npm ci
```

### 2. Configure the environment

Copy the example file and replace every placeholder with values from your Supabase project:

```bash
cp .env.example .env.local
```

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase publishable key |
| `NEXT_PUBLIC_SITE_URL` | Application origin used for authentication email callbacks |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used by Server Components and Server Actions |

Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_` or commit `.env.local`.
`NEXT_PUBLIC_SITE_URL` must be the exact HTTPS production origin in production;
public-prefixed variables are embedded in browser bundles at build time.

In Supabase Authentication URL settings, set the Site URL to the deployed
application origin and allow `<application-origin>/auth/callback` as a redirect
URL. Keep localhost in the allow list for local account confirmation.

### 3. Apply the database migrations

Apply every SQL file in `supabase/migrations` in filename order. With a linked Supabase CLI project:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

The migrations can also be applied individually through the Supabase SQL Editor.

### 4. Verify and run the application

```bash
npm run verify:supabase
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Limitations

- Accounts are optional; groups created while signed in are connected to their
  owner, while guest-created groups remain unowned.
- Public groups intentionally allow anyone with the unpredictable share link to
  view and modify the group. Treat those URLs as secrets; use private mode when
  account membership must be required.
- Anonymous group claiming (Spec 015) is intentionally not implemented. Guest
  groups remain unowned and cannot be claimed through the normal share URL.
- Guest-created groups have no owner, so they cannot be renamed, made private,
  archived, deleted, or used to send invitations.
- Guests are not identified: the activity log shows them as "A guest using the
  shared link".
- Every group uses US dollars.
- The app does not send invitation emails; the owner copies the link.
- There is no way to revoke an invitation or remove someone's account access once
  they have accepted.
- Settlement payments cannot be edited or deleted through the UI.
- Receipt uploads, notifications, recurring expenses, and payment-provider integrations are not included.

## Production deployment

1. Use separate Supabase projects for production and non-production data.
2. Apply every migration in `supabase/migrations` in filename order, including
   `08_add_security_hardening.sql`, before deploying the matching application.
3. In Supabase Auth, set the Site URL to the deployed HTTPS origin and allow
   only the required `/auth/callback` origins (plus intentional local development).
4. Configure all four variables from the environment table above in the hosting
   provider. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only and sensitive.
5. Run `npm run check:production`. This runs lint, type-checking, all tests, the
   production build, strict environment validation, and a live Supabase schema
   check.
6. Verify both a public share-link group in a signed-out browser and a private
   group as owner, member, viewer, and unrelated user. Exercise invitation
   acceptance once and confirm a replay creates no duplicate membership.

The service-role key is confined to `server-only` modules. Browser roles have
RLS-filtered reads and self-profile updates but no direct application-table
mutation grants; all product mutations pass through validated, authorized,
rate-limited Server Actions. Audit events intentionally exclude invitation
tokens, email addresses, raw IP addresses, and secrets.
