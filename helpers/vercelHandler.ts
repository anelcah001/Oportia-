import { secureApiResponse } from "./secureApiResponse.ts";

type WebHandler = (request: Request) => Promise<Response>;

const MAX_REQUEST_BODY_BYTES = 1_048_576;

export async function runVercelWebHandler(
  req: any,
  res: any,
  handler: WebHandler,
): Promise<void> {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Allow", "POST");
    res.end("Method not allowed");
    return;
  }

  const declaredLength = Number(req.headers?.["content-length"]);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BODY_BYTES) {
    res.statusCode = 413;
    res.end("Request body too large");
    return;
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of req) {
    const bytes = typeof chunk === "string" ? new TextEncoder().encode(chunk) : new Uint8Array(chunk);
    size += bytes.byteLength;
    if (size > MAX_REQUEST_BODY_BYTES) {
      req.resume?.();
      res.statusCode = 413;
      res.end("Request body too large");
      return;
    }
    chunks.push(bytes);
  }

  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers || {})) {
    if (typeof value === "string") headers.set(name, value);
    else if (Array.isArray(value)) headers.set(name, value.join(", "));
  }

  const host = headers.get("host") || "localhost";
  const request = new Request(new URL(req.url || "/", `https://${host}`), {
    method: "POST",
    headers,
    body,
  });
  const response = secureApiResponse(await handler(request));
  res.statusCode = response.status;
  response.headers.forEach((value, name) => res.setHeader(name, value));
  res.end(new Uint8Array(await response.arrayBuffer()));
}
