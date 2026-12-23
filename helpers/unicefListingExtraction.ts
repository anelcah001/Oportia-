function decode(value: string): string {
  return value.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function clean(value: string): string {
  return decode(value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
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
    const title = clean(match[2]);
    if (title.length < 5 || title.length > 260 || found.has(url.toString())) continue;
    const externalId = url.pathname.split("/").filter(Boolean).at(-1) || "";
    if (!externalId || externalId.length > 240) continue;
    found.set(url.toString(), {
      title, url: url.toString(), externalId, deadline: null,
      description: "Official UNICEF vacancy. Open the original UNICEF posting to review the full responsibilities, duty station, eligibility, qualifications, application requirements and closing date. These details have not yet been independently extracted or verified."
    });
  }
  return [...found.values()];
}
