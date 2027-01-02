import {
  expenseSplitModes,
  type ExpenseSplitMode,
} from "../calculations/expense-split.ts";

export type ExpenseFormFields = {
  title: string;
  amount: string;
  paidByMemberId: string;
  splitMode: ExpenseSplitMode;
  participantIds: string[];
  participantValues: Record<string, string>;
  expenseDate: string;
  notes: string;
};

export const blankExpenseFields: ExpenseFormFields = {
  title: "",
  amount: "",
  paidByMemberId: "",
  splitMode: "equal",
  participantIds: [],
  participantValues: {},
  expenseDate: "",
  notes: "",
};

/** Drops a payer or participants that can no longer be chosen. */
export function keepActiveMembers(
  fields: ExpenseFormFields,
  memberIds: string[],
): ExpenseFormFields {
  const active = new Set(memberIds);

  return {
    ...fields,
    paidByMemberId: active.has(fields.paidByMemberId)
      ? fields.paidByMemberId
      : "",
    participantIds: fields.participantIds.filter((id) => active.has(id)),
    participantValues: Object.fromEntries(
      Object.entries(fields.participantValues).filter(([id]) => active.has(id)),
    ),
  };
}

/** What the form holds after "Save and add another". */
export function getNextExpenseFields(
  previous: ExpenseFormFields,
  initial: ExpenseFormFields,
): ExpenseFormFields {
  const hasDefaultSplit = initial.participantIds.length > 0;
  const split = hasDefaultSplit ? initial : previous;

  return {
    ...blankExpenseFields,
    paidByMemberId: previous.paidByMemberId,
    expenseDate: previous.expenseDate,
    splitMode: split.splitMode,
    participantIds: split.participantIds,
    // Exact amounts belonged to the last total; percentages still apply.
    participantValues:
      split.splitMode === "exact"
        ? Object.fromEntries(split.participantIds.map((id) => [id, "0.00"]))
        : split.participantValues,
  };
}

export function parseExpenseDraft(raw: string | null): ExpenseFormFields | null {
  if (!raw) return null;

  try {
    const value = JSON.parse(raw) as Partial<ExpenseFormFields> | null;
    const text = (input: unknown) => (typeof input === "string" ? input : "");

    if (!value || typeof value !== "object") return null;

    return {
      title: text(value.title),
      amount: text(value.amount),
      paidByMemberId: text(value.paidByMemberId),
      splitMode: expenseSplitModes.includes(value.splitMode as ExpenseSplitMode)
        ? (value.splitMode as ExpenseSplitMode)
        : "equal",
      participantIds: Array.isArray(value.participantIds)
        ? value.participantIds.filter((id) => typeof id === "string")
        : [],
      participantValues: Object.fromEntries(
        Object.entries(value.participantValues ?? {}).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      ),
      expenseDate: text(value.expenseDate),
      notes: text(value.notes),
    };
  } catch {
    return null;
  }
}

const draftKey = (groupKey: string) => `splithero:expense-draft:${groupKey}`;

// Storage can be unavailable or full (private browsing), so failures are ignored.
export function loadExpenseDraft(groupKey: string) {
  try {
    return parseExpenseDraft(window.localStorage.getItem(draftKey(groupKey)));
  } catch {
    return null;
  }
}

export function saveExpenseDraft(groupKey: string, fields: ExpenseFormFields) {
  try {
    window.localStorage.setItem(draftKey(groupKey), JSON.stringify(fields));
  } catch {}
}

export function clearExpenseDraft(groupKey: string) {
  try {
    window.localStorage.removeItem(draftKey(groupKey));
  } catch {}
}
