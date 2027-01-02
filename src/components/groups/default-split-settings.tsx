"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { ExpenseSplitFields } from "@/components/expenses/expense-split-fields";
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
  updateDefaultSplit,
  type DefaultSplitState,
} from "@/lib/actions/default-split";
import {
  defaultSplitModes,
  type StartingSplit,
} from "@/lib/calculations/default-split";
import type { ExpenseSplitMode } from "@/lib/calculations/expense-split";

const initialState: DefaultSplitState = {};

type Member = { id: string; name: string };

function describeDefaultSplit(
  defaultSplit: StartingSplit | null,
  hasSavedSplit: boolean,
  members: Member[],
) {
  if (!defaultSplit) {
    return hasSavedSplit
      ? "The saved split no longer matches the people in this group, so new expenses start empty. Save a new one."
      : "No default yet. New expenses start with nobody selected.";
  }

  const selected = members.filter((member) =>
    defaultSplit.participantIds.includes(member.id),
  );

  if (defaultSplit.splitMode === "percentage") {
    return `By percentage: ${selected
      .map(
        (member) =>
          `${member.name} ${Number(defaultSplit.participantValues[member.id])}%`,
      )
      .join(", ")}.`;
  }

  return selected.length === members.length
    ? "Equal between everyone."
    : `Equal between ${selected.map((member) => member.name).join(", ")}.`;
}

// The editor is a dialog on purpose. An always-visible form here could stay on
// "Saving…" for signed-out visitors after the server had already answered.
export function DefaultSplitSettings({
  shareToken,
  members,
  defaultSplit,
  hasSavedSplit,
}: {
  shareToken: string;
  members: Member[];
  defaultSplit: StartingSplit | null;
  hasSavedSplit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string>();
  const [splitMode, setSplitMode] = useState<ExpenseSplitMode>("equal");
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [participantValues, setParticipantValues] = useState<
    Record<string, string>
  >({});
  const action = updateDefaultSplit.bind(null, shareToken);
  const [state, formAction, pending] = useActionState(action, initialState);

  const handledState = useRef(initialState);

  useEffect(() => {
    if (!state.successMessage || handledState.current === state) {
      return;
    }

    handledState.current = state;
    setOpen(false);
    setSuccessMessage(state.successMessage);

    const timeout = window.setTimeout(() => setSuccessMessage(undefined), 4000);
    return () => window.clearTimeout(timeout);
  }, [state]);

  function changeOpen(nextOpen: boolean) {
    // Each time it opens, start from what is saved now.
    if (nextOpen) {
      setSplitMode(defaultSplit?.splitMode ?? "equal");
      setParticipantIds(
        defaultSplit?.participantIds ?? members.map((member) => member.id),
      );
      setParticipantValues(defaultSplit?.participantValues ?? {});
    }

    setOpen(nextOpen);
  }

  if (members.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Add a member before saving a default split.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {describeDefaultSplit(defaultSplit, hasSavedSplit, members)}
      </p>
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogTrigger render={<Button variant="outline" />}>
          {hasSavedSplit ? "Change default split" : "Set default split"}
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Default split</DialogTitle>
            <DialogDescription>
              New expenses start with this split, and you can still change each
              one. If it’s equal between everyone, people who join later are
              included.
            </DialogDescription>
          </DialogHeader>
          <form action={formAction} className="flex flex-col gap-4">
            <ExpenseSplitFields
              amount=""
              idPrefix="default-split"
              modes={defaultSplitModes}
              members={members}
              participantIds={participantIds}
              participantValues={participantValues}
              splitMode={splitMode}
              onParticipantIdsChange={setParticipantIds}
              onParticipantValuesChange={setParticipantValues}
              onSplitModeChange={setSplitMode}
            />
            {state.formError ? (
              <Alert variant="destructive">
                <AlertDescription>{state.formError}</AlertDescription>
              </Alert>
            ) : null}
            <DialogFooter>
              {hasSavedSplit ? (
                <Button
                  type="submit"
                  name="intent"
                  value="remove"
                  variant="ghost"
                  formNoValidate
                  disabled={pending}
                >
                  Remove default
                </Button>
              ) : null}
              <Button type="submit" name="intent" value="save" disabled={pending}>
                {pending ? "Saving…" : "Save default split"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {successMessage ? (
        <p role="status" className="text-sm font-medium text-success">
          {successMessage}
        </p>
      ) : null}
    </div>
  );
}
