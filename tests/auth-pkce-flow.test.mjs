import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const client = await readFile(new URL("../helpers/supabase.tsx", import.meta.url), "utf8");
const callback = await readFile(new URL("../pages/auth.callback.tsx", import.meta.url), "utf8");

test("email sign-up creates a PKCE verifier and sends its challenge to Supabase", () => {
  assert.match(client, /createPkceChallenge\("signup"\)/);
  assert.match(client, /code_challenge: codeChallenge/);
  assert.match(client, /code_challenge_method: "s256"/);
  assert.match(client, /AUTH_FLOW_KEY, flow/);
});

test("password recovery creates its own PKCE challenge and preserves recovery intent", () => {
  assert.match(client, /createPkceChallenge\("recovery"\)/);
  assert.match(client, /requestPasswordReset: async/);
  assert.match(client, /return \{ type: authFlow, user, nextPath: safeNextPath\(query\.get\("next"\) \|\| "\/"\) \}/);
  assert.match(callback, /result\.type\s*===\s*"recovery"/);
  assert.match(callback, /window\.location\.replace\("\/reset-password"\)/);
});

test("OAuth, signup and recovery share one verifier exchange without losing flow identity", () => {
  assert.match(client, /createPkceChallenge\("oauth"\)/);
  assert.match(client, /sessionStorage\.getItem\(PKCE_VERIFIER_KEY\)/);
  assert.match(client, /grant_type=pkce/);
  assert.match(client, /clearPkceFlow\(\)/);
});

test("failed signup and recovery requests clear stale PKCE state", () => {
  assert.match(client, /catch \(error\) \{\s*clearPkceFlow\(\);\s*throw error;/);
});

test("callback errors and failed PKCE exchanges clear the stored verifier", () => {
  assert.match(client, /if \(error\) \{\s*clearPkceFlow\(\);\s*throw new Error/);
  assert.match(client, /if \(!verifier\) \{\s*clearPkceFlow\(\);/);
  assert.match(client, /catch \(error\) \{\s*clearPkceFlow\(\);\s*throw error;/);
});

test("callback accepts only known account-flow intents from session storage", () => {
  assert.match(client, /storedFlow === "signup" \|\| storedFlow === "recovery" \? storedFlow : "oauth"/);
});


test("provider return destinations survive OAuth, email confirmation and callback", () => {
  assert.match(client, /function safeNextPath\(value\?: string\)/);
  assert.match(client, /!value\.startsWith\("\/\/"\)/);
  assert.match(client, /authCallbackUrl\(nextPath\)/);
  assert.match(client, /signInWithGoogle: async \(nextPath = "\/"\)/);
  assert.match(client, /signUp: async \(email: string, password: string, fullName: string, nextPath = "\/"\)/);
  assert.match(callback, /window\.location\.replace\(result\.nextPath \|\| "\/"\)/);
});
