# SplitHero documentation

Setup instructions are in the [root README](../README.md).

## Pages

- [Architecture](architecture.md): how the parts fit together
- [Runbook](runbook.md): environments, variables, migrations, tests, deploys, failures
- [Decisions](decisions.md): what was chosen and why
- [Changelog](changelog.md): what changed and when

### Features

- [Groups](features/groups.md): create, share, settings, archive, delete
- [Members](features/members.md)
- [Expenses and splits](features/expenses.md)
- [Balances and settlements](features/balances-and-settlements.md)
- [Activity log](features/activity-log.md)
- [Private groups and invitations](features/access-and-invitations.md)
- [Accounts and dashboard](features/accounts.md)
- [Rate limits and security audit](features/security.md)

## The rule

Documentation is part of the change. A pull request that changes behaviour also:

1. updates the feature's page, or adds one;
2. updates `architecture.md` if the shape of the system changed;
3. adds to `decisions.md` if a real choice was made;
4. adds a `changelog.md` entry;
5. deletes whatever the change made untrue.

Write from the code. Mark anything you could not confirm as unverified. Never put
secrets or personal data in a page.

Only the files listed above and `features/` are tracked. Other files in `docs/`
are ignored by Git (see `.gitignore`), so a new top-level page needs its own
line there.
