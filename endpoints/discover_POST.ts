import superjson from "superjson";
import { readLimitedRequestText, RequestBodyTooLargeError } from "../helpers/readLimitedRequestText";
import { schema, OutputType } from "./discover_POST.schema";
import { normalizeReliefWebResponse } from "../helpers/reliefweb";
import { safePublicHttpsUrl } from "../helpers/safeUrl";
import { canonicalUrlKey } from "../helpers/urlIdentity";
import { readLimitedText } from "../helpers/readLimitedText";
import { decodeXmlEntities } from "../helpers/xmlEntities";
import { isPastDeadlineDay } from "../helpers/discoveryDeadline";
import { cleanFeedTitle, extractFeedDeadline, extractFeedField, meaningfulFeedDescription, normalizeFeedItemUrl } from "../helpers/feedNormalization";
import { extractUnescoListings } from "../helpers/officialListingExtraction";
import { extractWfpListings } from "../helpers/wfpListingExtraction";
import { extractUnicefListings } from "../helpers/unicefListingExtraction";
import { extractIomListings } from "../helpers/iomListingExtraction";
import { normalizeWfpExternalPath } from "../helpers/wfpListingExtraction";
import { parseUndpOracleListing, normalizeUndpOracleDetail } from "../helpers/undpOracleListingExtraction";

const SUPABASE_URL = "https://cnmnhqeewmxyjcncmriu.supabase.co";
const SUPABASE_KEY = "sb_publishable_2Z4QJwfkPoT8JpHFcIGQHA_7v5EGTq9";

function tag(block: string, name: string) {
  const match = block.match(new RegExp(`<(?:[\\w-]+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[\\w-]+:)?${name}\\s*>`, "i"));
  return match ? decodeXmlEntities(match[1].trim()) : "";
}
function plainText(value: string) { return decodeXmlEntities(value.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim(); }
function linkFor(block: string) {
  const links=[...block.matchAll(/<(?:[\w-]+:)?link\b([^>]*)\/?\s*>/gi)].map(match=>match[1]);
  const alternate=links.find(attrs=>{const rel=attrs.match(/\brel=["']([^"']+)["']/i)?.[1]?.toLowerCase();return !rel||rel==="alternate";});
  const attrs=alternate||links.find(value=>/\bhref=["']/i.test(value));
  const href=attrs?.match(/\bhref=["']([^"']+)["']/i)?.[1];
  return href?decodeXmlEntities(href.trim()):tag(block,"link");
}
function safeFeedUrl(value: string) {
  const url = safePublicHttpsUrl(value);
  if (!url) throw new Error("Only public HTTPS feed URLs on named public hosts are allowed.");
  return url.toString();
}

export async function handle(request: Request) {
  let adminHeaders: Record<string, string> | null = null;
  let authorizedSourceId: string | null = null;
  let requestedCount = 0;
  let receivedCount = 0;
  let insertedCount = 0;
  try {
    const input = schema.parse(superjson.parse(await readLimitedRequestText(request)));
    const authorization = request.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) return new Response(superjson.stringify({ error: "Sign in as an Oportia administrator." }), { status: 401 });
    const headers = { apikey: SUPABASE_KEY, Authorization: authorization };
    adminHeaders = headers;
    const userResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers });
    if (!userResponse.ok) return new Response(superjson.stringify({ error: "Your session is invalid or expired. Sign in again." }), { status: 401 });
    const user = await userResponse.json();
    const profileResponse = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role&limit=1`, { headers });
    const profiles = profileResponse.ok ? await profileResponse.json() : [];
    if (profiles[0]?.role !== "admin") return new Response(superjson.stringify({ error: "Administrator access is required." }), { status: 403 });

    const sourceResponse = await fetch(`${SUPABASE_URL}/rest/v1/oportia_sources?id=eq.${input.sourceId}&select=id,name,url,feed_url,active,categories&limit=1`, { headers });
    if (!sourceResponse.ok) throw new Error("Could not read the configured source.");
    const sources = await sourceResponse.json();
    const source = sources[0];
    if (!source || !source.active) throw new Error("This source is missing or inactive.");
    authorizedSourceId = source.id;
    if (!source.feed_url) throw new Error("This source has no feed URL. It requires manual discovery.");

    const sourceHome = safePublicHttpsUrl(source.url || "");
    if (!sourceHome) throw new Error("The source homepage must be a valid public HTTPS URL.");
    const feedUrl = safeFeedUrl(source.feed_url);
    const approvedFeedHosts = new Set([sourceHome.hostname]);
    if (sourceHome.hostname === "www.grants.gov") approvedFeedHosts.add("api.grants.gov");
    if (sourceHome.hostname === "www.who.int") approvedFeedHosts.add("careers.who.int");
    if (source.name === "International Organization for Migration Careers" && sourceHome.hostname === "www.iom.int") approvedFeedHosts.add("fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com");
    if (source.name === "UNDP Careers" && sourceHome.hostname === "www.undp.org") approvedFeedHosts.add("estm.fa.em2.oraclecloud.com");
    if (sourceHome.hostname === "reliefweb.int" || sourceHome.hostname === "www.reliefweb.int") approvedFeedHosts.add("api.reliefweb.int");
    if (!approvedFeedHosts.has(new URL(feedUrl).hostname)) {
      throw new Error("The feed host must match the official source homepage or an approved API host.");
    }
    const reliefWebUrl = new URL(feedUrl);
    const isReliefWeb = reliefWebUrl.hostname === "api.reliefweb.int" && /^\/v2\/jobs\/?$/.test(reliefWebUrl.pathname);
    const isGrantsGov = reliefWebUrl.hostname === "api.grants.gov" && reliefWebUrl.pathname === "/v1/api/search2";
    const isWfpListing = source.name === "World Food Programme Careers" && sourceHome.hostname === "wd3.myworkdaysite.com" && reliefWebUrl.hostname === "wd3.myworkdaysite.com" && /^\/recruiting\/wfp\/job_openings\/?$/.test(reliefWebUrl.pathname);
    const isWfpWorkdayApi = source.name === "World Food Programme Careers" && sourceHome.hostname === "wd3.myworkdaysite.com" && reliefWebUrl.hostname === "wd3.myworkdaysite.com" && reliefWebUrl.pathname === "/wday/cxs/wfp/job_openings/jobs";
    const isUnicefListing = source.name === "UNICEF Careers" && sourceHome.hostname === "jobs.unicef.org" && reliefWebUrl.hostname === "jobs.unicef.org" && /^\/jobs\/search\/?$/.test(reliefWebUrl.pathname);
    const isIomListing = source.name === "International Organization for Migration Careers" && sourceHome.hostname === "www.iom.int" && reliefWebUrl.hostname === "fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com" && /^\/hcmUI\/CandidateExperience\/en\/sites\/CX_1001\/jobs\/?$/.test(reliefWebUrl.pathname);
    const isUndpOracleListing = source.name === "UNDP Careers" && sourceHome.hostname === "www.undp.org" && reliefWebUrl.hostname === "estm.fa.em2.oraclecloud.com" && /^\/hcmRestApi\/resources\/latest\/recruitingCEJobRequisitions\/?$/.test(reliefWebUrl.pathname);
    const isIomOracleListing = source.name === "International Organization for Migration Careers" && sourceHome.hostname === "www.iom.int" && reliefWebUrl.hostname === "fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com" && /^\/hcmRestApi\/resources\/latest\/recruitingCEJobRequisitions\/?$/.test(reliefWebUrl.pathname);
    const isUnitedNationsFeed = source.name === "United Nations Careers — Job Feed";
    let entries: Array<{ block?:string; title:string; itemLink:string; externalId:string; description:string; deadline:string|null; organization?:string; country?:string|null; location?:string|null; requirements?:string|null; eligibility?:string|null }>;
    const isUnescoListing = source.name === "UNESCO Careers" && sourceHome.hostname === "careers.unesco.org" && new URL(feedUrl).hostname === "careers.unesco.org" && new URL(feedUrl).pathname.startsWith("/go/All-jobs-openings/");
    if (isUndpOracleListing || isIomOracleListing) {
      const listingUrl = new URL(feedUrl);
      listingUrl.searchParams.set("onlyData", "true");
      listingUrl.searchParams.set("expand", "requisitionList");
      listingUrl.searchParams.set("finder", `findReqs;siteNumber=${isIomOracleListing ? "CX_1001" : "CX_1"},limit=200,offset=0,sortBy=POSTING_DATES_DESC`);
      const listingResponse = await fetch(listingUrl.toString(), { redirect:"manual", headers:{ "User-Agent":"OportiaOfficialListingDiscovery/1.0", Accept:"application/json" }, signal:AbortSignal.timeout(20000) });
      if (listingResponse.status >= 300 && listingResponse.status < 400) throw new Error("The official Oracle vacancy listing redirected. Update the feed URL to its final HTTPS endpoint.");
      if (!listingResponse.ok) throw new Error(`Oracle vacancy listing request failed (${listingResponse.status}).`);
      const payload = JSON.parse(await readLimitedText(listingResponse, 8_000_000));
      const listings = parseUndpOracleListing(payload);
      if (!listings.length) throw new Error("No official Oracle vacancy records were returned. No records were imported.");
      entries = listings.map(item => ({
        title:String(item.Title || ""),
        itemLink:isIomOracleListing
          ? `https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/${encodeURIComponent(String(item.Id))}`
          : `https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/${encodeURIComponent(String(item.Id))}`,
        externalId:String(item.Id),
        description:String((item as any).ShortDescriptionStr || ""),
        deadline:(item as any).PostingEndDate ? new Date(String((item as any).PostingEndDate)+"T23:59:59Z").toISOString() : null,
        organization:isIomOracleListing ? "International Organization for Migration" : "United Nations Development Programme",
        location:item.PrimaryLocation || undefined
      }));
    } else if (isIomListing) {
      const listingResponse = await fetch(feedUrl, { redirect:"manual", headers:{ "User-Agent":"OportiaOfficialListingDiscovery/1.0", Accept:"text/html" }, signal:AbortSignal.timeout(20000) });
      if (listingResponse.status >= 300 && listingResponse.status < 400) throw new Error("The official IOM listing redirected. Update the feed URL to its final HTTPS address.");
      if (!listingResponse.ok) throw new Error(`IOM listing request failed (${listingResponse.status}).`);
      if (!(listingResponse.headers.get("content-type") || "").toLowerCase().includes("text/html")) throw new Error("IOM did not return an HTML vacancy listing.");
      const html = await readLimitedText(listingResponse, 4_000_000);
      const listings = extractIomListings(html, feedUrl);
      if (!listings.length) throw new Error("No official IOM vacancy detail links were found. No records were imported.");
      entries = listings.map(item => ({ title:item.title, itemLink:item.url, externalId:item.externalId, description:item.description, deadline:item.deadline, location:item.location }));
    } else if (isUnicefListing) {
      const listingResponse = await fetch(feedUrl, { redirect:"manual", headers:{ "User-Agent":"OportiaOfficialListingDiscovery/1.0", Accept:"text/html" }, signal:AbortSignal.timeout(20000) });
      if (listingResponse.status >= 300 && listingResponse.status < 400) throw new Error("The official UNICEF listing redirected. Update the feed URL to its final HTTPS address.");
      if (!listingResponse.ok) throw new Error(`UNICEF listing request failed (${listingResponse.status}).`);
      if (!(listingResponse.headers.get("content-type") || "").toLowerCase().includes("text/html")) throw new Error("UNICEF did not return an HTML vacancy listing.");
      const html = await readLimitedText(listingResponse, 4_000_000);
      const listings = extractUnicefListings(html, feedUrl);
      if (!listings.length) throw new Error("No official UNICEF vacancy detail links were found. No records were imported.");
      entries = listings.map(item => ({ title:item.title, itemLink:item.url, externalId:item.externalId, description:item.description, deadline:item.deadline }));
    } else if (isWfpWorkdayApi) {
      const postings:any[] = [];
      for (let offset = 0; offset < 200; offset += 20) {
        const response = await fetch(feedUrl, { method:"POST", redirect:"manual", headers:{ "User-Agent":"OportiaOfficialListingDiscovery/1.0", Accept:"application/json", "Content-Type":"application/json" }, body:JSON.stringify({ appliedFacets:{}, limit:20, offset, searchText:"" }), signal:AbortSignal.timeout(20000) });
        if (response.status >= 300 && response.status < 400) throw new Error("The WFP Workday API redirected. Update the feed URL to its final HTTPS endpoint.");
        if (!response.ok) throw new Error("WFP Workday API request failed (" + response.status + ").");
        const payload = JSON.parse(await readLimitedText(response, 4000000));
        if (!Array.isArray(payload.jobPostings)) throw new Error("WFP Workday API returned an unexpected response.");
        postings.push(...payload.jobPostings);
        if (payload.jobPostings.length < 20 || postings.length >= Number(payload.total || 0)) break;
      }
      if (!postings.length) throw new Error("WFP Workday returned no public vacancies. No records were imported.");
      entries = postings.map((item:any) => {
        const path = String(item.externalPath || "");
        const url = normalizeWfpExternalPath(path);
        return { title:plainText(String(item.title || "")), itemLink:url, externalId:path || String(item.title || ""), description:plainText(String(item.title || "")) + ". Official WFP vacancy listing; open the source notice for full duties, eligibility and application instructions.", deadline:null, organization:"World Food Programme", location:plainText(String(item.locationsText || "")) || undefined };
      });
    } else if (isWfpListing) {
      const listingResponse = await fetch(feedUrl, { redirect:"manual", headers:{ "User-Agent":"OportiaOfficialListingDiscovery/1.0", Accept:"text/html" }, signal:AbortSignal.timeout(20000) });
      if (listingResponse.status >= 300 && listingResponse.status < 400) throw new Error("The official WFP Workday listing redirected. Update the feed URL to its final HTTPS address.");
      if (!listingResponse.ok) throw new Error(`WFP listing request failed (${listingResponse.status}).`);
      if (!(listingResponse.headers.get("content-type") || "").toLowerCase().includes("text/html")) throw new Error("WFP did not return an HTML vacancy listing.");
      const html = await readLimitedText(listingResponse, 4_000_000);
      const listings = extractWfpListings(html, feedUrl);
      if (!listings.length) throw new Error("No official WFP vacancy detail links were found. No records were imported.");
      entries = listings.map(item => ({ title:item.title, itemLink:item.url, externalId:item.externalId, description:item.description, deadline:item.deadline, location:item.location }));
    } else if (isUnescoListing) {
      const listingResponse = await fetch(feedUrl, { redirect:"manual", headers:{ "User-Agent":"OportiaOfficialListingDiscovery/1.0", Accept:"text/html" }, signal:AbortSignal.timeout(15000) });
      if (listingResponse.status >= 300 && listingResponse.status < 400) throw new Error("The official UNESCO listing redirected. Update the feed URL to its final HTTPS address.");
      if (!listingResponse.ok) throw new Error(`UNESCO listing request failed (${listingResponse.status}).`);
      if (!(listingResponse.headers.get("content-type") || "").toLowerCase().includes("text/html")) throw new Error("UNESCO did not return an HTML vacancy listing.");
      const html = await readLimitedText(listingResponse, 2_000_000);
      const listings = extractUnescoListings(html, feedUrl);
      if (!listings.length) throw new Error("No official UNESCO vacancy detail links were found. No records were imported.");
      entries = listings.map(item => ({ title:item.title, itemLink:item.url, externalId:item.externalId, description:item.description, deadline:item.deadline, location:item.location }));
    } else if (isGrantsGov) {
      const apiResponse = await fetch(feedUrl, { method:"POST", redirect:"manual", headers:{ "User-Agent":"OportiaOpportunityDiscovery/1.0", Accept:"application/json", "Content-Type":"application/json" }, body:JSON.stringify({ rows:100, startRecordNum:0, oppStatuses:"posted" }), signal:AbortSignal.timeout(20000) });
      if (apiResponse.status >= 300 && apiResponse.status < 400) throw new Error("The Grants.gov API redirected. Update it to the final HTTPS endpoint.");
      if (!apiResponse.ok) throw new Error(`Grants.gov API request failed (${apiResponse.status}).`);
      const raw = await readLimitedText(apiResponse, 8_000_000);
      const payload = JSON.parse(raw);
      const hits = payload?.data?.oppHits;
      if (payload?.errorcode !== 0 || !Array.isArray(hits)) throw new Error("Grants.gov returned an unexpected API response.");
      entries = hits.filter((hit:any) => {
        const close = hit.closeDate ? new Date(hit.closeDate) : null;
        return !!close && !Number.isNaN(close.getTime()) && close.getTime() >= Date.now();
      }).map((hit:any) => {
        const close = new Date(hit.closeDate);
        return {
          title:plainText(String(hit.title || "")),
          itemLink:`https://www.grants.gov/search-results-detail/${encodeURIComponent(String(hit.id))}`,
          externalId:String(hit.id || hit.number || ""),
          description:`Official Grants.gov opportunity ${String(hit.number || "")} from ${String(hit.agencyName || "the listed federal agency")}. Review the official notice for complete scope, eligibility, required documents, award details and current closing date.`,
          deadline:close && !Number.isNaN(close.getTime()) ? close.toISOString() : null,
          organization:String(hit.agencyName || "U.S. Federal Government"),
          country:"United States",
          requirements:"Review the official Grants.gov notice and application package for eligibility, required documents and submission instructions."
        };
      });
      if (!entries.length) throw new Error("Grants.gov returned no currently posted opportunities.");
    } else if (isReliefWeb) {
      const appname = reliefWebUrl.searchParams.get("appname") || "";
      if (!appname || /YOUR_APPROVED|REPLACE-WITH|placeholder/i.test(appname)) throw new Error("Add the ReliefWeb-approved appname to this source before discovering jobs. Apply at https://apidoc.reliefweb.int/.");
      const jobs = [];
      for (let offset = 0; offset < 500; offset += 100) {
        const apiResponse = await fetch(feedUrl, { method:"POST", redirect:"manual", headers:{ "User-Agent":"OportiaOpportunityDiscovery/1.0", Accept:"application/json", "Content-Type":"application/json" }, body:JSON.stringify({ preset:"latest", profile:"full", limit:100, offset, sort:["date:desc"] }), signal:AbortSignal.timeout(20000) });
        if (apiResponse.status >= 300 && apiResponse.status < 400) throw new Error("The configured API endpoint redirected. Update it to the final HTTPS endpoint before discovery.");
        if (!apiResponse.ok) throw new Error(`ReliefWeb API request failed (${apiResponse.status}). Check that the appname is approved and try again.`);
        const raw = await readLimitedText(apiResponse, 8_000_000);
        if (!raw.trim()) throw new Error("The ReliefWeb response is empty.");
        const payload = JSON.parse(raw);
        if (!payload || !Array.isArray(payload.data)) throw new Error("ReliefWeb returned an unexpected response format.");
        jobs.push(...normalizeReliefWebResponse(payload));
        if (payload.data.length < 100) break;
      }
      if (!jobs.length) throw new Error("The ReliefWeb API returned no valid job listings. Check the appname and API response.");
      entries = jobs.map(job => ({ title:job.title, itemLink:job.url, externalId:job.externalId, description:job.description, deadline:job.deadline, organization:job.organization, country:job.country, location:job.location, requirements:job.applicationRequirements }));
    } else {
      if (reliefWebUrl.hostname === "api.reliefweb.int") throw new Error("ReliefWeb source must use the /v2/jobs endpoint.");
      const feedResponse = await fetch(feedUrl, { redirect:"manual", headers: { "User-Agent": "OportiaOpportunityDiscovery/1.0", Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" }, signal: AbortSignal.timeout(15000) });
      if (feedResponse.status >= 300 && feedResponse.status < 400) throw new Error("The configured feed redirected. Update it to the final HTTPS feed URL before discovery.");
      if (!feedResponse.ok) throw new Error(`Feed request failed (${feedResponse.status}).`);
      const xml = await readLimitedText(feedResponse, 8_000_000);
      if (!xml.trim()) throw new Error("The feed is empty.");
      const blocks = [...xml.matchAll(/<(?:[\w-]+:)?item\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?item\s*>/gi)].map(match => match[1]);
      const atomEntries = blocks.length ? blocks : [...xml.matchAll(/<(?:[\w-]+:)?entry\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?entry\s*>/gi)].map(match => match[1]);
      if (!atomEntries.length) throw new Error("No RSS items or Atom entries were found in this feed.");
      entries = atomEntries.map(block => {
        const itemLink = plainText(linkFor(block));
        const description = plainText(tag(block,"description") || tag(block,"summary") || tag(block,"content")).slice(0,12000);
        const deadlineRaw = tag(block, "application_deadline") || tag(block, "deadline") || tag(block, "closing_date");
        const deadlineDate = deadlineRaw ? new Date(deadlineRaw) : null;
        const metadataDeadline = isUnitedNationsFeed ? extractFeedDeadline(description) : null;
        const department = isUnitedNationsFeed ? extractFeedField(description, "Department/Office", ["Duty Station", "Staffing Exercise", "Recruitment Type", "Posted Date", "Deadline"]) : null;
        const dutyStation = isUnitedNationsFeed ? extractFeedField(description, "Duty Station", ["Staffing Exercise", "Recruitment Type", "Posted Date", "Deadline"]) : null;
        return {
          block,
          title:plainText(tag(block,"title")),
          itemLink,
          externalId:plainText(tag(block,"guid") || tag(block,"id") || itemLink),
          description,
          deadline:deadlineDate && !Number.isNaN(deadlineDate.getTime()) ? deadlineDate.toISOString() : metadataDeadline,
          organization:plainText(tag(block,"organization") || tag(block,"author") || tag(block,"creator")) || department || (isUnitedNationsFeed ? "United Nations" : undefined),
          location:dutyStation || undefined
        };
      });
    }

    const categoryResponse = await fetch(`${SUPABASE_URL}/rest/v1/categories?select=id,name`, { headers });
    const categories = categoryResponse.ok ? await categoryResponse.json() : [];
    const preferred = (source.categories || []).map((name: string) => categories.find((item: any) => item.name.toLowerCase() === name.toLowerCase())).find(Boolean);
    requestedCount = entries.length;
    receivedCount = entries.length;
    // Read all existing records for this source in bounded pages. A single 5,000-row
    // query silently misses older identities once a source grows beyond that size.
    const existing:any[] = [];
    const identityPageSize = 1000;
    for (let offset = 0; offset <= 50000; offset += identityPageSize) {
      const identityResponse = await fetch(`${SUPABASE_URL}/rest/v1/opportunities?source_id=eq.${encodeURIComponent(input.sourceId)}&select=id,external_item_id,canonical_url,source_url,status,publication_status,verification_status,created_at,updated_at,application_deadline&order=id.asc&limit=${identityPageSize}&offset=${offset}`, { headers });
      if (!identityResponse.ok) throw new Error("Could not check existing feed records for duplicates.");
      const page = await identityResponse.json();
      if (!Array.isArray(page)) throw new Error("The source identity lookup returned an unexpected response.");
      if (offset === 50000 && page.length) throw new Error("This source has more than 50,000 records. Pause and review its import history before running another discovery batch.");
      existing.push(...page);
      if (page.length < identityPageSize) break;
    }
    const knownIds = new Set(existing.map((row:any)=>row.external_item_id).filter(Boolean));
    let revalidated = 0;
    if (isUnitedNationsFeed) {
      // Repair older UN Careers drafts that were imported before the date-time
      // deadline parser handled the feed's "23:59:59 PM (New York time)" format.
      // Only touch still-private pending drafts, in small rotating batches.
      const existingById = new Map(existing.filter((row:any)=>row.external_item_id).map((row:any)=>[String(row.external_item_id),row]));
      const refreshEntries = entries.filter(entry => {
        const row:any = existingById.get(String(entry.externalId));
        return row && row.status === "draft" && row.publication_status === "draft" &&
          row.verification_status === "pending" && entry.deadline &&
          row.application_deadline !== entry.deadline;
      }).sort((left,right) => {
        const leftRow:any = existingById.get(String(left.externalId));
        const rightRow:any = existingById.get(String(right.externalId));
        return (Date.parse(leftRow.updated_at || leftRow.created_at || "") || 0) -
          (Date.parse(rightRow.updated_at || rightRow.created_at || "") || 0);
      }).slice(0, 50);
      for (const entry of refreshEntries) {
        const row:any = existingById.get(String(entry.externalId));
        const updateUrl = SUPABASE_URL + "/rest/v1/opportunities?id=eq." + encodeURIComponent(String(row.id)) + "&status=eq.draft&publication_status=eq.draft&verification_status=eq.pending";
        const update = await fetch(updateUrl, {
          method:"PATCH",
          headers:{ ...headers, "Content-Type":"application/json", Prefer:"return=representation" },
          body:JSON.stringify({ application_deadline:entry.deadline, updated_at:new Date().toISOString() })
        });
        if (!update.ok) throw new Error("Could not safely refresh existing United Nations draft " + entry.externalId + ".");
        const changed = await update.json();
        if (Array.isArray(changed) && changed.length) revalidated++;
      }
    }
    if (isUndpOracleListing || isIomOracleListing) {
      // Re-fetch a bounded slice of existing untouched drafts and new vacancies.
      // Existing records are refreshed separately and never block new imports.
      const existingById = new Map(existing.filter((row:any)=>row.external_item_id).map((row:any)=>[String(row.external_item_id),row]));
      const refreshEntries = entries.filter(entry => {
        const row:any = existingById.get(String(entry.externalId));
        return row && row.status === "draft" && row.publication_status === "draft" && row.verification_status === "pending";
      }).sort((left, right) => {
        const leftRow:any = existingById.get(String(left.externalId));
        const rightRow:any = existingById.get(String(right.externalId));
        const leftTime = Date.parse(leftRow.updated_at || leftRow.created_at || "") || 0;
        const rightTime = Date.parse(rightRow.updated_at || rightRow.created_at || "") || 0;
        return leftTime - rightTime;
      }).slice(0, 25);
      const newEntries = entries.filter(entry => !knownIds.has(entry.externalId)).slice(0, 25);
      const detailCandidates = [...refreshEntries, ...newEntries];
      const detailUrl = (id:string) => {
        const url = new URL(feedUrl);
        url.pathname = "/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails";
        url.searchParams.set("expand", "all");
        url.searchParams.set("onlyData", "true");
        url.searchParams.set("finder", `ById;Id="${id}",siteNumber=${isIomOracleListing ? "CX_1001" : "CX_1"}`);
        return url.toString();
      };
      const detailed = await Promise.all(detailCandidates.map(async entry => {
        const response = await fetch(detailUrl(entry.externalId), { redirect:"manual", headers:{ "User-Agent":"OportiaOfficialListingDiscovery/1.0", Accept:"application/json" }, signal:AbortSignal.timeout(20000) });
        if (response.status >= 300 && response.status < 400) throw new Error("A UNDP vacancy detail request redirected. No partial import was attempted.");
        if (!response.ok) throw new Error(`UNDP vacancy detail request failed (${response.status}). No partial import was attempted.`);
        const payload = JSON.parse(await readLimitedText(response, 4_000_000));
        const detail = payload?.items?.[0];
        if (!detail) throw new Error(`UNDP vacancy detail ${entry.externalId} was unavailable. No partial import was attempted.`);
        return normalizeUndpOracleDetail(detail, isIomOracleListing ? "https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com" : "https://estm.fa.em2.oraclecloud.com", isIomOracleListing ? "CX_1001" : "CX_1", isIomOracleListing ? "International Organization for Migration" : "United Nations Development Programme");
      }));
      for (const detail of detailed) {
        const current:any = existingById.get(String(detail.externalId));
        if (!current || current.status !== "draft" || current.publication_status !== "draft" || current.verification_status !== "pending") continue;
        const patch:any = {
          title: detail.title,
          description: meaningfulFeedDescription(detail.description, source.name),
          source_url: detail.itemLink,
          canonical_url: detail.itemLink,
          application_url: detail.itemLink,
          updated_at: new Date().toISOString()
        };
        if (detail.deadline) patch.application_deadline = detail.deadline;
        if (detail.location) patch.location = detail.location;
        if (detail.requirements) patch.application_requirements = detail.requirements;
        if (detail.eligibility) patch.eligibility = detail.eligibility;
        const updateUrl = SUPABASE_URL + "/rest/v1/opportunities?id=eq." + encodeURIComponent(String(current.id)) + "&status=eq.draft&publication_status=eq.draft&verification_status=eq.pending";
        const update = await fetch(updateUrl, {
          method:"PATCH",
          headers:{ ...headers, "Content-Type":"application/json", Prefer:"return=representation" },
          body:JSON.stringify(patch)
        });
        if (!update.ok) throw new Error("Could not safely refresh existing Oracle draft " + detail.externalId + ".");
        const changed = await update.json();
        if (Array.isArray(changed) && changed.length) revalidated++;
      }
      entries.splice(0, entries.length, ...detailed.filter(detail => !knownIds.has(detail.externalId)));
    }
    const knownUrls = new Set(existing.map((row:any)=>canonicalUrlKey(row.canonical_url||row.source_url||"")).filter(Boolean));
    let skipped = 0, invalid = 0, expired = 0;
    const rows: any[] = [];
    for (const entry of entries.slice(0, 500)) {
      const title = cleanFeedTitle(entry.title);
      const itemLink = normalizeFeedItemUrl(entry.itemLink, approvedFeedHosts);
      const externalId = entry.externalId && entry.externalId !== entry.itemLink ? entry.externalId : (itemLink || "");
      if (isPastDeadlineDay(entry.deadline)) { expired++; continue; }
      if (!title || !itemLink || !externalId) { invalid++; continue; }
      const urlKey=canonicalUrlKey(itemLink);
      if (knownIds.has(externalId) || (urlKey&&knownUrls.has(urlKey))) { skipped++; continue; }
      const description = meaningfulFeedDescription(entry.description, source.name);
      const categoryName = (source.categories || [])[0] || "Opportunity";
      const classificationText = `${source.name} ${categoryName} ${title} ${entry.description}`;
      const type = isReliefWeb || /\b(job|jobs|career|careers|vacanc|employment)\b/i.test(classificationText) ? "Job" : /scholar|bursar|education award/i.test(classificationText) ? "Scholarship" : /\b(grant|funding|seed fund)\b/i.test(classificationText) ? "Grant" : /fellow(ship)?/i.test(classificationText) ? "Fellowship" : /competition|contest|challenge|prize/i.test(classificationText) ? "Competition" : "Opportunity";
      const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 65) || "opportunity"}-${crypto.randomUUID().slice(0, 8)}`;
      rows.push({ title, slug, organization: entry.organization || source.name, description, opportunity_type: type, category_id: preferred?.id || null, application_url: itemLink, source_url: itemLink, canonical_url: itemLink, external_item_id: externalId, source_id: source.id, application_deadline: entry.deadline, country:entry.country || null, location:entry.location || null, application_requirements:entry.requirements || null, eligibility:entry.eligibility || null, verification_status: "pending", status: "draft", publication_status: "draft", discovered_at: new Date().toISOString() });
      knownIds.add(externalId);if(urlKey)knownUrls.add(urlKey);
    }
    let inserted = 0;
    for (let index = 0; index < rows.length; index += 100) {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/opportunities`, { method: "POST", headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(rows.slice(index, index + 100)) });
      if (!response.ok) throw new Error(`Import stopped after ${inserted} records: ${(await response.text()).slice(0, 500)}`);
      inserted += rows.slice(index, index + 100).length;
      insertedCount = inserted;
    }
    await fetch(`${SUPABASE_URL}/rest/v1/oportia_sources?id=eq.${input.sourceId}`, { method: "PATCH", headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ last_checked_at: new Date().toISOString() }) });
    let runLogged = false;
    try {
      const logResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/record_admin_source_import_run`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          p_source_id: source.id,
          p_run_status: "completed",
          p_requested_count: entries.length,
          p_received_count: entries.length,
          p_inserted_count: inserted,
          p_error_message: null,
          p_metadata: { skipped, invalid, expired, revalidated, importer: "admin-discovery-v2-safe-revalidation" }
        })
      });
      runLogged = logResponse.ok;
    } catch {
      // Import success must not be misreported as failure if observability is temporarily unavailable.
    }
    const logNote = runLogged ? "" : " Import completed, but its run-history record could not be saved.";
    const result: OutputType = { inserted, skipped, invalid, expired, sourceName: source.name, runLogged, message: `Discovery complete: ${inserted} new drafts, ${revalidated} existing drafts refreshed, ${skipped} duplicates skipped, ${expired} expired entries skipped, ${invalid} invalid entries skipped. Nothing was published.${logNote}` };
    return new Response(superjson.stringify(result), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Feed discovery failed.";
    if (adminHeaders && authorizedSourceId) {
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/rpc/record_admin_source_import_run`, {
          method: "POST",
          headers: { ...adminHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({
            p_source_id: authorizedSourceId,
            p_run_status: insertedCount > 0 ? "partial" : "failed",
            p_requested_count: requestedCount,
            p_received_count: receivedCount,
            p_inserted_count: insertedCount,
            p_error_message: message,
            p_metadata: { importer: "admin-discovery-v2-safe-revalidation", outcome: insertedCount > 0 ? "partial" : "failed" }
          })
        });
      } catch {
        // Preserve the original discovery error if run-history logging is unavailable.
      }
    }
    return new Response(superjson.stringify({ error: message }), { status: error instanceof RequestBodyTooLargeError ? 413 : 400, headers: { "Content-Type": "application/json" } });
  }
}
