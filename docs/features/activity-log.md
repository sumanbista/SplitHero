# Activity log

The Activity tab shows the 50 most recent events in a group.

## What is recorded

Group created, renamed, description changed, access changed, archived, restored;
member added, renamed, archived, restored, removed; expense added, edited,
deleted; payment recorded; invitation sent, accepted, declined, canceled.

Edits list what changed, with old and new values for title, amount and payer.
Saving an expense with no changes records nothing.

## Who it says did it

The name is copied into the entry when the event happens
(`record_group_activity`, migration 11):

- signed in: the profile display name, else the member name, else "A group
  member";
- not signed in: "A guest using the shared link".

## Rules

Entries are written by database functions and triggers, in the same transaction
as the change. A trigger blocks updates and deletes; entries disappear only when
the group is permanently deleted.

## Code

`src/lib/group-activity.ts` (wording), `src/components/groups/group-activity-list.tsx`.
Table: `group_activity_events`. Migrations 11 to 14 and 17.

## Known gaps

- Guests cannot be told apart.
- The log prefers the profile name while member lists prefer the group-local
  name, so one person can appear under two names.
- Older events than the latest 50 cannot be viewed in the app.
