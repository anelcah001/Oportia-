import superjson from "superjson";
import { readLimitedRequestText, RequestBodyTooLargeError } from "../helpers/readLimitedRequestText";
import { schema, EnrichmentResult } from "./enrich_POST.schema";
import { safePublicHttpsUrl } from "../helpers/safeUrl";
import { readLimitedText } from "../helpers/readLimitedText";
import { isJavaScriptApplicationShell, extractInspiraJob } from "../helpers/officialPageExtraction";
const SUPABASE_URL="https://cnmnhqeewmxyjcncmriu.supabase.co";
const SUPABASE_KEY="sb_publishable_2Z4QJwfkPoT8JpHFcIGQHQA_7v5EGTq9";
function plain(value:string){return value.replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&nbsp;/g," ").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g," ").trim();}
function meta(html:string,key:string){const tags=html.split("<meta");for(const tag of tags){if(tag.toLowerCase().includes(key.toLowerCase())){const match=tag.match(/content="([^"]+)"/i);if(match)return plain(match[1]);}}return "";}
export async function handle(request:Request){
 try{
  const input=schema.parse(superjson.parse(await readLimitedRequestText(request)));const authorization=request.headers.get("Authorization")||"";
  if(!authorization.startsWith("Bearer "))return new Response(superjson.stringify({error:"Administrator sign-in required."}),{status:401});
  const headers={apikey:SUPABASE_KEY,Authorization:authorization};
  const auth=await fetch(SUPABASE_URL+"/auth/v1/user",{headers});if(!auth.ok)return new Response(superjson.stringify({error:"Session expired. Sign in again."}),{status:401});
  const user=await auth.json();const pr=await fetch(SUPABASE_URL+"/rest/v1/profiles?id=eq."+encodeURIComponent(user.id)+"&select=role&limit=1",{headers});const profiles=pr.ok?await pr.json():[];
  if(profiles[0]?.role!=="admin")return new Response(superjson.stringify({error:"Administrator access required."}),{status:403});
  const rr=await fetch(SUPABASE_URL+"/rest/v1/opportunities?id=eq."+input.opportunityId+"&verification_status=eq.pending&select=id,title,description,application_url,source_url,canonical_url,source_id&limit=1",{headers});
  if(!rr.ok)throw new Error("Could not load pending opportunity.");const rows=await rr.json();if(!rows[0])throw new Error("This record is no longer pending review.");
  if(!rows[0].source_id)throw new Error("This opportunity has no linked official source; review it manually.");
  const sourceResponse=await fetch(SUPABASE_URL+"/rest/v1/oportia_sources?id=eq."+encodeURIComponent(rows[0].source_id)+"&select=url,name&limit=1",{headers});
  if(!sourceResponse.ok)throw new Error("Could not confirm the official source homepage.");
  const sourceRows=await sourceResponse.json();const source=sourceRows[0]||{};
  const officialHome=safePublicHttpsUrl(source.url||"");
  let target=safePublicHttpsUrl(rows[0].source_url||rows[0].application_url||rows[0].canonical_url||"");
  if(!officialHome||!target||target.hostname!==officialHome.hostname)throw new Error("For safety, page analysis is limited to the official source's own hostname. Review other application domains manually.");
  let response=await fetch(target,{redirect:"manual",headers:{"User-Agent":"OportiaOfficialPageReview/1.0",Accept:"text/html"},signal:AbortSignal.timeout(10000)});
  if(response.status>=300&&response.status<400)throw new Error("This page redirects. Open it manually and confirm the destination before analysis.");
  if(!response.ok)throw new Error("Official page returned HTTP "+response.status+".");
  if(!(response.headers.get("content-type")||"").toLowerCase().includes("text/html"))throw new Error("The source did not return an HTML page.");
  let html=await readLimitedText(response,1000000);if(!html.trim())throw new Error("Page is empty.");
  if(isJavaScriptApplicationShell(html)){
    const isUnFeed=source.name==="United Nations Careers — Job Feed"&&officialHome.hostname==="careers.un.org";
    const jobId=(rows[0].description||"").match(/\bJob ID\s*:\s*(\d{5,7})\b/i)?.[1];
    if(!isUnFeed||!jobId)throw new Error("This official page is rendered by a JavaScript application and no approved server-rendered alternative was identified. No facts were extracted.");
    const inspiraUrl="https://inspira.un.org/psc/UNCAREERS/EMPLOYEE/HRMS/c/UN_CUSTOMIZATIONS.UN_JOB_DETAIL.GBL?Action=A&JobOpeningId="+jobId+"&Page=UN_JOB_DETAIL&PostingSeq=1";
    target=safePublicHttpsUrl(inspiraUrl);
    if(!target||target.hostname!=="inspira.un.org")throw new Error("The official alternative URL failed safety validation.");
    response=await fetch(target,{redirect:"manual",headers:{"User-Agent":"OportiaOfficialPageReview/1.0",Accept:"text/html"},signal:AbortSignal.timeout(10000)});
    if(response.status>=300&&response.status<400)throw new Error("The official Inspira page redirected. No facts were extracted.");
    if(!response.ok)throw new Error("Official Inspira page returned HTTP "+response.status+".");
    if(!(response.headers.get("content-type")||"").toLowerCase().includes("text/html"))throw new Error("The official Inspira source did not return HTML.");
    html=await readLimitedText(response,1000000);
    const job=extractInspiraJob(html);
    if(!job.title||!job.description)throw new Error("The official Inspira page did not contain the expected job-detail fields. No facts were extracted.");
    const result:EnrichmentResult={sourceUrl:target.toString(),pageTitle:job.title,description:job.description,organization:job.organization,deadline:job.deadline,eligibility:job.eligibility,benefits:null,requirements:job.requirements,notes:["Extracted from the official UN Inspira job-detail page using the job ID in the official UN Careers feed.","Education, work-experience and language sections are copied as application requirements; review the full official posting before publication.","Eligibility is a separate special-notice section and may include general policy text; verify whether it applies to this vacancy.","Benefits were not confidently extracted.","All extracted fields are suggestions, not verification or automatic approval."]};
    return new Response(superjson.stringify(result),{headers:{"Content-Type":"application/json"}});
  }
  const titleMatch=html.match(/<title[^>]*>(.*?)<\/title>/i);const pageTitle=titleMatch?plain(titleMatch[1]):meta(html,"og:title")||null;
  const description=meta(html,"description")||meta(html,"og:description")||null;
  const text=plain(html).slice(0,40000);
  const deadlineMatch=text.match(/(?:application deadline|closing date|apply before|deadline)\s*[:\-]?\s*([A-Z][a-z]+\s+\d{1,2},?\s+\d{4}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/i);
  const eligibilityMatch=text.match(/(?:eligibility|who can apply)\s*[:\-]?\s*(.{30,500}?)(?=\s(?:how to apply|benefits|deadline|requirements)\b|$)/i);
  const benefitMatch=text.match(/(?:salary|stipend|benefits|funding|award)\s*[:\-]?\s*(.{20,350}?)(?=\s(?:eligibility|how to apply|requirements|deadline)\b|$)/i);
  const requirementMatch=text.match(/(?:application requirements|required documents|how to apply)\s*[:\-]?\s*(.{30,500}?)(?=\s(?:eligibility|benefits|deadline|contact)\b|$)/i);
  const result:EnrichmentResult={sourceUrl:target.toString(),pageTitle,description,organization:null,deadline:deadlineMatch?.[1]||null,eligibility:eligibilityMatch?.[1]||null,benefits:benefitMatch?.[1]||null,requirements:requirementMatch?.[1]||null,notes:["These are page-text suggestions, not verified facts. Confirm every value on the official page before saving or publishing.",...(!description?["No page description detected."]:[]),...(!deadlineMatch?["No reliable deadline detected."]:[]),...(!eligibilityMatch?["Eligibility not confidently detected."]:[]),...(!benefitMatch?["Funding or benefits not confidently detected."]:[]),...(!requirementMatch?["Requirements not confidently detected."]:[])]};
  return new Response(superjson.stringify(result),{headers:{"Content-Type":"application/json"}});
 }catch(error){return new Response(superjson.stringify({error:error instanceof Error?error.message:"Official page analysis failed."}),{status:error instanceof RequestBodyTooLargeError?413:400,headers:{"Content-Type":"application/json"}});}
}
