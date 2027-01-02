# Activity log

The Activity tab shows the 50 most recent events in a group.

## What is recorded

Group created, renamed, description changed, access changed, archived, restored;
member added, renamed, archived, restored, removed; expense added, edited,
deleted; payment recorded; invitation sent, accepted, declined.

Edits list what changed, with old and new values for title, amount and payer.
When the amount changes and the shares move with it, the entry says "Shares
updated"; otherwise a change to the split says "Split changed".
Saving an expense with no changes records nothing.

## Who it says did it

The name is copied into the entry when the event happens
(`record_group_activity`, migration 11):

- signed in: the profile display name, else the member name, else "A group
  member";
- not signed in: the name the guest typed, followed by "(guest)", else "A guest
  using the shared link" (migration 16).

## Guest names

A guest is asked "What should we call you?" in the first form that changes a
public group. It is optional and needs no account. The answer, or the skip, is
kept in the `splithero_guest_name` cookie for a year and applies to every group
in that browser. A line under the group name lets the guest change it.

The app sends the name to the database as the `x-splithero-guest-name` request
header, which is read only when nobody is signed in. Names are self-entered and
not verified: anyone with the link can type any name.

## Rules

Entries are written by database functions and triggers, in the same transaction
as the change. A trigger blocks updates and deletes; entries disappear only when
the group is permanently deleted.

## Code

`src/lib/group-activity.ts` (wording), `src/components/groups/group-activity-list.tsx`.
Table: `group_activity_events`. Migrations 11 to 14, and 16.
Guest names: `src/components/groups/guest-name.tsx`,
`src/lib/groups/guest-name.ts`, `src/lib/groups/activity-client.ts`.

## Known gaps

- Guests who skip the name cannot be told apart.
- The log prefers the profile name while member lists prefer the group-local
  name, so one person can appear under two names.
- Older events than the latest 50 cannot be viewed in the app.
