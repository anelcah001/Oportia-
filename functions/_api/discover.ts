import { secureApiResponse } from "../../helpers/secureApiResponse";
import superjson from "superjson";

type Env = {
  O_PORTIA_NODE_API_ORIGIN?: string;
  O_PORTIA_NODE_API_SECRET?: string;
};

async function proxyToSecureNodeApi(request: Request, env: Env, route: string): Promise<Response> {
  const unavailable = (message: string, status = 503) => secureApiResponse(new Response(
    superjson.stringify({ error: message }),
    { status, headers: { "Content-Type": "application/json" } },
  ));
  if (!env.O_PORTIA_NODE_API_ORIGIN || !env.O_PORTIA_NODE_API_SECRET) {
    return unavailable("Secure API is not configured on this preview host.");
  }
  let origin: URL;
  try {
    origin = new URL(env.O_PORTIA_NODE_API_ORIGIN);
    if (origin.protocol !== "https:" || origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) {
      return unavailable("Secure API origin configuration is invalid.", 500);
    }
  } catch {
    return unavailable("Secure API origin configuration is invalid.", 500);
  }
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > 1_048_576) return unavailable("Request body is too large.", 413);
  const body = await request.arrayBuffer();
  if (body.byteLength > 1_048_576) return unavailable("Request body is too large.", 413);
  try {
    const response = await fetch(new URL(route, origin), {
      method: "POST",
      headers: {
        "Content-Type": request.headers.get("content-type") || "application/json",
        "Authorization": request.headers.get("authorization") || "",
        "X-Oportia-Node-Secret": env.O_PORTIA_NODE_API_SECRET,
      },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(25_000),
    });
    if (response.status >= 300 && response.status < 400) {
      return unavailable("Secure API gateway returned an unexpected redirect.", 502);
    }
    return secureApiResponse(response);
  } catch {
    return unavailable("Secure API is temporarily unreachable.", 502);
  }
}

export const onRequestPost = ({ request, env }: { request: Request; env: Env }) =>
  proxyToSecureNodeApi(request, env, "/_api/discover");
