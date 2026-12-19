import test from "node:test";
import assert from "node:assert/strict";
import { runVercelWebHandler } from "../helpers/vercelHandler.ts";

function responseSink() {
  return {
    statusCode: 0,
    headers: {},
    body: undefined,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(body) { this.body = body; },
  };
}

test("rejects methods other than POST", async () => {
  const req = { method: "GET", headers: {}, async *[Symbol.asyncIterator]() {} };
  const res = responseSink();
  await runVercelWebHandler(req, res, async () => new Response("unexpected"));
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, "POST");
});

test("rejects an oversized declared content length before reading", async () => {
  let read = false;
  const req = {
    method: "POST",
    headers: { "content-length": "1048577" },
    async *[Symbol.asyncIterator]() { read = true; },
  };
  const res = responseSink();
  await runVercelWebHandler(req, res, async () => new Response("unexpected"));
  assert.equal(res.statusCode, 413);
  assert.equal(read, false);
});

test("rejects a streamed body that exceeds the limit", async () => {
  let resumed = false;
  const req = {
    method: "POST",
    headers: {},
    resume() { resumed = true; },
    async *[Symbol.asyncIterator]() {
      yield new Uint8Array(600_000);
      yield new Uint8Array(500_000);
    },
  };
  const res = responseSink();
  await runVercelWebHandler(req, res, async () => new Response("unexpected"));
  assert.equal(res.statusCode, 413);
  assert.equal(resumed, true);
});

test("passes an allowed request to the API handler and returns its response", async () => {
  const req = {
    method: "POST",
    url: "/_api/discover",
    headers: { host: "oportia.example", "content-type": "application/json" },
    async *[Symbol.asyncIterator]() { yield Buffer.from('{"sourceId":"abc"}'); },
  };
  const res = responseSink();
  await runVercelWebHandler(req, res, async request => {
    assert.equal(request.method, "POST");
    assert.equal(new URL(request.url).pathname, "/_api/discover");
    assert.equal(await request.text(), '{"sourceId":"abc"}');
    return new Response("accepted", { status: 202, headers: { "content-type": "text/plain" } });
  });
  assert.equal(res.statusCode, 202);
  assert.equal(new TextDecoder().decode(res.body), "accepted");
  assert.equal(res.headers["content-type"], "text/plain");
});

import { safePublicHttpsUrl } from "../helpers/safeUrl.ts";

test("accepts public HTTPS hostnames and normalizes host case", () => {
  const result = safePublicHttpsUrl("https://WWW.Example.org/opportunities");
  assert.ok(result instanceof URL);
  assert.equal(result.hostname, "www.example.org");
});

test("rejects non-HTTPS, credentialed, malformed and overlong URLs", () => {
  for (const value of [
    "http://example.org/feed",
    "javascript:alert(1)",
    "https://user:pass@example.org/feed",
    "not a url",
    "https://" + "a".repeat(2050) + ".org",
  ]) assert.equal(safePublicHttpsUrl(value), null, value.slice(0, 80));
});

test("rejects local, internal and IP-literal destinations", () => {
  for (const value of [
    "https://localhost/feed",
    "https://service.local/feed",
    "https://metadata.internal/feed",
    "https://printer.lan/feed",
    "https://127.0.0.1/feed",
    "https://192.168.1.10/feed",
    "https://[::1]/feed",
    "https://10.0.0.1/feed",
    "https://intranet/feed",
  ]) assert.equal(safePublicHttpsUrl(value), null, value);
});

test("accepts a trailing-dot public hostname without changing its URL", () => {
  const result = safePublicHttpsUrl("https://example.org./feed");
  assert.ok(result instanceof URL);
  assert.equal(result.hostname, "example.org.");
});

test("rejects alternate numeric and encoded loopback address forms", () => {
  for (const value of [
    "https://127.1/feed",
    "https://2130706433/feed",
    "https://0x7f000001/feed",
    "https://0177.0.0.1/feed",
    "https://[::ffff:127.0.0.1]/feed",
    "https://169.254.169.254/latest/meta-data/",
    "https://172.16.0.1/feed",
    "https://192.0.2.1/feed",
  ]) assert.equal(safePublicHttpsUrl(value), null, value);
});

test("rejects reserved and single-label hostnames", () => {
  for (const value of [
    "https://localhost./feed",
    "https://service.localhost/feed",
    "https://host.internal/feed",
    "https://example.test/feed",
    "https://metadata/feed",
  ]) assert.equal(safePublicHttpsUrl(value), null, value);
});

import { secureApiResponse } from "../helpers/secureApiResponse.ts";

test("applies private no-store security headers without changing API payloads", async () => {
  const original = new Response("private result", {
    status: 202,
    headers: { "content-type": "text/plain", "x-request-id": "req-123" },
  });
  const secured = secureApiResponse(original);
  assert.equal(secured.status, 202);
  assert.equal(await secured.text(), "private result");
  assert.equal(secured.headers.get("content-type"), "text/plain");
  assert.equal(secured.headers.get("x-request-id"), "req-123");
  assert.equal(secured.headers.get("cache-control"), "no-store, max-age=0");
  assert.equal(secured.headers.get("pragma"), "no-cache");
  assert.equal(secured.headers.get("x-content-type-options"), "nosniff");
  assert.equal(secured.headers.get("x-frame-options"), "DENY");
  assert.equal(secured.headers.get("referrer-policy"), "no-referrer");
  assert.equal(secured.headers.get("cross-origin-resource-policy"), "same-origin");
});

test("Vercel adapter marks authenticated API responses as non-cacheable", async () => {
  const req = {
    method: "POST",
    url: "/_api/discover",
    headers: { host: "oportia.example", "content-type": "application/json" },
    async *[Symbol.asyncIterator]() { yield Buffer.from("{}"); },
  };
  const res = responseSink();
  await runVercelWebHandler(req, res, async () =>
    new Response('{"ok":true}', { status: 200, headers: { "content-type": "application/json" } })
  );
  assert.equal(res.headers["cache-control"], "no-store, max-age=0");
  assert.equal(res.headers["x-content-type-options"], "nosniff");
});

import { readLimitedRequestText, RequestBodyTooLargeError } from "../helpers/readLimitedRequestText.ts";

test("reads bounded request text and preserves Unicode", async () => {
  const request = new Request("https://oportia.example/_api/discover", {
    method: "POST",
    body: JSON.stringify({ message: "Opportunity — scholarship 🌍" }),
  });
  assert.equal(await readLimitedRequestText(request), JSON.stringify({ message: "Opportunity — scholarship 🌍" }));
});

test("rejects chunked request bodies over the byte ceiling", async () => {
  const request = new Request("https://oportia.example/_api/discover", {
    method: "POST",
    body: "x".repeat(1_048_577),
  });
  await assert.rejects(
    readLimitedRequestText(request),
    error => error instanceof RequestBodyTooLargeError && error.name === "RequestBodyTooLargeError",
  );
});

test("rejects a declared oversized request before consuming its body", async () => {
  const request = new Request("https://oportia.example/_api/discover", {
    method: "POST",
    headers: { "content-length": "1048577" },
    body: "{}",
  });
  await assert.rejects(readLimitedRequestText(request), RequestBodyTooLargeError);
});
