import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { formatGroupActivityEvent } from "../src/lib/group-activity.ts";

const migration = await readFile(
  new URL("../supabase/migrations/17_add_invitation_revocation.sql", import.meta.url),
  "utf8",
);

test("only the owner can revoke a pending invitation, through the server", () => {
  assert.match(migration, /created_by_user_id is distinct from p_actor_user_id/i);
  assert.match(migration, /where id = p_invitation_id and group_id = p_group_id\s+for update/i);
  assert.match(migration, /v_invitation\.status <> 'pending'/i);
  assert.match(migration, /set status = 'revoked', responded_at = now\(\)/i);
  assert.match(migration, /revoke all on function public\.revoke_group_invitation_with_activity[\s\S]*?from public, anon, authenticated/i);
  assert.match(migration, /grant execute on function public\.revoke_group_invitation_with_activity[\s\S]*?to service_role/i);
});

test("formats a canceled invitation without exposing the email", () => {
  const base = { id: "1", actorName: "Suman", eventType: "invitation.revoked", createdAt: "2027-01-02T00:00:00.000Z" };

  assert.equal(
    formatGroupActivityEvent({ ...base, metadata: { role: "member" } }).summary,
    "Suman canceled a pending invitation.",
  );
  assert.equal(
    formatGroupActivityEvent({ ...base, metadata: { role: "member", linkedMemberName: "Sam" } }).summary,
    "Suman canceled the invitation to connect with Sam.",
  );
});
