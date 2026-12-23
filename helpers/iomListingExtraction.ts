function decode(value: string): string {
  return value.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function clean(value: string): string {
  return decode(value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}
function dateOnly(value: string): string | null {
  const match = value.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  if (!match) return null;
  const month = Number(match[1]), day = Number(match[2]), year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString();
}
function enclosingListItem(html: string, index: number): string | null {
  const token = /<\\/?li\\b[^>]*>/gi;
  let depth = 0, start = -1;
  for (const match of html.matchAll(token)) {
    const at = match.index ?? 0;
    const closing = /^<\\//.test(match[0]);
    if (at <= index) {
      if (!closing) {
        if (depth === 0) start = at;
        depth++;
      } else if (depth > 0) depth--;
      continue;
    }
    if (!closing) depth++;
    else if (depth > 0) {
      depth--;
      if (depth === 0 && start >= 0) return html.slice(start, at + match[0].length);
    }
  }
  return null;
}
export type IomListing = { title: string; url: string; externalId: string; description: string; deadline: string | null; location: string | null };
/** Extract first-party IOM Oracle Candidate Experience vacancies from its public search page. */
export function extractIomListings(html: string, listingUrl: string): IomListing[] {
  const base = new URL(listingUrl);
  if (base.protocol !== "https:" || base.hostname !== "fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com" ||
      !/^\/hcmUI\/CandidateExperience\/en\/sites\/CX_1001\/jobs\/?$/.test(base.pathname)) {
    throw new Error("IOM extraction is restricted to its official Oracle recruitment search page.");
  }
  const found = new Map<string, IomListing>();
  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)) {
    const href = match[1].match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    let url: URL;
    try { url = new URL(decode(href), base); } catch { continue; }
    if (url.protocol !== "https:" || url.hostname !== base.hostname) continue;
    const job = url.pathname.match(/^\/hcmUI\/CandidateExperience\/en\/sites\/CX_1001\/job\/(\d+)\/?$/);
    if (!job) continue;
    url.hash = "";
    const title = clean(match[2]);
    if (title.length < 5 || title.length > 300 || found.has(url.toString())) continue;
    const item = enclosingListItem(html, match.index ?? 0) || match[0];
    const locationRaw = item.match(/<posting-locations\b[^>]*>([\s\S]*?)<\/posting-locations\s*>/i)?.[1];
    const applyBefore = item.match(/Apply Before[\s\S]{0,250}?<p\b[^>]*>([\s\S]*?)<\/p\s*>/i)?.[1] || item;
    const deadline = dateOnly(clean(applyBefore));
    const location = locationRaw ? clean(locationRaw) : null;
    found.set(url.toString(), {
      title, url: url.toString(), externalId: job[1], deadline, location,
      description: "Official IOM vacancy. Open the original IOM posting to review the complete responsibilities, eligibility, qualifications, contract conditions and application requirements. The listing-page closing date and location are preliminary and must be confirmed on the detail page before publication."
    });
  }
  return [...found.values()];
}
