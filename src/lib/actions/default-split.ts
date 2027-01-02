"use server";

import "server-only";

import { revalidatePath } from "next/cache";

import {
  buildDefaultSplit,
  type SavedDefaultSplit,
} from "@/lib/calculations/default-split";
import { ExpenseSplitError } from "@/lib/calculations/expense-split";
import { getGroupAccess } from "@/lib/groups/access";
import { writeSecurityAuditEvent } from "@/lib/security/audit";
import {
  enforceRateLimit,
  getRateLimitMessage,
  isRateLimitError,
} from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { memberGroupTokenSchema } from "@/lib/validations/member";

export type DefaultSplitState = {
  formError?: string;
  successMessage?: string;
};

const saveError = "We couldn’t save the default split. Please try again.";

export async function updateDefaultSplit(
  shareToken: string,
  _previousState: DefaultSplitState,
  formData: FormData,
): Promise<DefaultSplitState> {
  if (!memberGroupTokenSchema.safeParse(shareToken).success) {
    return { formError: "This group is no longer available." };
  }

  const remove = formData.get("intent") === "remove";

  try {
    const access = await getGroupAccess(shareToken);

    if (!access) {
      return { formError: "This group is no longer available." };
    }

    // Anyone who can add expenses can set what new expenses start from.
    if (!access.permissions.canContribute) {
      await writeSecurityAuditEvent({
        eventType: "group.default_split.update",
        outcome: "denied",
        actorUserId: access.user?.id,
        groupId: access.group.id,
      });
      return {
        formError: "You don’t have permission to change the default split.",
      };
    }

    await enforceRateLimit({
      action: "group.settings.update",
      userId: access.user?.id,
      scope: access.group.id,
    });

    const supabase = createAdminClient();
    let defaultSplit: SavedDefaultSplit | null = null;

    if (!remove) {
      const { data: members, error: membersError } = await supabase
        .from("members")
        .select("id")
        .eq("group_id", access.group.id)
        .eq("is_active", true)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });

      if (membersError) {
        return { formError: saveError };
      }

      const participantIds = formData.getAll("participantIds").map(String);

      defaultSplit = buildDefaultSplit(
        String(formData.get("splitMode") ?? ""),
        participantIds,
        participantIds.map((memberId) => ({
          memberId,
          value: String(formData.get(`participantShare-${memberId}`) ?? ""),
        })),
        members.map((member) => member.id),
      );
    }

    const { error } = await supabase
      .from("groups")
      .update({ default_split: defaultSplit })
      .eq("id", access.group.id)
      .is("archived_at", null);

    if (error) {
      return { formError: saveError };
    }

    await writeSecurityAuditEvent({
      eventType: "group.default_split.update",
      outcome: "allowed",
      actorUserId: access.user?.id,
      groupId: access.group.id,
    });
    revalidatePath(`/groups/${shareToken}`);

    return {
      successMessage: remove
        ? "Default split removed."
        : "Default split saved.",
    };
  } catch (error) {
    if (error instanceof ExpenseSplitError) {
      return { formError: error.message };
    }

    if (isRateLimitError(error)) {
      return { formError: getRateLimitMessage(error) };
    }

    return { formError: saveError };
  }
}
