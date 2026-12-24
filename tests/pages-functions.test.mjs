import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const cases = [
  {
    name: "discovery",
    route: new URL("../functions/_api/discover.ts", import.meta.url),
    endpoint: new URL("../endpoints/discover_POST.ts", import.meta.url),
  },
  {
    name: "enrichment",
    route: new URL("../functions/_api/enrich.ts", import.meta.url),
    endpoint: new URL("../endpoints/enrich_POST.ts", import.meta.url),
  },
];

for (const item of cases) {
  test(`Cloudflare Pages ${item.name} route applies the shared response-security wrapper`, async () => {
    const source = await readFile(item.route, "utf8");
    assert.match(source, /export const onRequestPost/);
    assert.match(source, /secureApiResponse\(await handle\(request\)\)/);
    assert.match(source, /secureApiResponse/);
  });

  test(`Cloudflare Pages ${item.name} handler rejects requests without a bearer session`, async () => {
    const source = await readFile(item.endpoint, "utf8");
    assert.match(source, /authorization\.startsWith\(["']Bearer ["']\)/);
    assert.match(source, /status:\s*401/);
  });
}

test("discovery records failed and partial source runs without publishing imports", async () => {
  const source = await readFile(new URL("../endpoints/discover_POST.ts", import.meta.url), "utf8");
  assert.match(source, /p_run_status:\s*insertedCount\s*>\s*0\s*\?\s*"partial"\s*:\s*"failed"/);
  assert.match(source, /record_admin_source_import_run/);
  assert.match(source, /verification_status:\s*"pending"/);
  assert.match(source, /publication_status:\s*"draft"/);
});
