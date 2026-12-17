export type ReliefWebItem = {
  id: string | number;
  fields?: {
    title?: string;
    url?: string;
    body?: string;
    "body-html"?: string;
    how_to_apply?: string;
    date?: { closing?: string | null; created?: string | null };
    country?: Array<{ name?: string }>;
    city?: Array<{ name?: string }>;
    source?: Array<{ name?: string }>;
  };
};

export type NormalizedReliefWebJob = {
  externalId: string; title: string; url: string; organization: string;
  description: string; applicationRequirements: string | null; deadline: string | null;
  country: string | null; location: string | null;
};

function clean(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/\s+/g, " ").trim();
}
function names(value: Array<{ name?: string }> | undefined): string {
  return (value || []).map(item => clean(item?.name)).filter(Boolean).join(", ");
}
export function normalizeReliefWebJob(item: ReliefWebItem): NormalizedReliefWebJob | null {
  const fields = item?.fields || {};
  const title = clean(fields.title), url = clean(fields.url);
  if (!title || !/^https:\/\//i.test(url) || item.id === undefined || item.id === null) return null;
  const closing = fields.date?.closing;
  const date = closing ? new Date(closing) : null;
  const country = names(fields.country);
  const city = names(fields.city);
  return {
    externalId: String(item.id), title, url,
    organization: names(fields.source) || "ReliefWeb job listing",
    description: clean(fields.body || fields["body-html"]).slice(0, 12000) || "Open the original ReliefWeb listing for the full job description.",
    applicationRequirements: clean(fields.how_to_apply).slice(0, 6000) || null,
    deadline: date && !Number.isNaN(date.getTime()) ? date.toISOString() : null,
    country: country || null, location: [city, country].filter(Boolean).join(", ") || null,
  };
}
export function normalizeReliefWebResponse(payload: unknown): NormalizedReliefWebJob[] {
  if (!payload || typeof payload !== "object" || !Array.isArray((payload as { data?: unknown }).data)) return [];
  return ((payload as { data: ReliefWebItem[] }).data).map(normalizeReliefWebJob).filter((item): item is NormalizedReliefWebJob => !!item);
}
