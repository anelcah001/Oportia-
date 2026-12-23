function decode(value: string): string {
  return value.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

function clean(value: string): string {
  return decode(value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

export type OfficialListing = { title: string; url: string; externalId: string; description: string };

/** Extract only explicit vacancy detail links from UNESCO's official public listing page. */
export function extractUnescoListings(html: string, listingUrl: string): OfficialListing[] {
  const base = new URL(listingUrl);
  if (base.protocol !== "https:" || base.hostname !== "careers.unesco.org") {
    throw new Error("UNESCO listing extraction is restricted to its official HTTPS careers hostname.");
  }
  const found = new Map<string, OfficialListing>();
  const anchors = html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi);
  for (const match of anchors) {
    const href = match[1].match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    let url: URL;
    try { url = new URL(decode(href), base); } catch { continue; }
    if (url.protocol !== "https:" || url.hostname !== "careers.unesco.org" || !/^\/job\//i.test(url.pathname)) continue;
    url.hash = "";
    const title = clean(match[2]);
    if (title.length < 5 || title.length > 240) continue;
    const externalId = url.pathname.match(/\/(\d{7,})\/?$/)?.[1] || url.pathname;
    if (!found.has(url.toString())) {
      found.set(url.toString(), {
        title,
        url: url.toString(),
        externalId,
        description: "Official UNESCO vacancy listing. Open the original UNESCO posting to review the complete description, eligibility, requirements, location and deadline. These details have not yet been independently extracted or verified."
      });
    }
  }
  return [...found.values()];
}
