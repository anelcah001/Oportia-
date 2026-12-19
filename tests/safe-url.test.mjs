import test from "node:test";
import assert from "node:assert/strict";
import { safePublicHttpsUrl } from "../helpers/safeUrl.ts";

test("safePublicHttpsUrl accepts public HTTPS URLs on the standard port", () => {
  assert.equal(safePublicHttpsUrl("https://careers.example.org/jobs")?.hostname, "careers.example.org");
  assert.equal(safePublicHttpsUrl("https://careers.example.org:443/jobs")?.hostname, "careers.example.org");
});

test("safePublicHttpsUrl rejects non-HTTPS protocols and credentials", () => {
  assert.equal(safePublicHttpsUrl("http://careers.example.org/jobs"), null);
  assert.equal(safePublicHttpsUrl("https://user:pass@careers.example.org/jobs"), null);
});

test("safePublicHttpsUrl rejects non-standard ports", () => {
  assert.equal(safePublicHttpsUrl("https://careers.example.org:8443/jobs"), null);
  assert.equal(safePublicHttpsUrl("https://careers.example.org:8080/feed"), null);
});

test("safePublicHttpsUrl rejects local names and IP literals", () => {
  for (const value of [
    "https://localhost/feed",
    "https://localhost./feed",
    "https://router.lan/feed",
    "https://printer.home/feed",
    "https://127.0.0.1/feed",
    "https://[::1]/feed",
    "https://2130706433/feed",
    "https://0x7f000001/feed",
    "https://0177.0.0.1/feed",
    "https://127.1/feed",
  ]) assert.equal(safePublicHttpsUrl(value), null, value);
});

test("safePublicHttpsUrl rejects overlong URLs", () => {
  assert.equal(safePublicHttpsUrl("https://" + "a".repeat(2050) + ".org/feed"), null);
});
