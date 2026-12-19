import test from "node:test";
import assert from "node:assert/strict";
import { readLimitedRequestText, RequestBodyTooLargeError } from "../helpers/readLimitedRequestText.ts";

test("readLimitedRequestText reads a request within its byte limit", async () => {
  const request = new Request("https://oportia.test/_api/discover", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sourceId: "source-1" }),
  });
  assert.equal(await readLimitedRequestText(request, 128), '{"sourceId":"source-1"}');
});

test("readLimitedRequestText rejects a declared oversized body before reading it", async () => {
  const request = new Request("https://oportia.test/_api/discover", {
    method: "POST",
    headers: { "content-length": "129" },
    body: "x",
  });
  await assert.rejects(readLimitedRequestText(request, 128), RequestBodyTooLargeError);
});

test("readLimitedRequestText enforces the byte limit on streamed bodies", async () => {
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("12345678"));
      controller.enqueue(new TextEncoder().encode("abcdefgh"));
      controller.close();
    },
  });
  const request = new Request("https://oportia.test/_api/discover", {
    method: "POST",
    body,
    duplex: "half",
  });
  await assert.rejects(readLimitedRequestText(request, 12), RequestBodyTooLargeError);
});

test("readLimitedRequestText returns an empty string for a bodyless request", async () => {
  const request = new Request("https://oportia.test/_api/discover", { method: "POST" });
  assert.equal(await readLimitedRequestText(request, 12), "");
});
