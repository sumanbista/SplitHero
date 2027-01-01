# Accounts and dashboard

Accounts are optional. They are Supabase email and password accounts; passwords
are 8 to 72 characters.

## Flows

| Page | Purpose |
| --- | --- |
| `/signup`, `/login` | Create an account, sign in |
| `/auth/callback` | Exchanges the emailed code for a session |
| `/auth/verified` | Confirmation after verifying an email |
| `/forgot-password`, `/reset-password` | Password recovery |
| `/account` | Change the display name |
| `/dashboard` | Owned groups, joined groups, archived groups, pending invitations |

Whether sign-up needs email verification depends on the Supabase project's Auth
settings. A database trigger creates a `profiles` row for each new user.
Signed-in visitors to `/` are sent to `/dashboard`.

## Code

`src/lib/actions/auth.ts`, `src/lib/auth/`, `src/lib/dashboard/`,
`src/components/auth/`, `src/proxy.ts`. Table: `profiles`. Migration 04.

## Known gaps

- Sign-up does not ask for a display name, so a new account's groups list the
  owner as "Group owner" until a name is set on `/account`.
- Groups created as a guest are not attached to an account afterwards.
- No avatar upload, social sign-in or account deletion.
- `/protected` is a leftover session-check page.
