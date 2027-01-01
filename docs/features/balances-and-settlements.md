# Balances and settlements

## Balances

For each member: what they paid, minus their shares, plus payments they sent,
minus payments they received. Positive means they get money back, negative means
they owe (`src/lib/calculations/balances.ts`). Nothing is stored.

## Balance explainer

Clicking a member's row in Balances expands it. It lists, by date, each expense
they paid or shared (amount paid, their share and the net) and each payment they
sent or received. The lines add up to the balance shown
(`src/lib/calculations/balance-explanation.ts`). A member with no activity has a
plain row that does not expand.

## Suggested payments

`simplifySettlements` matches the largest debtor with the largest creditor until
everyone is at zero. The result is deterministic and keeps the number of payments
low, though it is not proven to be the minimum. Suggestions can pair people who
never shared an expense.

## Recording a payment

You can record only a suggested payment, for its full amount or less. The server
recomputes the suggestions first, and the database function locks the group and
checks the amount against current balances. This records that money moved; the
app does not move money.

Viewers of a private group, and everyone on an archived group, cannot record
payments.

## Code

`src/lib/calculations/balance-explanation.ts`, `src/lib/actions/settlements.ts`, `src/components/settlements/`,
`src/components/groups/balance-list.tsx`. Table: `settlement_payments`.
Migration 03, redefined in 11.

## Known gaps

- Payments cannot be edited or deleted.
- There is no way to record a payment that was not suggested.
