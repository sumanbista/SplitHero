# Private groups and invitations

## Roles

The table lives in `src/lib/groups/permissions.ts`.

| Action | Public group, anyone with link | Private: owner | Private: member | Private: viewer |
| --- | --- | --- | --- | --- |
| View | yes | yes | yes | yes |
| Add, edit, delete expenses; record payments | yes | yes | yes | no |
| Manage members | yes | yes | no | no |
| Details, access, invitations, archive, delete | no (owner only) | yes | no | no |

Roles add nothing on a public group apart from the owner's settings: a viewer can
still contribute through the public link. Archiving removes every write
permission.

## Invitations

The owner enters an email, picks member or viewer, and can link the invitation to
an existing unlinked member so that member's history follows the account. The app
shows a link to copy; it sends no email.

The invitee must be signed in with the invited email. They can respond from the
link or from pending invitations on their dashboard. Links last 7 days. Only a
SHA-256 hash of the token is stored. Accepting twice is harmless. Someone who
already has a role keeps it.

The owner can cancel a pending invitation from the Invitations panel. This marks
it `revoked`: the link stops working, it leaves the invitee's dashboard, and the
same email or member can be invited again. An invitation that was already
accepted or declined cannot be canceled.

## Code

`src/lib/actions/invitations.ts`, `src/lib/groups/`,
`src/app/invitations/[token]/page.tsx`, `src/components/invitations/`. Tables:
`group_memberships`, `group_invitations`. Migrations 06, 07, 09, 11, 17.

## Known gaps

- No way to change a role or remove an account's access once accepted.
- A member who was linked to an invitation, even a canceled one, cannot be
  permanently removed, only archived.
- Expired invitations stay marked pending until someone invites that email again
  or tries to accept.
