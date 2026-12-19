import { handle } from "../endpoints/enrich_POST";
import { runVercelWebHandler } from "../helpers/vercelHandler";

export const config = { api: { bodyParser: false } };

export default async function enrich(req: any, res: any): Promise<void> {
  return runVercelWebHandler(req, res, handle);
}
