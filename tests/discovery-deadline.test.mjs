import test from "node:test";
import assert from "node:assert/strict";
import { isPastDeadlineDay } from "../helpers/discoveryDeadline.ts";

test("isPastDeadlineDay skips dates before today", () => {
  assert.equal(isPastDeadlineDay("2026-12-18T23:59:59.000Z", new Date("2026-12-19T09:00:00.000Z")), true);
});

test("isPastDeadlineDay keeps today's deadline available through its calendar day", () => {
  assert.equal(isPastDeadlineDay("2026-12-19T00:00:00.000Z", new Date("2026-12-19T20:00:00.000Z")), false);
});

test("isPastDeadlineDay keeps future, missing and invalid dates", () => {
  const now = new Date("2026-12-19T09:00:00.000Z");
  assert.equal(isPastDeadlineDay("2026-12-20T00:00:00.000Z", now), false);
  assert.equal(isPastDeadlineDay(null, now), false);
  assert.equal(isPastDeadlineDay("not-a-date", now), false);
});
