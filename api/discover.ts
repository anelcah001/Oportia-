import { handle } from "../endpoints/discover_POST";
import { runVercelWebHandler } from "../helpers/vercelHandler";

export const config = { api: { bodyParser: false } };

export default async function discover(req: any, res: any): Promise<void> {
  return runVercelWebHandler(req, res, handle);
}
