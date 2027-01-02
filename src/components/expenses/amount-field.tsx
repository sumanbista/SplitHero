"use client";

import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  evaluateAmountExpression,
  isAmountExpression,
  resolveAmountInput,
} from "@/lib/expenses/amount-expression";
import { formatCurrencyFromCents } from "@/lib/utils/currency";

// Phone number pads have no operator keys, so offer them as buttons.
const operators = [
  { symbol: "+", label: "Add" },
  { symbol: "−", label: "Subtract" },
  { symbol: "×", label: "Multiply" },
  { symbol: "÷", label: "Divide" },
];

type AmountFieldProps = {
  id: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

export function AmountField({ id, value, error, onChange }: AmountFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isSum = isAmountExpression(value);
  const cents = isSum ? evaluateAmountExpression(value) : null;

  return (
    <Field data-invalid={Boolean(error)} className="group/amount">
      <FieldLabel htmlFor={id}>Amount</FieldLabel>
      <Input
        ref={inputRef}
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        inputMode="decimal"
        placeholder="90.00"
        required
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={isSum ? `${id}-total` : undefined}
      />
      <input type="hidden" name="amount" value={resolveAmountInput(value)} />
      {isSum ? (
        <p
          id={`${id}-total`}
          aria-live="polite"
          className="text-sm text-muted-foreground tabular-nums"
        >
          {cents === null
            ? "Finish the sum to see the total."
            : `= ${formatCurrencyFromCents(cents)}`}
        </p>
      ) : null}
      <FieldError>{error}</FieldError>
      {/* Hidden but still taking up space: if the row collapsed on blur, the
          dialog would move under the pointer and swallow the next click. */}
      <div className="invisible flex gap-1.5 group-focus-within/amount:visible">
        {operators.map(({ symbol, label }) => (
          <Button
            key={symbol}
            type="button"
            variant="outline"
            size="sm"
            className="flex-1"
            aria-label={label}
            // Keeps focus (and the phone keyboard) on the amount.
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange(`${value}${symbol}`);
              inputRef.current?.focus();
            }}
          >
            {symbol}
          </Button>
        ))}
      </div>
    </Field>
  );
}
