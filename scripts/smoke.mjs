import { spawn } from "node:child_process";

const port = "18787";
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "server.ts"], {
  stdio: "inherit",
  env: { ...process.env, PORT: port },
});
const childExited = new Promise((resolve) => child.once("exit", resolve));

async function waitForServer() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(`${base}/healthz`, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Standalone server did not become ready.");
}

async function check(path, expectedStatus, includes) {
  const response = await fetch(`${base}${path}`);
  const body = await response.text();
  if (response.status !== expectedStatus) {
    throw new Error(`${path}: expected HTTP ${expectedStatus}, got ${response.status}`);
  }
  if (includes && !body.includes(includes)) {
    throw new Error(`${path}: response did not include expected content.`);
  }
}

try {
  await waitForServer();
  await check("/healthz", 200, '"ok":true');
  await check("/", 200, "Oportia");
  await check("/sign-in", 200, "Oportia");
  await check("/manifest.webmanifest", 200, '"short_name": "Oportia"');
  await check("/oportia.svg", 200, "<svg");

  const api = await fetch(`${base}/_api/discover`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  if (api.status === 404 || api.status === 405 || api.status >= 500) {
    throw new Error(`Admin API route did not respond safely: HTTP ${api.status}`);
  }

  process.stdout.write("Standalone smoke checks passed.\n");
} finally {
  if (!child.killed) child.kill("SIGTERM");
  await Promise.race([childExited, new Promise((resolve) => setTimeout(resolve, 5000))]);
}
