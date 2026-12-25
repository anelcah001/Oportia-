import { safePublicHttpsUrl } from "./safeUrl.ts";

/**
 * Upgrade insecure item links only when their exact hostname is already trusted
 * as the source homepage or an explicitly approved feed host.
 */
export function normalizeFeedItemUrl(value: string, trustedHosts: ReadonlySet<string>): string | null {
  if (typeof value !== "string" || !value.trim() || value.length > 2048) return null;
  try {
    const candidate = new URL(value.trim());
    if (candidate.protocol === "http:" && trustedHosts.has(candidate.hostname.toLowerCase())) {
      candidate.protocol = "https:";
    }
    const safe = safePublicHttpsUrl(candidate.toString());
    return safe ? safe.toString() : null;
  } catch {
    return null;
  }
}

/** Ignore empty/punctuation-only feed descriptions rather than storing junk copy. */
export function meaningfulFeedDescription(value: string, sourceName: string): string {
  const cleaned = (value || "").trim();
  const usefulCharacters = cleaned.replace(/[^\p{L}\p{N}]/gu, "").length;
  if (usefulCharacters >= 8) return cleaned;
  return `Imported from the official ${sourceName} feed. Review the original listing for full details.`;
}

/** Repair common UTF-8-as-Windows-1252 punctuation artefacts in feed titles. */
export function cleanFeedTitle(value: string): string {
  return (value || "")
    .replace(/â€“/g, "–")
    .replace(/â€”/g, "—")
    .replace(/â€™/g, "’")
    .replace(/â€œ/g, "“")
    .replace(/â€/g, "”")
    .trim();
}

/** Extract a labeled field from the compact metadata block used by UN Careers RSS. */
export function extractFeedField(value: string, label: string, followingLabels: string[]): string | null {
  if (!value || !label) return null;
  const next = followingLabels.map(item => item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const pattern = new RegExp(`(?:^|\\s)${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:\\s*(.*?)(?=\\s+(?:${next})\\s*:|$)`, "i");
  const match = value.match(pattern);
  const result = (match?.[1] || "").trim();
  if (!result || /^(?:undefined|null|n\/a)$/i.test(result)) return null;
  return result;
}


/** Read the deadline embedded in the official UN Careers RSS description metadata. */
export function extractFeedDeadline(value: string): string | null {
  const raw = extractFeedField(value, "Deadline", []);
  if (!raw) return null;
  const normalized = raw.replace(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s*/i, "").trim();
  // UN Careers includes a 24-hour clock followed by "PM" and a timezone
  // label, which JavaScript's Date parser rejects. The displayed calendar
  // date is month/day/year; preserve that date and use end-of-day UTC.
  const match = normalized.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\b|\s|$)/);
  if (match) {
    const month = Number(match[1]), day = Number(match[2]), year = Number(match[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day, 23, 59, 59));
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null;
    return parsed.toISOString();
  }
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}
