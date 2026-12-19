import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { handle as handleDiscover } from "./endpoints/discover_POST";
import { handle as handleEnrich } from "./endpoints/enrich_POST";
import { safeServerFetch } from "./helpers/safeServerFetch";

// All outbound requests made by admin endpoints must use DNS-pinned HTTPS.
globalThis.fetch = safeServerFetch as typeof fetch;

const PORT = Number(process.env.PORT || 8787);
const DIST = resolve(process.cwd(), "dist");
const MAX_BODY_BYTES = 1024 * 1024;

const MIME: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function sendText(res: ServerResponse, status: number, body: string) {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
  res.end(body);
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;
    if (size > MAX_BODY_BYTES) throw new Error("Request body is too large.");
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function requestHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }
  return headers;
}

async function handleApi(req: IncomingMessage, res: ServerResponse, url: URL) {
  if (req.method !== "POST") return sendText(res, 405, "Method not allowed.");
  const handler = url.pathname === "/_api/discover"
    ? handleDiscover
    : url.pathname === "/_api/enrich"
      ? handleEnrich
      : null;
  if (!handler) return sendText(res, 404, "API route not found.");

  try {
    const body = await readBody(req);
    const forwardedProto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
    const host = req.headers.host || "localhost";
    const requestUrl = new URL(req.url || "/", `${forwardedProto}://${host}`);
    const request = new Request(requestUrl, {
      method: req.method,
      headers: requestHeaders(req),
      body,
    });
    const response = await handler(request);
    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => { headers[key] = value; });
    headers["X-Content-Type-Options"] = "nosniff";
    res.writeHead(response.status, headers);
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    sendText(res, error instanceof Error && error.message === "Request body is too large." ? 413 : 400,
      error instanceof Error ? error.message : "Request failed.");
  }
}

async function serveStatic(req: IncomingMessage, res: ServerResponse, url: URL) {
  if (req.method !== "GET" && req.method !== "HEAD") return sendText(res, 405, "Method not allowed.");
  let pathname: string;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { return sendText(res, 400, "Invalid URL path."); }

  const candidate = resolve(DIST, `.${pathname}`);
  if (candidate !== DIST && !candidate.startsWith(DIST + sep)) {
    return sendText(res, 400, "Invalid URL path.");
  }

  let target = candidate;
  try {
    const info = await stat(target);
    if (info.isDirectory()) target = resolve(target, "index.html");
    await stat(target);
  } catch {
    if (extname(pathname)) return sendText(res, 404, "File not found.");
    target = resolve(DIST, "index.html");
  }

  try {
    const data = await readFile(target);
    res.writeHead(200, {
      "Content-Type": MIME[extname(target)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": target.includes(`${sep}assets${sep}`) ? "public, max-age=31536000, immutable" : "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    sendText(res, 503, "Oportia build is not available yet. Run npm run build.");
  }
}

createServer(async (req, res) => {
  const host = req.headers.host || "localhost";
  const proto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
  const url = new URL(req.url || "/", `${proto}://${host}`);

  if (url.pathname.startsWith("/_api/")) {
    await handleApi(req, res, url);
    return;
  }
  if (url.pathname === "/healthz") {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ ok: true, app: "oportia" }));
    return;
  }
  await serveStatic(req, res, url);
}).listen(PORT, "0.0.0.0", () => {
  process.stdout.write(`Oportia standalone server listening on :${PORT}\n`);
});
