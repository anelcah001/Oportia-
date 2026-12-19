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
