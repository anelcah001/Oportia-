export type UndpOracleListingItem = {
  Id?: string | number;
  Title?: string;
  PostedDate?: string | null;
  PostingEndDate?: string | null;
  PrimaryLocation?: string | null;
  PrimaryLocationCountry?: string | null;
};

export type UndpOracleDetail = {
  Id?: string | number;
  Title?: string;
  ExternalPostedEndDate?: string | null;
  ExternalDescriptionStr?: string | null;
  ExternalQualificationsStr?: string | null;
  ExternalResponsibilitiesStr?: string | null;
  PrimaryLocation?: string | null;
  PrimaryLocationCountry?: string | null;
  requisitionFlexFields?: Array<{ Prompt?: string; Value?: string }>;
};

export function parseUndpOracleListing(payload: unknown): UndpOracleListingItem[] {
  if (!payload || typeof payload !== "object") throw new Error("UNDP Oracle returned an invalid listing response.");
  const items = (payload as { items?: Array<{ requisitionList?: unknown }> }).items;
  const listings = items?.[0]?.requisitionList;
  if (!Array.isArray(listings)) throw new Error("UNDP Oracle did not return a vacancy listing.");
  return listings.filter((item): item is UndpOracleListingItem =>
    !!item && typeof item === "object" &&
    (typeof (item as UndpOracleListingItem).Id === "string" || typeof (item as UndpOracleListingItem).Id === "number") &&
    typeof (item as UndpOracleListingItem).Title === "string"
  );
}

function htmlText(value: string): string {
  return value.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p\s*>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "• ").replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
}

function sectionHtml(html: string, heading: string, nextHeadings: string[]): string {
  const start = html.search(new RegExp(heading, "i"));
  if (start < 0) return "";
  const rest = html.slice(start);
  let end = rest.length;
  for (const next of nextHeadings) {
    const found = rest.slice(heading.length).search(new RegExp(next, "i"));
    if (found >= 0) end = Math.min(end, heading.length + found);
  }
  return htmlText(rest.slice(0, end));
}

export function normalizeUndpOracleDetail(detail: UndpOracleDetail, origin: string, siteNumber = "CX_1", organization = "United Nations Development Programme") {
  const id = String(detail.Id ?? "").trim();
  const title = (detail.Title || "").replace(/\s+/g, " ").trim();
  if (!id || !title) throw new Error("UNDP Oracle vacancy detail is missing its ID or title.");
  const rawDescription = detail.ExternalDescriptionStr || "";
  const description = htmlText(rawDescription).slice(0, 12000);
  const requirements = htmlText(detail.ExternalQualificationsStr || "") ||
    sectionHtml(rawDescription, "Required Skills and Experience", ["Equal opportunity", "Scam alert", "Data Privacy"]).slice(0, 10000);
  const tiered = sectionHtml(rawDescription, "Tiered Approach", ["Background"]).slice(0, 5000);
  const titleEligibility = title.match(/\[([^\]]*(?:open to all applicants|open to internal|tier\s*\d)[^\]]*)\]/i)?.[1] ?? title.match(/\(([^)]*(?:open to all applicants|open to internal|tier\s*\d)[^)]*)\)/i)?.[1];
  const iomTier = siteNumber === "CX_1001"
    ? sectionHtml(rawDescription, "For the purpose of this vacancy", ["Organizational Context and Scope"]).slice(0, 5000)
    : "";
  const eligibility = titleEligibility
    ? titleEligibility
    : (siteNumber === "CX_1001" ? (iomTier || null) : (tiered || null));
  const closing = detail.ExternalPostedEndDate || null;
  const deadlineDate = closing ? new Date(closing) : null;
  const deadline = deadlineDate && !Number.isNaN(deadlineDate.getTime()) ? deadlineDate.toISOString() : null;
  const base = origin.replace(/\/$/, "");
  return {
    title,
    itemLink: `${base}/hcmUI/CandidateExperience/en/sites/${siteNumber}/job/${encodeURIComponent(id)}`,
    externalId: id,
    description,
    deadline,
    organization,
    location: detail.PrimaryLocation || null,
    requirements: requirements || null,
    eligibility
  };
}
