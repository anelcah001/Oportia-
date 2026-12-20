import { secureApiResponse } from "../../helpers/secureApiResponse";
import superjson from "superjson";

// Cloudflare Pages' fetch runtime cannot pin a validated DNS answer to its TLS
// socket. Fail closed until this route is moved behind the Node egress-safe API.
export const onRequestPost = async () => secureApiResponse(new Response(
  superjson.stringify({ error: "Secure page analysis is temporarily unavailable on this preview host. The Node-based secure API deployment is required." }),
  { status: 503, headers: { "Content-Type": "application/json" } },
));
