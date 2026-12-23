function decode(value: string): string {
  return value.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function clean(value: string): string {
  return decode(value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}
function dateOnlyFromText(value: string): string | null {
  const match = value.match(/Closing at:\\s*(\\d{1,2})\\s+([A-Za-z]{3,9})\\s+(\\d{4})/i);
  if (!match) return null;
  const month = Date.parse(`${match[2]} 1, 2000`);
  if (Number.isNaN(month)) return null;
  const monthIndex = new Date(month).getUTCMonth();
  const day = Number(match[1]), year = Number(match[3]);
  const date = new Date(Date.UTC(year, monthIndex, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== monthIndex || date.getUTCDate() !== day) return null;
  return date.toISOString();
}
function enclosingListItem(html: string, index: number): string | null {
  const token = /<\\/?li\\b[^>]*>/gi;
  let depth = 0, start = -1;
  for (const match of html.matchAll(token)) {
    const at = match.index ?? 0;
    const closing = /^<\\//.test(match[0]);
    if (at <= index) {
      if (!closing) { if (depth === 0) start = at; depth++; }
      else if (depth > 0) depth--;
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
export type UnicefListing = { title: string; url: string; externalId: string; description: string; deadline: string | null };
/** Extract only first-party UNICEF vacancy detail links from its public search page. */
export function extractUnicefListings(html: string, listingUrl: string): UnicefListing[] {
  const base = new URL(listingUrl);
  if (base.protocol !== "https:" || base.hostname !== "jobs.unicef.org" || !/^\/jobs\/search\/?$/.test(base.pathname)) {
    throw new Error("UNICEF extraction is restricted to its official jobs search page.");
  }
  const found = new Map<string, UnicefListing>();
  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)) {
    const href = match[1].match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    let url: URL;
    try { url = new URL(decode(href), base); } catch { continue; }
    if (url.protocol !== "https:" || url.hostname !== base.hostname || !/^\/jobs\//.test(url.pathname) || /^\/jobs\/search\/?$/.test(url.pathname)) continue;
    url.hash = "";
    const card = enclosingListItem(html, match.index ?? 0) || match[2];
    const heading = match[2].match(/<h[1-6]\\b[^>]*>([\\s\\S]*?)<\\/h[1-6]\\s*>/i)?.[1];
    const cardText = clean(card);
    const anchorText = clean(match[2]);
    const title = clean(heading || (anchorText.match(/^(.+?),\\s*#\\d{5,}/)?.[1] || anchorText));
    if (title.length < 5 || title.length > 260 || found.has(url.toString())) continue;
    const externalId = url.pathname.split("/").filter(Boolean).at(-1) || "";
    if (!externalId || externalId.length > 240) continue;
    found.set(url.toString(), {
      title, url: url.toString(), externalId, deadline: dateOnlyFromText(cardText) || dateOnlyFromText(anchorText),
      description: "Official UNICEF vacancy. Open the original UNICEF posting to review the full responsibilities, duty station, eligibility, qualifications, application requirements and closing date. These details have not yet been independently extracted or verified."
    });
  }
  return [...found.values()];
}
