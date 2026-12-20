import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const endpoint = await readFile(new URL("../endpoints/discover_POST.ts", import.meta.url), "utf8");

test("WHO source may use its official Stellis careers RSS host", () => {
  assert.match(endpoint, /sourceHome\.hostname\s*===\s*"www\.who\.int"\)\s*approvedFeedHosts\.add\("careers\.who\.int"\)/);
  assert.match(endpoint, /if\s*\(!approvedFeedHosts\.has\(new URL\(feedUrl\)\.hostname\)\)/);
});
