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
