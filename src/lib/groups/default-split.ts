import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Returns the stored default, null when none is saved, or undefined when it
 * can't be read (for example before migration 15 is applied). It is read on its
 * own so that a failure never stops the group page from loading.
 */
export async function getSavedDefaultSplit(
  groupId: string,
): Promise<unknown> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("groups")
    .select("default_split")
    .eq("id", groupId)
    .maybeSingle();

  if (error || !data) {
    return undefined;
  }

  return data.default_split;
}
