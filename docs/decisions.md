# Decisions

Entries before 2027 were reconstructed from the code, its comments and Git
history. Where the reason was not written down, none is given.

## 2027-01-02: One default split per group, set in the group settings

It is a setting rather than a checkbox on the expense form, so a one-off split
cannot change it by accident and it can be removed. Anyone who can add expenses
can set it, because guest groups have no owner. It is stored as JSON on the group
and checked against the current members each time it is read.

The editor is a dialog. As an always-visible form it often stayed on "Saving…"
for signed-out visitors, and the existing group details form did the same when
tried as a guest in a local build. The cause inside Next.js or React was not
found.

## 2027-01-02: Drafts and name suggestions need no database change

A draft is kept in the browser, so it works for guests and never reaches the
server. Name suggestions come from the expenses the group already has, so there
is no list to manage. Cost: a draft does not follow someone to another device.

## 2027-01-01: Track the project pages in `docs/`

`docs/` was ignored from the first commit; the reason is not recorded. The listed
pages are now tracked so they change with the code. Everything else in `docs/`
stays ignored, so local notes are not published by accident. Cost: a new
top-level page needs a `.gitignore` line.

## 2026-07-27: Three split modes, computed in cents

Equal, exact and percentage splits, with percentages stored in basis points. The
older database function signature was kept so that app instances running during a
rollout could still create equal splits.

## 2026-07-22: Append-only activity log with copied names

Entries store the actor's name at the time, and the database blocks edits.

## 2026-07-17: Server Actions are the only write path

Browser roles have no write grants (except their own profile), so validation,
authorization, auditing and rate limits cannot be skipped. Cost: the server uses
the service-role key, so its permission checks must be right.

## 2026-07-17: Public links are resolved only by the server

A public row-level policy would let unlisted groups be listed without their
token, so anonymous database access is off.

## 2026-07-17: Accounts are optional

Guests keep full use of public groups. Private groups need an account. Guest
groups cannot be claimed later.

## 2026-07-15: Balances are calculated, not stored
