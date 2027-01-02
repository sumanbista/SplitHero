import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getServerSupabaseEnv } from "@/lib/supabase/server-config";

export function createAdminClient(headers?: Record<string, string>) {
  const { url, serviceRoleKey } = getServerSupabaseEnv();

  return createClient(url, serviceRoleKey, {
    global: { headers },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
