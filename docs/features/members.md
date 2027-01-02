# Members

A member is a person who shares costs. Members need no email or account. An
account that accepts an invitation can be linked to a member.

## What you can do

- **Add** a name of 1 to 50 characters, unique in the group ignoring case.
- **Rename** the group-local name.
- **Archive** to drop someone from new expenses. History, balance and any account
  access stay. Archiving does not require a zero balance.
- **Restore** an archived member.
- **Remove permanently** only a guest member with no account link, no expenses,
  no payments, no invitation and a zero balance.

In public groups anyone with the link can do these. In private groups only the
owner can. The member dialog also shows what each person paid, their share, and
payments sent and received.

## Code

`src/lib/actions/members.ts`, `src/components/members/`. Table: `members`.
Migrations 11 and 12.

## Known gaps

- The "outstanding balance" message says to settle and then archive, but
  archiving is never blocked.
