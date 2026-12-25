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

export type WorkdayListing = { title: string; url: string; externalId: string; description: string; deadline: string | null; location: string | null };

/** Extract public WFP job links from the official Workday recruiting listing. */
export function extractWfpListings(html: string, listingUrl: string): WorkdayListing[] {
  const base = new URL(listingUrl);
  if (base.protocol !== "https:" || base.hostname !== "wd3.myworkdaysite.com" ||
      !/^\/recruiting\/wfp\/job_openings\/?$/.test(base.pathname)) {
    throw new Error("WFP listing extraction is restricted to its official Workday recruiting page.");
  }
  const found = new Map<string, WorkdayListing>();
  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)) {
    const href = match[1].match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    let url: URL;
    try { url = new URL(decode(href), base); } catch { continue; }
    if (url.protocol !== "https:" || url.hostname !== base.hostname ||
        !/^\/[^?]*\/job\//i.test(url.pathname) || !url.pathname.includes("/recruiting/wfp/job_openings/job/")) continue;
    url.hash = "";
    const title = clean(match[2]);
    if (title.length < 4 || title.length > 240) continue;
    const requisition = url.pathname.match(/(?:^|[_-])(JR\d{5,})(?:$|[_-])/i)?.[1]?.toUpperCase();
    if (!requisition || found.has(url.toString())) continue;
    const liStart = html.lastIndexOf("<li", match.index);
    const liEnd = liStart >= 0 ? html.indexOf("</li>", match.index) : -1;
    const item = liStart >= 0 && liEnd >= 0 ? html.slice(liStart, liEnd) : "";
    const location = item.match(/<dd\b[^>]*>([\s\S]*?)<\/dd\s*>/i)?.[1];
    found.set(url.toString(), {
      title, url: url.toString(), externalId: requisition, deadline: null,
      location: location ? clean(location) : null,
      description: "Official World Food Programme vacancy. Open the original WFP posting to review the complete responsibilities, eligibility, qualifications, application requirements and deadline. These details have not yet been independently extracted or verified."
    });
  }
  return [...found.values()];
}


/** Convert Workday's externalPath into the canonical, locale-qualified public WFP job URL. */
export function normalizeWfpExternalPath(value: string): string {
  const raw = String(value || "").trim();
  if (!raw || raw.length > 2048) throw new Error("WFP returned an invalid vacancy path.");
  let candidate = raw;
  if (/^https:\/\//i.test(raw)) {
    const absolute = new URL(raw);
    if (absolute.hostname !== "wd3.myworkdaysite.com" || absolute.protocol !== "https:") {
      throw new Error("WFP vacancy links must remain on the official Workday host.");
    }
    candidate = absolute.pathname;
  } else if (/^\/job\//i.test(raw)) {
    candidate = "/en-US/recruiting/wfp/job_openings" + raw;
  } else if (/^\/recruiting\/wfp\/job_openings\/job\//i.test(raw)) {
    candidate = "/en-US" + raw;
  }
  if (!/^\/en-US\/recruiting\/wfp\/job_openings\/job\/.+_JR\d{5,}(?:-[\w-]+)?\/?$/i.test(candidate)) {
    throw new Error("WFP returned a vacancy path outside its official job route.");
  }
  return new URL(candidate, "https://wd3.myworkdaysite.com").toString();
}
