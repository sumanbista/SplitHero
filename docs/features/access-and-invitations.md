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

## Code

`src/lib/actions/invitations.ts`, `src/lib/groups/`,
`src/app/invitations/[token]/page.tsx`, `src/components/invitations/`. Tables:
`group_memberships`, `group_invitations`. Migrations 06, 07, 09, 11.

## Known gaps

- No way to revoke a pending invitation, change a role or remove an account's
  access. The `revoked` status exists in the schema but nothing sets it.
- Expired invitations stay marked pending until someone invites that email again
  or tries to accept.
