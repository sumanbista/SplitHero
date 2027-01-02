import { z } from "zod";

import {
  calculateExpenseShares,
  ExpenseSplitError,
  type ExpenseSplitMode,
  type ParticipantSplitInput,
} from "./expense-split.ts";

// Exact amounts depend on each expense's total, so they can't be a default.
export const defaultSplitModes = [
  "equal",
  "percentage",
] as const satisfies readonly ExpenseSplitMode[];

const savedDefaultSplitSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("equal"),
    // null means everyone, including people who join later.
    memberIds: z.array(z.string()).min(1).nullable(),
  }),
  z.object({
    mode: z.literal("percentage"),
    shares: z
      .array(
        z.object({
          memberId: z.string(),
          basisPoints: z.number().int().min(0).max(10_000),
        }),
      )
      .min(1),
  }),
]);

export type SavedDefaultSplit = z.infer<typeof savedDefaultSplitSchema>;

export type StartingSplit = {
  splitMode: ExpenseSplitMode;
  participantIds: string[];
  participantValues: Record<string, string>;
};

/** Turns the submitted split into what is stored on the group. */
export function buildDefaultSplit(
  splitMode: string,
  participantIds: string[],
  participantInputs: ParticipantSplitInput[],
  activeMemberIds: string[],
): SavedDefaultSplit {
  if (splitMode !== "equal" && splitMode !== "percentage") {
    throw new ExpenseSplitError(
      "A default split can be equal or by percentage.",
    );
  }

  const selectedIds = new Set(participantIds);
  const orderedIds = activeMemberIds.filter((id) => selectedIds.has(id));

  if (
    selectedIds.size !== participantIds.length ||
    orderedIds.length !== selectedIds.size
  ) {
    throw new ExpenseSplitError("Select participants from this group.");
  }

  if (orderedIds.length === 0) {
    throw new ExpenseSplitError("Select at least one participant.");
  }

  if (splitMode === "equal") {
    return {
      mode: "equal",
      memberIds:
        orderedIds.length === activeMemberIds.length ? null : orderedIds,
    };
  }

  // A 10,000 cent expense validates the percentages with the same rules.
  const shares = calculateExpenseShares(
    10_000,
    orderedIds,
    "percentage",
    participantInputs,
  );

  return {
    mode: "percentage",
    shares: shares.map((share) => ({
      memberId: share.memberId,
      basisPoints: share.percentageBasisPoints as number,
    })),
  };
}

/**
 * Applies a stored default to the people who are in the group now. Returns null
 * when there is no usable default, so the form starts empty.
 */
export function resolveDefaultSplit(
  saved: unknown,
  activeMemberIds: string[],
): StartingSplit | null {
  const parsed = savedDefaultSplitSchema.safeParse(saved);

  if (!parsed.success) {
    return null;
  }

  const value = parsed.data;

  if (value.mode === "equal") {
    const savedIds = value.memberIds ? new Set(value.memberIds) : null;
    const participantIds = activeMemberIds.filter(
      (id) => savedIds === null || savedIds.has(id),
    );

    return participantIds.length === 0
      ? null
      : { splitMode: "equal", participantIds, participantValues: {} };
  }

  const basisPoints = new Map(
    value.shares.map((share) => [share.memberId, share.basisPoints]),
  );
  const participantIds = activeMemberIds.filter((id) => basisPoints.has(id));
  const total = participantIds.reduce(
    (sum, id) => sum + (basisPoints.get(id) ?? 0),
    0,
  );

  // If someone left, the remaining percentages no longer add up to 100%.
  if (participantIds.length !== basisPoints.size || total !== 10_000) {
    return null;
  }

  return {
    splitMode: "percentage",
    participantIds,
    participantValues: Object.fromEntries(
      participantIds.map((id) => [
        id,
        ((basisPoints.get(id) ?? 0) / 100).toFixed(2),
      ]),
    ),
  };
}
