import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({ sourceId: z.string().uuid() });
export type InputType = z.infer<typeof schema>;
export type OutputType = { inserted: number; skipped: number; invalid: number; expired: number; sourceName: string; runLogged?: boolean; message: string };

export const postDiscover = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const input = schema.parse(body);
  const response = await fetch("/_api/discover", { method: "POST", body: superjson.stringify(input), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const result = superjson.parse<OutputType | { error: string }>(await response.text());
  if (!response.ok) throw new Error((result as { error: string }).error || "Feed discovery failed.");
  return result as OutputType;
};
