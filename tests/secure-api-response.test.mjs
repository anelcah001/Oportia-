import test from "node:test";
import assert from "node:assert/strict";
import { secureApiResponse } from "../helpers/secureApiResponse.ts";

test("secureApiResponse applies non-cacheable security headers", async () => {
  const response = secureApiResponse(new Response("private result", {
    status: 403,
    headers: { "content-type": "text/plain", "cache-control": "public, max-age=3600" },
  }));

  assert.equal(response.status, 403);
  assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
  assert.equal(response.headers.get("pragma"), "no-cache");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("cross-origin-resource-policy"), "same-origin");
  assert.equal(await response.text(), "private result");
});

test("secureApiResponse preserves the original content type", () => {
  const response = secureApiResponse(new Response("{}", {
    headers: { "content-type": "application/json" },
  }));
  assert.equal(response.headers.get("content-type"), "application/json");
});
