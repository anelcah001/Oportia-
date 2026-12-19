import { handle } from "../endpoints/enrich_POST";

export const config = { runtime: "edge" };

export default async function enrich(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
  }
  return handle(request);
}
