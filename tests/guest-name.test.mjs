import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  cleanGuestName,
  GUEST_NAME_HEADER,
  guestNameHeaders,
} from "../src/lib/groups/guest-name.ts";

test("cleans a typed guest name", () => {
  assert.equal(cleanGuestName("  Sam\n\u202E  Lee "), "Sam Lee");
  assert.equal(cleanGuestName(undefined), "");
  assert.equal(Array.from(cleanGuestName("é".repeat(60))).length, 40);
});

test("sends non-ASCII names safely and nothing when skipped", () => {
  const encoded = guestNameHeaders("José 😀")[GUEST_NAME_HEADER];

  assert.match(encoded, /^[A-Za-z0-9+/=]+$/);
  assert.equal(Buffer.from(encoded, "base64").toString("utf8"), "José 😀");
  assert.deepEqual(guestNameHeaders("   "), {});
});

test("the database reads the same header only for guests", async () => {
  const sql = await readFile(
    new URL(
      "../supabase/migrations/16_add_guest_activity_names.sql",
      import.meta.url,
    ),
    "utf8",
  );

  assert.match(sql, new RegExp(`->> '${GUEST_NAME_HEADER}'`));
  assert.ok(
    sql.indexOf("if p_actor_user_id is null then") <
      sql.indexOf("request.headers"),
  );
});
