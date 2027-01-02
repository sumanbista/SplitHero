import "server-only";

import { cookies } from "next/headers";

import { GUEST_NAME_COOKIE, guestNameHeaders } from "@/lib/groups/guest-name";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Admin client for changes that write to the activity log. It passes a guest's
 * self-entered name to the database, which ignores it for signed-in users.
 */
export async function createActivityClient() {
  const cookieStore = await cookies();

  return createAdminClient(
    guestNameHeaders(cookieStore.get(GUEST_NAME_COOKIE)?.value),
  );
}
