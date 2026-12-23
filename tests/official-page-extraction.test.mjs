import test from "node:test";
import assert from "node:assert/strict";
import { isJavaScriptApplicationShell } from "../helpers/officialPageExtraction.ts";

test("detects an empty Angular application shell instead of treating it as job content", () => {
  assert.equal(
    isJavaScriptApplicationShell("<main><b>Welcome</b><p>This is the main content.</p><app-root></app-root></main>"),
    true
  );
});

test("does not classify a server-rendered job page as an empty application shell", () => {
  assert.equal(
    isJavaScriptApplicationShell("<main><article><h1>Programme Officer</h1><p>Education and experience</p></article></main>"),
    false
  );
});

test("does not classify ordinary HTML pages as application shells", () => {
  assert.equal(isJavaScriptApplicationShell("<html><body><h1>Opportunity</h1></body></html>"), false);
});
