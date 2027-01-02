"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { CheckCircle2, Plus } from "lucide-react";

import { AmountField } from "@/components/expenses/amount-field";
import {
  ExpenseSplitFields,
} from "@/components/expenses/expense-split-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { addExpense } from "@/lib/actions/expenses";
import type { AddExpenseState } from "@/lib/actions/expenses";
import { resolveAmountInput } from "@/lib/expenses/amount-expression";
import {
  blankExpenseFields,
  clearExpenseDraft,
  getNextExpenseFields,
  keepActiveMembers,
  loadExpenseDraft,
  saveExpenseDraft,
  type ExpenseFormFields,
} from "@/lib/expenses/draft";
import { matchExpenseNames } from "@/lib/expenses/name-suggestions";

const initialAddExpenseState: AddExpenseState = {};

type Member = {
  id: string;
  name: string;
};

type ExpenseFormDialogProps = {
  shareToken: string;
  members: Member[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: (message: string) => void;
  title: string;
  description: string;
  /** Starting values for a new form, also restored after "add another". */
  initialValues?: Partial<ExpenseFormFields>;
  /** Keeps unsaved input on this device until it is saved or discarded. */
  keepDraft?: boolean;
  nameSuggestions?: string[];
  /** Something the person should know about the prefilled values. */
  notice?: string;
  trigger?: ReactElement;
};

export function ExpenseFormDialog({
  shareToken,
  members,
  open,
  onOpenChange,
  onAdded,
  title,
  description,
  initialValues,
  keepDraft = false,
  nameSuggestions = [],
  notice,
  trigger,
}: ExpenseFormDialogProps) {
  const memberIds = members.map((member) => member.id);
  const initial = keepActiveMembers(
    { ...blankExpenseFields, ...initialValues },
    memberIds,
  );
  const [edited, setEdited] = useState<ExpenseFormFields>();
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string>();
  const handledExpenseId = useRef<string | undefined>(undefined);
  const addAnother = useRef(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const addExpenseForGroup = addExpense.bind(null, shareToken);
  const [state, formAction, pending] = useActionState(
    addExpenseForGroup,
    initialAddExpenseState,
  );
  // Untouched forms follow the initial values, even if those arrive later.
  const fields = edited ?? initial;
  // Errors belong to the attempt that produced them, not to a fresh form.
  const errors = edited ? state.fieldErrors : undefined;
  const formError = edited ? state.formError : undefined;

  function update(patch: Partial<ExpenseFormFields>) {
    setSavedMessage(undefined);
    setEdited({ ...fields, ...patch });
  }

  useEffect(() => {
    // Nothing to store until the person changes something.
    if (!keepDraft || !edited) {
      return;
    }

    // Only typed text is worth bringing back after a reload.
    if (edited.title || edited.amount || edited.notes) {
      saveExpenseDraft(shareToken, edited);
    } else {
      clearExpenseDraft(shareToken);
    }
  }, [edited, keepDraft, shareToken]);

  useEffect(() => {
    if (!state.expenseId || handledExpenseId.current === state.expenseId) {
      return;
    }

    handledExpenseId.current = state.expenseId;
    const message = `${state.expenseTitle} was added.`;

    if (keepDraft) {
      clearExpenseDraft(shareToken);
    }

    setRestoredDraft(false);

    if (addAnother.current) {
      setEdited(getNextExpenseFields(fields, initial));
      setSavedMessage(message);
      titleRef.current?.focus();
      return;
    }

    setEdited(undefined);
    setSavedMessage(undefined);
    onOpenChange(false);
    onAdded(message);
    // Runs once per saved expense; the ref above guards against repeats.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.expenseId, state.expenseTitle]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Submitting by hand stops React from resetting the fields afterwards.
    event.preventDefault();
    const { submitter } = event.nativeEvent as SubmitEvent;
    addAnother.current = submitter?.dataset.addAnother === "true";
    const formData = new FormData(event.currentTarget);
    setSavedMessage(undefined);
    // Marks the form as touched so this attempt's errors are shown.
    setEdited(fields);
    startTransition(() => formAction(formData));
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen && keepDraft && !edited) {
      const draft = loadExpenseDraft(shareToken);

      if (draft) {
        setEdited(keepActiveMembers(draft, memberIds));
        setRestoredDraft(true);
      }
    }

    onOpenChange(nextOpen);
  }

  function discardDraft() {
    clearExpenseDraft(shareToken);
    setEdited(undefined);
    setRestoredDraft(false);
  }

  const payerItems = members.map((member) => ({
    label: member.name,
    value: member.id,
  }));
  const splitError =
    errors?.participantShares ?? errors?.splitMode ?? errors?.participantIds;
  const matchingNames = matchExpenseNames(nameSuggestions, fields.title);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger ? <DialogTrigger render={trigger} /> : null}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            {/* At the top, where focus returns after "add another". */}
            {savedMessage ? (
              <p
                role="status"
                className="flex items-center gap-2 text-sm font-medium text-success"
              >
                <CheckCircle2 className="size-4" />
                {savedMessage}
              </p>
            ) : null}

            {restoredDraft ? (
              <Alert>
                <AlertDescription className="flex items-center justify-between gap-3">
                  Your unsaved draft is back.
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={discardDraft}
                  >
                    Discard
                  </Button>
                </AlertDescription>
              </Alert>
            ) : null}

            {notice ? (
              <Alert>
                <AlertDescription>{notice}</AlertDescription>
              </Alert>
            ) : null}

            <Field data-invalid={Boolean(errors?.title)}>
              <FieldLabel htmlFor="expense-title">Expense title</FieldLabel>
              <Input
                ref={titleRef}
                id="expense-title"
                name="title"
                value={fields.title}
                onChange={(event) => update({ title: event.target.value })}
                placeholder="Dinner"
                maxLength={100}
                required
                autoComplete="off"
                autoFocus
                aria-invalid={Boolean(errors?.title)}
              />
              {matchingNames.length > 0 ? (
                <div
                  role="group"
                  aria-label="Names used before"
                  className="flex flex-wrap gap-1.5"
                >
                  {matchingNames.map((name) => (
                    <Button
                      key={name}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="max-w-full"
                      onClick={() => update({ title: name })}
                    >
                      <span className="truncate">{name}</span>
                    </Button>
                  ))}
                </div>
              ) : null}
              <FieldError>{errors?.title}</FieldError>
            </Field>

            <div className="grid items-start gap-5 sm:grid-cols-2">
              <AmountField
                id="expense-amount"
                value={fields.amount}
                error={errors?.amount}
                onChange={(amount) => update({ amount })}
              />

              <Field data-invalid={Boolean(errors?.paidByMemberId)}>
                <FieldLabel htmlFor="expense-payer">Paid by</FieldLabel>
                <Select
                  name="paidByMemberId"
                  items={payerItems}
                  value={fields.paidByMemberId || null}
                  onValueChange={(value) =>
                    update({ paidByMemberId: value ?? "" })
                  }
                  required
                >
                  <SelectTrigger
                    id="expense-payer"
                    className="h-12 w-full rounded-xl px-3.5"
                    aria-invalid={Boolean(errors?.paidByMemberId)}
                  >
                    <SelectValue placeholder="Select a payer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {payerItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldError>{errors?.paidByMemberId}</FieldError>
              </Field>
            </div>

            <ExpenseSplitFields
              amount={resolveAmountInput(fields.amount)}
              error={splitError}
              idPrefix="add-expense"
              members={members}
              participantIds={fields.participantIds}
              participantValues={fields.participantValues}
              splitMode={fields.splitMode}
              // The split fields change two of these at once, so merge onto
              // the latest state instead of this render's.
              onParticipantIdsChange={(participantIds) =>
                setEdited((current) => ({
                  ...(current ?? initial),
                  participantIds,
                }))
              }
              onParticipantValuesChange={(participantValues) =>
                setEdited((current) => ({
                  ...(current ?? initial),
                  participantValues,
                }))
              }
              onSplitModeChange={(splitMode) =>
                setEdited((current) => ({ ...(current ?? initial), splitMode }))
              }
            />

            <Field data-invalid={Boolean(errors?.expenseDate)}>
              <FieldLabel htmlFor="expense-date">
                Date <span className="text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Input
                id="expense-date"
                name="expenseDate"
                type="date"
                value={fields.expenseDate}
                onChange={(event) =>
                  update({ expenseDate: event.target.value })
                }
                aria-invalid={Boolean(errors?.expenseDate)}
              />
              <FieldError>{errors?.expenseDate}</FieldError>
            </Field>

            <Field data-invalid={Boolean(errors?.notes)}>
              <FieldLabel htmlFor="expense-notes">
                Notes <span className="text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Textarea
                id="expense-notes"
                name="notes"
                value={fields.notes}
                onChange={(event) => update({ notes: event.target.value })}
                placeholder="Add a helpful detail"
                maxLength={1000}
                aria-invalid={Boolean(errors?.notes)}
              />
              <FieldError>{errors?.notes}</FieldError>
            </Field>

            {formError ? (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            <DialogFooter>
              <Button
                type="submit"
                variant="outline"
                data-add-another="true"
                disabled={pending}
              >
                Save and add another
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Adding expense…" : "Add expense"}
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type AddExpenseDialogProps = {
  shareToken: string;
  members: Member[];
  initialValues?: Partial<ExpenseFormFields>;
  nameSuggestions?: string[];
};

export function AddExpenseDialog({
  shareToken,
  members,
  initialValues,
  nameSuggestions,
}: AddExpenseDialogProps) {
  const [open, setOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string>();

  useEffect(() => {
    if (!successMessage) {
      return;
    }

    const timeout = window.setTimeout(() => setSuccessMessage(undefined), 4000);
    return () => window.clearTimeout(timeout);
  }, [successMessage]);

  return (
    <div className="flex flex-col items-stretch gap-3 sm:items-end">
      <ExpenseFormDialog
        shareToken={shareToken}
        members={members}
        open={open}
        onOpenChange={setOpen}
        onAdded={setSuccessMessage}
        title="Add an expense"
        description="Record who paid and who shared this expense."
        initialValues={initialValues}
        nameSuggestions={nameSuggestions}
        keepDraft
        trigger={
          <Button
            size="lg"
            disabled={members.length === 0}
            title={members.length === 0 ? "Add a member first" : undefined}
          >
            <Plus data-icon="inline-start" />
            Add expense
          </Button>
        }
      />
      {successMessage ? (
        <p
          role="status"
          className="flex items-center gap-2 text-sm font-medium text-success"
        >
          <CheckCircle2 className="size-4" />
          {successMessage}
        </p>
      ) : null}
    </div>
  );
}
