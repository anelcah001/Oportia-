import { handle } from "../endpoints/discover_POST";
import { runVercelWebHandler } from "../helpers/vercelHandler";
import { safeServerFetch } from "../helpers/safeServerFetch";

// Vercel/Node execution only: DNS answers are validated and the HTTPS socket is pinned.
globalThis.fetch = safeServerFetch as typeof fetch;

export const config = { api: { bodyParser: false } };
export default async function discover(req: any, res: any): Promise<void> {
  return runVercelWebHandler(req, res, handle);
}
