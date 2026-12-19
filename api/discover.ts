import { handle } from "../endpoints/discover_POST";

export const config = { runtime: "edge" };

export default async function discover(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
  }
  return handle(request);
}
