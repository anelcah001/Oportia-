import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const [manifest, worker, entry] = await Promise.all([
  readFile(new URL("../public/manifest.json", import.meta.url), "utf8"),
  readFile(new URL("../public/service-worker.js", import.meta.url), "utf8"),
  readFile(new URL("../src/main.tsx", import.meta.url), "utf8")
]);

test("PWA manifest declares the actual SVG icon media type", () => {
  const parsed = JSON.parse(manifest);
  assert.ok(parsed.icons.some((icon) => icon.src === "/icon.svg" && icon.type === "image/svg+xml"));
});

test("production app registers the service worker", () => {
  assert.match(entry, /navigator\.serviceWorker\.register/);
  assert.match(entry, /import\.meta\.env\.PROD/);
});

test("service worker never caches Supabase auth or data API requests", () => {
  assert.match(worker, /url\.pathname\.startsWith\("\/rest\/"\)/);
  assert.match(worker, /url\.pathname\.startsWith\("\/auth\/"\)/);
  assert.match(worker, /url\.pathname\.startsWith\("\/functions\/"\)/);
});
