# Expenses and splits

An expense has a title (up to 100 characters), an amount in US dollars, one
payer, at least one participant, an optional date (today if blank) and optional
notes (up to 1,000).

## Split modes

Money is handled as integer cents (`src/lib/calculations/expense-split.ts`).

- **Equal:** leftover cents go one each to participants in the order they joined
  the group.
- **Exact amounts:** the amounts must add up to the total.
- **Percentage:** up to two decimals, adding to exactly 100%. Leftover cents go
  to the largest fractional remainders, ties in member order.

The server recalculates the shares, and the database checks the totals again.

## Editing and deleting

Both are available to anyone who can add expenses, including guests on public
groups. Each request carries the `updated_at` value the user saw; if the expense
changed since, it is rejected with "changed by someone else". The dialogs warn
that balances will change and that recorded payments stay.

Archived members cannot join new expenses. When editing, people already on the
expense stay available even if archived.

## Code

`src/lib/actions/expenses.ts`, `src/lib/validations/expense.ts`,
`src/components/expenses/`. Tables: `expenses`, `expense_participants`.
Migrations 02, 10, 12, 14.

## Known gaps

- No recurring expenses, receipts, multiple payers or other currencies.
- The edit dialog's description says "equal split" for every split mode.
