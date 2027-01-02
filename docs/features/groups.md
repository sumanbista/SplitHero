# Groups

A group holds members, expenses and payments. It lives at `/groups/<share token>`.

## Creating and sharing

Anyone can create a group from the home page; signed-in users use `/groups/new`.
The share token is 32 random bytes. A group created while signed in belongs to
that account, and the owner is added as its first member, named after their
display name or "Group owner". A guest-created group has no members and no owner.

New groups are public: anyone with the link can view it, add and edit expenses,
record payments and manage members.

## The group page

Four tabs: Overview (totals, suggested payments, balances, members, settings),
Expenses, Activity and Payments.

## Settings for everyone who can add expenses

- **Default split:** what new expenses start from. See
  [expenses](expenses.md#default-split).

## Owner settings

Only the signed-in owner can change these:

- **Details:** name (1 to 80 characters) and description (up to 500).
- **Access:** public or private. See [access](access-and-invitations.md).
- **Archive:** makes the group read-only for everyone who can view it. Restoring
  brings back the same roles and permissions.
- **Delete:** only for an archived group, and only after typing its name. Removes
  the group with its members, expenses, payments, invitations and activity.

## Code

`src/lib/actions/groups.ts`, `src/app/groups/[shareToken]/page.tsx`,
`src/components/groups/`. Tables: `groups`. Migrations 01, 05, 07, 13, 15.

## Known gaps

- Guest-created groups cannot be claimed, so no one can ever use the owner
  settings on them.
- The "Share group" panel says anyone with the link can view and update the
  group, even when the group is private (`share-group-button.tsx`).
