import test from "node:test";
import assert from "node:assert/strict";
import { onRequestPost as discover } from "../functions/_api/discover.ts";
import { onRequestPost as enrich } from "../functions/_api/enrich.ts";

const validId = "123e4567-e89b-42d3-a456-426614174000";

for (const [name, handler, payload] of [
  ["discovery", discover, { sourceId: validId }],
  ["enrichment", enrich, { opportunityId: validId }],
]) {
  test(`Cloudflare Pages ${name} endpoint rejects anonymous requests before upstream access`, async () => {
    const response = await handler({
      request: new Request(`https://preview.example/_api/${name === "discovery" ? "discover" : "enrich"}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      }),
    });

    assert.equal(response.status, 401);
    assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.match(await response.text(), /Sign in|Administrator sign-in required/i);
  });

  test(`Cloudflare Pages ${name} endpoint applies security headers to invalid input`, async () => {
    const response = await handler({
      request: new Request("https://preview.example/_api/invalid", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ unexpected: true }),
      }),
    });

    assert.equal(response.status, 400);
    assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
  });
}
