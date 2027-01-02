import assert from "node:assert/strict";
import test from "node:test";

import {
  evaluateAmountExpression,
  isAmountExpression,
  resolveAmountInput,
} from "../src/lib/expenses/amount-expression.ts";
import {
  blankExpenseFields,
  getNextExpenseFields,
  keepActiveMembers,
  parseExpenseDraft,
} from "../src/lib/expenses/draft.ts";
import {
  getExpenseNameSuggestions,
  matchExpenseNames,
} from "../src/lib/expenses/name-suggestions.ts";

test("evaluates sums with operator precedence and brackets", () => {
  assert.equal(evaluateAmountExpression("12.50+8*2"), 2850);
  assert.equal(evaluateAmountExpression(" (12.50 + 8) × 2 "), 4100);
  assert.equal(evaluateAmountExpression("90 − 15 ÷ 3"), 8500);
  assert.equal(evaluateAmountExpression("3x4.25"), 1275);
});

test("stays exact and rounds half a cent up", () => {
  assert.equal(evaluateAmountExpression("0.1+0.2"), 30);
  assert.equal(evaluateAmountExpression("1.005*1"), 101);
  assert.equal(evaluateAmountExpression("100/3"), 3333);
  assert.equal(evaluateAmountExpression("100/3*3"), 10000);
  assert.equal(evaluateAmountExpression("40*1.0825"), 4330);
});

test("rejects unfinished, impossible and non-positive sums", () => {
  for (const input of [
    "12+",
    "(12+3",
    "12+3)",
    "5/0",
    "5-5",
    "5-9",
    "2**3",
    "alert(1)",
    "1,200+1",
    "1+".repeat(60) + "1",
  ]) {
    assert.equal(evaluateAmountExpression(input), null, input);
  }
});

test("only rewrites the amount when it is a finished sum", () => {
  assert.equal(isAmountExpression("42.50"), false);
  assert.equal(resolveAmountInput("42.50"), "42.50");
  assert.equal(resolveAmountInput("42.555"), "42.555");
  assert.equal(resolveAmountInput("10+2.5"), "12.50");
  assert.equal(resolveAmountInput("10+"), "10+");
});

const filled = {
  title: "Dinner",
  amount: "30.00",
  paidByMemberId: "a",
  splitMode: "exact",
  participantIds: ["a", "b"],
  participantValues: { a: "10.00", b: "20.00" },
  expenseDate: "2027-01-01",
  notes: "Thai place",
};

test("add another keeps payer, date and people but clears the rest", () => {
  assert.deepEqual(getNextExpenseFields(filled, blankExpenseFields), {
    title: "",
    amount: "",
    paidByMemberId: "a",
    splitMode: "exact",
    participantIds: ["a", "b"],
    participantValues: { a: "0.00", b: "0.00" },
    expenseDate: "2027-01-01",
    notes: "",
  });
});

test("add another goes back to a default split when there is one", () => {
  const initial = {
    ...blankExpenseFields,
    splitMode: "percentage",
    participantIds: ["a", "c"],
    participantValues: { a: "75.00", c: "25.00" },
  };
  const next = getNextExpenseFields(filled, initial);

  assert.equal(next.splitMode, "percentage");
  assert.deepEqual(next.participantIds, ["a", "c"]);
  assert.deepEqual(next.participantValues, { a: "75.00", c: "25.00" });
  assert.equal(next.paidByMemberId, "a");
});

test("drops members who can no longer be chosen", () => {
  const kept = keepActiveMembers(filled, ["b"]);

  assert.equal(kept.paidByMemberId, "");
  assert.deepEqual(kept.participantIds, ["b"]);
  assert.deepEqual(kept.participantValues, { b: "20.00" });
});

test("reads a saved draft and ignores damaged ones", () => {
  assert.deepEqual(parseExpenseDraft(JSON.stringify(filled)), filled);
  assert.equal(parseExpenseDraft(null), null);
  assert.equal(parseExpenseDraft("{oops"), null);
  assert.equal(parseExpenseDraft("null"), null);
  assert.deepEqual(
    parseExpenseDraft(JSON.stringify({ splitMode: "nope", participantIds: 5 })),
    blankExpenseFields,
  );
});

test("suggests past names by how often they were used", () => {
  const names = getExpenseNameSuggestions([
    "Taxi",
    "Groceries",
    "Rent",
    "groceries",
    " ",
  ]);

  assert.deepEqual(names, ["Groceries", "Taxi", "Rent"]);
  assert.deepEqual(matchExpenseNames(names, "r"), ["Groceries", "Rent"]);
  assert.deepEqual(matchExpenseNames(names, "rent"), []);
});
