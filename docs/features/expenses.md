# Expenses and splits

An expense has a title (up to 100 characters), an amount in US dollars, one
payer, at least one participant, an optional date (today if blank) and optional
notes (up to 1,000).

## Entering expenses quickly

- **Save and add another** keeps the dialog open and keeps the payer, the date
  and who shares the cost. The title, amount and notes are cleared, and exact
  amounts reset to zero.
- **Sums in the amount field:** `+ − × ÷` and brackets, such as `12.50+8*2`. The
  total shows under the field and is rounded to the nearest cent. Buttons supply
  the operators on phone keypads. This also works when editing.
- **Drafts:** once a title, amount or note is typed, the new-expense form is kept
  in the browser's local storage, one draft per group, until it is saved or
  discarded. Drafts stay on that device and are not sent to the server.
- **Copy expense** (in an expense's menu) opens a new expense filled in from that
  one, dated today unless a date is chosen. Archived members are left off.
- **Earlier names:** up to four of the group's past titles are offered under the
  title field, the most used first.

## Split modes

Money is handled as integer cents (`src/lib/calculations/expense-split.ts`).

- **Equal:** leftover cents go one each to participants in the order they joined
  the group.
- **Exact amounts:** the amounts must add up to the total.
- **Percentage:** up to two decimals, adding to exactly 100%. Leftover cents go
  to the largest fractional remainders, ties in member order.

The server recalculates the shares, and the database checks the totals again.

## Default split

Each group can save one split that new expenses start from, set under **Default
split** in the group settings. Anyone who can add expenses can set or remove it,
guests on public groups included.

- **Equal or percentage only.** Exact amounts depend on each total.
- **Equal between everyone** is stored as "everyone", so people who join later
  are included. A smaller selection stays as chosen, minus anyone archived.
- **Percentages** are ignored once someone in them is archived or removed,
  because they no longer add to 100%. The settings panel says so.
- Each expense can still be changed, a restored draft or a copied expense keeps
  its own split, and editing never applies the default.

## Editing and deleting

Both are available to anyone who can add expenses, including guests on public
groups. Each request carries the `updated_at` value the user saw; if the expense
changed since, it is rejected with "changed by someone else". The dialogs warn
that balances will change and that recorded payments stay.

Archived members cannot join new expenses. When editing, people already on the
expense stay available even if archived.

## Code

`src/lib/actions/expenses.ts`, `src/lib/validations/expense.ts`,
`src/lib/expenses/`, `src/components/expenses/`. Tables: `expenses`, `expense_participants`.
Migrations 02, 10, 12, 14.

The default split is in `groups.default_split` (migration 15), with its rules in
`src/lib/calculations/default-split.ts`, its action in
`src/lib/actions/default-split.ts` and its dialog in
`src/components/groups/default-split-settings.tsx`.

## Known gaps

- No recurring expenses, receipts, multiple payers or other currencies.
- The edit dialog's description says "equal split" for every split mode.
- Changing the default split is audited but does not appear in the activity log.
