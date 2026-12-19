import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { Agent, request as httpsRequest } from "node:https";
import ipaddr from "ipaddr.js";

const MAX_REQUEST_BYTES = 8_000_000;
const MAX_RESPONSE_BYTES = 8_000_000;
const MAX_REDIRECTS = 3;
const DEFAULT_TIMEOUT_MS = 20_000;
const BLOCKED_IPS = new Set(["168.63.129.16"]);
const BLOCKED_SUFFIXES = [
  ".localhost", ".local", ".internal", ".test", ".invalid",
  ".example", ".lan", ".home", ".arpa", ".corp",
];

export function isPublicIp(address: string): boolean {
  try {
    if (BLOCKED_IPS.has(address)) return false;
    const parsed = ipaddr.parse(address);
    if (parsed.kind() === "ipv6") {
      if (parsed.match(ipaddr.parse("64:ff9b::"), 96)) return false;
      if (parsed.match(ipaddr.parse("64:ff9b:1::"), 48)) return false;
    }
    return parsed.range() === "unicast";
  } catch {
    return false;
  }
}

export function validateResolvedAddresses(addresses: Array<{ address: string; family: number }>) {
  if (!addresses.length || addresses.some((entry) => !isPublicIp(entry.address))) {
    throw new Error("The destination resolved to a private, reserved or otherwise non-public IP address.");
  }
  return [...addresses].sort((a, b) => a.family === b.family ? 0 : a.family === 4 ? -1 : 1);
}

export function validateOutboundUrl(url: URL): string {
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Outbound requests are restricted to public HTTPS URLs.");
  }
  if (url.port && url.port !== "443") {
    throw new Error("Outbound HTTPS requests must use the standard port.");
  }

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!host || isIP(host) !== 0 || !host.includes(".")) {
    throw new Error("Outbound requests must use a named public host.");
  }
  if (host === "localhost" || BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    throw new Error("Private and local hostnames are blocked.");
  }
  return host;
}

async function resolvePinnedPublicAddress(host: string) {
  const addresses = await lookup(host, { all: true, verbatim: true });
  return validateResolvedAddresses(addresses)[0];
}

function pinnedLookup(host: string, address: { address: string; family: number }) {
  return (requestedHost: string, optionsOrCallback: any, callbackMaybe?: (...args: any[]) => void) => {
    const options = typeof optionsOrCallback === "object" && optionsOrCallback !== null
      ? optionsOrCallback
      : {};
    const callback = typeof optionsOrCallback === "function" ? optionsOrCallback : callbackMaybe;
    if (!callback) return;
    if (requestedHost.toLowerCase().replace(/\.$/, "") !== host) {
      callback(new Error("Outbound DNS pin mismatch."));
      return;
    }
    if (options.all) {
      callback(null, [{ address: address.address, family: address.family }]);
      return;
    }
    callback(null, address.address, address.family);
  };
}

async function requestPinned(
  url: URL,
  method: string,
  headers: Headers,
  body: Buffer | undefined,
  signal: AbortSignal,
): Promise<Response> {
  const host = validateOutboundUrl(url);
  const address = await resolvePinnedPublicAddress(host);
  if (signal.aborted) throw new DOMException("The operation was aborted.", "AbortError");

  const requestHeaders = new Headers(headers);
  requestHeaders.delete("host");
  requestHeaders.delete("connection");
  requestHeaders.delete("transfer-encoding");

  return new Promise<Response>((resolve, reject) => {
    let settled = false;
    let receivedBytes = 0;
    const chunks: Buffer[] = [];
    const finishError = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    const agent = new Agent({
      keepAlive: false,
      lookup: pinnedLookup(host, address) as any,
    });

    const req = httpsRequest({
      protocol: "https:",
      hostname: host,
      servername: host,
      port: url.port ? Number(url.port) : 443,
      path: `${url.pathname || "/"}${url.search}`,
      method,
      headers: Object.fromEntries(requestHeaders.entries()),
      agent,
    }, (res) => {
      res.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        receivedBytes += buffer.byteLength;
        if (receivedBytes > MAX_RESPONSE_BYTES) {
          req.destroy(new Error("The external response exceeded Oportia's size limit."));
          return;
        }
        chunks.push(buffer);
      });
      res.on("error", (error) => finishError(error));
      res.on("end", () => {
        if (settled) return;
        settled = true;
        const responseHeaders = new Headers();
        for (const [key, value] of Object.entries(res.headers)) {
          if (value === undefined) continue;
          responseHeaders.set(key, Array.isArray(value) ? value.join(", ") : String(value));
        }
        const status = res.statusCode || 502;
        const responseBody = status === 204 || status === 304 ? null : Buffer.concat(chunks);
        agent.destroy();
        resolve(new Response(responseBody, {
          status,
          statusText: res.statusMessage,
          headers: responseHeaders,
        }));
      });
    });

    const onAbort = () => req.destroy(new DOMException("The operation was aborted.", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    req.on("close", () => {
      signal.removeEventListener("abort", onAbort);
      agent.destroy();
    });
    req.on("error", (error) => finishError(error));
    req.setTimeout(DEFAULT_TIMEOUT_MS, () => req.destroy(new Error("The external request timed out.")));
    if (body?.byteLength) req.write(body);
    req.end();
  });
}

/**
 * Server-only fetch wrapper. Resolves each hostname, rejects any non-public
 * DNS answer, pins the TLS connection to a validated address, and revalidates
 * every redirect. This prevents DNS-rebinding SSRF against private networks.
 */
export async function safeServerFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  let url = new URL(request.url);
  let method = request.method.toUpperCase();
  const headers = new Headers(request.headers);
  let body = method === "GET" || method === "HEAD"
    ? undefined
    : Buffer.from(await request.arrayBuffer());

  if (body && body.byteLength > MAX_REQUEST_BYTES) {
    throw new Error("Outbound request body exceeded Oportia's size limit.");
  }

  for (let redirectCount = 0; ; redirectCount += 1) {
    const response = await requestPinned(url, method, headers, body, request.signal);
    const location = response.headers.get("location");
    const isRedirect = [301, 302, 303, 307, 308].includes(response.status);
    if (!isRedirect || !location || request.redirect === "manual") return response;
    if (request.redirect === "error") throw new Error("Outbound redirect blocked by request policy.");
    if (redirectCount >= MAX_REDIRECTS) throw new Error("The external URL exceeded Oportia's redirect limit.");

    const nextUrl = new URL(location, url);
    validateOutboundUrl(nextUrl);
    if (nextUrl.origin !== url.origin) {
      headers.delete("authorization");
      headers.delete("cookie");
      headers.delete("proxy-authorization");
    }
    if (response.status === 303 || ((response.status === 301 || response.status === 302) && method === "POST")) {
      method = "GET";
      body = undefined;
      headers.delete("content-type");
      headers.delete("content-length");
    }
    url = nextUrl;
  }
}
