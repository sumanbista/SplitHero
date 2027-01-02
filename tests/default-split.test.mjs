import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  buildDefaultSplit,
  resolveDefaultSplit,
} from "../src/lib/calculations/default-split.ts";

const members = ["ana", "ben", "cal"];

test("an equal split between everyone includes people who join later", () => {
  const saved = buildDefaultSplit("equal", ["cal", "ana", "ben"], [], members);

  assert.deepEqual(saved, { mode: "equal", memberIds: null });
  assert.deepEqual(resolveDefaultSplit(saved, [...members, "dee"]), {
    splitMode: "equal",
    participantIds: ["ana", "ben", "cal", "dee"],
    participantValues: {},
  });
});

test("an equal split between some people drops those who left", () => {
  const saved = buildDefaultSplit("equal", ["cal", "ana"], [], members);

  assert.deepEqual(saved, { mode: "equal", memberIds: ["ana", "cal"] });
  assert.deepEqual(
    resolveDefaultSplit(saved, ["ben", "cal", "dee"]).participantIds,
    ["cal"],
  );
  assert.equal(resolveDefaultSplit(saved, ["ben"]), null);
});

test("percentages are stored in basis points and restored as entered", () => {
  const saved = buildDefaultSplit(
    "percentage",
    ["ana", "ben"],
    [
      { memberId: "ana", value: "60" },
      { memberId: "ben", value: "40" },
    ],
    members,
  );

  assert.deepEqual(saved, {
    mode: "percentage",
    shares: [
      { memberId: "ana", basisPoints: 6000 },
      { memberId: "ben", basisPoints: 4000 },
    ],
  });
  assert.deepEqual(resolveDefaultSplit(saved, members), {
    splitMode: "percentage",
    participantIds: ["ana", "ben"],
    participantValues: { ana: "60.00", ben: "40.00" },
  });
  // Ben left, so the rest no longer adds up to 100%.
  assert.equal(resolveDefaultSplit(saved, ["ana", "cal"]), null);
});

test("invalid defaults are rejected", () => {
  const build = (mode, ids, values = []) => () =>
    buildDefaultSplit(mode, ids, values, members);

  assert.throws(build("exact", ["ana"]), /equal or by percentage/);
  assert.throws(build("equal", []), /at least one/);
  assert.throws(build("equal", ["ana", "ana"]), /from this group/);
  assert.throws(build("equal", ["zed"]), /from this group/);
  assert.throws(
    build("percentage", ["ana"], [{ memberId: "ana", value: "99" }]),
    /add up to 100%/,
  );
});

test("missing or malformed stored values are ignored", () => {
  for (const stored of [
    null,
    undefined,
    {},
    { mode: "exact" },
    { mode: "equal", memberIds: [] },
  ]) {
    assert.equal(resolveDefaultSplit(stored, members), null);
  }
});

test("saving a default split checks permission and rate limit first", async () => {
  const action = await readFile(
    new URL("../src/lib/actions/default-split.ts", import.meta.url),
    "utf8",
  );
  const write = action.indexOf('.update({ default_split');

  assert.ok(action.indexOf("canContribute") < write);
  assert.ok(action.indexOf("enforceRateLimit({") < write);
});
