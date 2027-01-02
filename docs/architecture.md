# Architecture

SplitHero is a Next.js 16 App Router application backed by Supabase (PostgreSQL
and Auth), hosted on Vercel. There are no background jobs or queues.

```mermaid
flowchart LR
  B[Browser] --> P[src/proxy.ts<br/>refreshes the auth session]
  P --> SC[Server Components<br/>src/app]
  P --> SA[Server Actions<br/>src/lib/actions]
  SC --> AC[getGroupAccess<br/>src/lib/groups]
  SA --> AC
  SC -- service-role reads --> DB[(Supabase Postgres)]
  SA -- service-role RPCs --> DB
  SA --> AUTH[Supabase Auth]
```

## Layers

| Path | What it holds |
| --- | --- |
| `src/app` | Pages and the `/auth/callback` route handler |
| `src/components` | UI, grouped by feature; `ui/` is the shared kit |
| `src/lib/actions` | Server Actions: the only way the app changes data |
| `src/lib/calculations` | Splits, balances and settlement suggestions, in integer cents |
| `src/lib/validations` | Zod schemas for form input |
| `src/lib/groups` | Access checks and the role-to-permission table |
| `src/lib/security` | Rate limiting and the security audit log |
| `src/lib/supabase` | Supabase clients (server, browser, service-role) |
| `supabase/migrations` | Schema, constraints, triggers and database functions |

## How a change is made

A Server Action that changes a group validates the form with Zod, loads the group and the caller's
role with `getGroupAccess`, checks the permission, applies a rate limit, and then
calls a Postgres function. Functions that touch money lock the group row, so
writes to one group's ledger run one at a time. Most functions also write the
activity-log entry in the same transaction.

## Who enforces access

The server reads and writes group data with the service-role key, which bypasses
row level security. **The permission check in application code is therefore the
real gate.** Any new page or action must call `getGroupAccess` and check the
permission before touching data.

The database adds a second layer: row level security is on for every table,
`anon` has no access to group data, and signed-in browser clients can only read
rows for their own groups and update their own profile. Triggers reject
cross-group references, writes to archived groups and edits to the activity log.

## Data

| Table | Holds |
| --- | --- |
| `groups` | Name, description, share token, access mode, owner, archive time, default split |
| `members` | People who share costs; optionally linked to an account |
| `expenses`, `expense_participants` | Expenses and each person's share |
| `settlement_payments` | Recorded paybacks |
| `group_memberships` | Which accounts have which role |
| `group_invitations` | Invitations, stored with a hash of the token |
| `group_activity_events` | Append-only history shown in the app |
| `profiles` | Display name and avatar URL per account |
| `security_rate_limits`, `security_audit_log` | Server-only operational data |

Balances are never stored. They are calculated from expenses and payments.
