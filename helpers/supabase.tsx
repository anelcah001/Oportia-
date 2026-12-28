import { safePublicHttpsUrl } from "./safeUrl";
import { canonicalUrlKey } from "./urlIdentity";
import { activeOpportunityDeadlineFilter } from "./deadline";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://cnmnhqeewmxyjcncmriu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_2Z4QJwfkPoT8JpHFcIGQHA_7v5EGTq9";
const SESSION_KEY = "oportia.auth.session";
const PKCE_VERIFIER_KEY = "oportia.auth.pkce_verifier";
const AUTH_FLOW_KEY = "oportia.auth.flow";

function safeNextPath(value?: string) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

function authCallbackUrl(nextPath = "/") {
  const callback = new URL("/auth/callback", window.location.origin);
  callback.searchParams.set("next", safeNextPath(nextPath));
  return callback.toString();
}

async function createPkceChallenge(flow: "oauth" | "signup" | "recovery") {
  const random = crypto.getRandomValues(new Uint8Array(32));
  const verifier = btoa(String.fromCharCode(...random)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challengeBytes = new Uint8Array(digest);
  const challenge = btoa(String.fromCharCode(...challengeBytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  sessionStorage.setItem(PKCE_VERIFIER_KEY, verifier);
  sessionStorage.setItem(AUTH_FLOW_KEY, flow);
  return challenge;
}

function clearPkceFlow() {
  sessionStorage.removeItem(PKCE_VERIFIER_KEY);
  sessionStorage.removeItem(AUTH_FLOW_KEY);
}

type RequestOptions = RequestInit & { query?: Record<string, string> };

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(session: unknown) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

async function request(path: string, options: RequestOptions = {}) {
  const url = new URL(`${SUPABASE_URL}${path}`);
  Object.entries(options.query || {}).forEach(([key, value]) => url.searchParams.set(key, value));
  const session = readSession();
  const headers = new Headers(options.headers || {});
  headers.set("apikey", SUPABASE_PUBLISHABLE_KEY);
  headers.set("Authorization", `Bearer ${session?.access_token || SUPABASE_PUBLISHABLE_KEY}`);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  let response = await fetch(url.toString(), { ...options, headers });
  if (response.status === 401 && session?.refresh_token && !path.includes("/auth/v1/token")) {
    const refreshed = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
    if (refreshed.ok) {
      const nextSession = await refreshed.json(); saveSession(nextSession);
      headers.set("Authorization", `Bearer ${nextSession.access_token}`);
      response = await fetch(url.toString(), { ...options, headers });
    } else saveSession(null);
  }
  const text = await response.text();
  let data: any = null;
  if (text) { try { data = JSON.parse(text); } catch { data = { message: text }; } }
  if (!response.ok) throw new Error(data?.msg || data?.message || data?.error_description || data?.error || `Request failed (${response.status})`);
  return data;
}

export const supabase = {
  getSession: readSession,
  getOpportunities: (search = "", categoryId = "", offset = 0, pageSize = 60) => {
    // Keep PostgREST range parameters valid even if a future caller supplies NaN or Infinity.
    const safePageSize = Number.isFinite(pageSize) ? Math.max(1, Math.min(100, Math.floor(pageSize))) : 60;
    const safeOffset = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
    const query: Record<string, string> = {
      select: "id,title,slug,organization,description,opportunity_type,country,location,eligibility,eligible_countries,benefits,funding_details,application_requirements,application_url,application_deadline,is_remote,is_featured,verification_status,source_url,category_id",
      publication_status: "eq.published",
      verification_status: "eq.verified",
      status: "eq.published",
      or: activeOpportunityDeadlineFilter(),
      order: "application_deadline.asc.nullslast,created_at.desc,id.asc",
      limit: String(safePageSize),
      offset: String(safeOffset),
    };
    if (categoryId) query.category_id = `eq.${categoryId}`;
    if (search.trim()) { const term=search.trim().slice(0,80).replace(/[^\p{L}\p{N}\s-]/gu," ").replace(/\s+/g," ").trim(); if(term)query.or = `(title.ilike.*${term}*,organization.ilike.*${term}*,description.ilike.*${term}*,country.ilike.*${term}*,opportunity_type.ilike.*${term}*)`; }
    return request("/rest/v1/opportunities", { query });
  },
  getCategories: () => request("/rest/v1/categories", { query: { select: "id,name,slug,sort_order", order: "sort_order.asc,name.asc" } }),
  getOpportunity: async (identifier: string) => { let decoded = identifier; try { decoded = decodeURIComponent(identifier); } catch {} const safe = decoded.trim().replace(/\/$/, "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 100); if (!safe) return []; const filters = { select: "*", publication_status: "eq.published", verification_status: "eq.verified", status: "eq.published", limit: "1" }; const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safe); if (isUuid) return request("/rest/v1/opportunities", { query: { ...filters, id: `eq.${safe}` } }); return request("/rest/v1/opportunities", { query: { ...filters, slug: `eq.${safe}` } }); },
  signIn: async (email: string, password: string) => {
    const data = await request("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) });
    saveSession(data);
    return data;
  },
  signInWithGoogle: async (nextPath = "/") => {
    const challenge = await createPkceChallenge("oauth");
    const authorizeUrl = new URL(`${SUPABASE_URL}/auth/v1/authorize`);
    authorizeUrl.searchParams.set("provider", "google");
    authorizeUrl.searchParams.set("redirect_to", authCallbackUrl(nextPath));
    authorizeUrl.searchParams.set("code_challenge", challenge);
    authorizeUrl.searchParams.set("code_challenge_method", "s256");
    window.location.assign(authorizeUrl.toString());
  },
  signUp: async (email: string, password: string, fullName: string, nextPath = "/") => {
    const codeChallenge = await createPkceChallenge("signup");
    try {
      const data = await request(`/auth/v1/signup?redirect_to=${encodeURIComponent(authCallbackUrl(nextPath))}`, {
        method: "POST",
        body: JSON.stringify({ email, password, data: { full_name: fullName }, code_challenge: codeChallenge, code_challenge_method: "s256" }),
      });
      if (data?.access_token) {
        saveSession(data);
        clearPkceFlow();
      }
      return data;
    } catch (error) {
      clearPkceFlow();
      throw error;
    }
  },
  requestPasswordReset: async (email: string) => {
    const codeChallenge = await createPkceChallenge("recovery");
    try {
      return await request(`/auth/v1/recover?redirect_to=${encodeURIComponent(`${window.location.origin}/auth/callback`)}`, {
        method: "POST",
        body: JSON.stringify({ email, code_challenge: codeChallenge, code_challenge_method: "s256" }),
      });
    } catch (error) {
      clearPkceFlow();
      throw error;
    }
  },
  updatePassword: (password: string) => request("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password }) }),
  completeAuthCallback: async () => {
    const query = new URLSearchParams(window.location.search);
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const error = query.get("error_description") || query.get("error") || params.get("error_description") || params.get("error");
    if (error) {
      clearPkceFlow();
      throw new Error(error.replace(/\+/g, " "));
    }
    const code = query.get("code");
    if (code) {
      const verifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
      const storedFlow = sessionStorage.getItem(AUTH_FLOW_KEY);
      const authFlow = storedFlow === "signup" || storedFlow === "recovery" ? storedFlow : "oauth";
      if (!verifier) {
        clearPkceFlow();
        throw new Error("Your secure sign-in session expired. Please restart the account confirmation or recovery flow.");
      }
      let session;
      try {
        session = await request("/auth/v1/token?grant_type=pkce", {
          method: "POST",
          body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
        });
      } catch (error) {
        clearPkceFlow();
        throw error;
      }
      clearPkceFlow();
      saveSession(session);
      const user = session.user || await request("/auth/v1/user");
      saveSession({ ...session, user });
      window.history.replaceState({}, document.title, window.location.pathname);
      return { type: authFlow, user, nextPath: safeNextPath(query.get("next") || "/") };
    }
    const accessToken = params.get("access_token");
    if (!accessToken) throw new Error("This email link is invalid or has expired. Request a new one.");
    const session = { access_token: accessToken, refresh_token: params.get("refresh_token"), token_type: params.get("token_type") || "bearer", expires_in: Number(params.get("expires_in") || 3600), expires_at: Math.floor(Date.now()/1000) + Number(params.get("expires_in") || 3600) };
    saveSession(session);
    const user = await request("/auth/v1/user");
    saveSession({ ...session, user });
    return { type: params.get("type"), user, nextPath: safeNextPath(query.get("next") || "/") };
  },
  signOut: async () => {
    try { await request("/auth/v1/logout", { method: "POST" }); } finally { saveSession(null); }
  },
  getUser: () => request("/auth/v1/user"),
  getProfile: () => {
    const userId = readSession()?.user?.id;
    if (!userId) return Promise.resolve([]);
    return request("/rest/v1/profiles", { query: { select: "id,full_name,country,bio,avatar_url,role,nationality,education_level,field_of_study,experience_level,opportunity_types,preferred_countries,interests,remote_only", id: `eq.${userId}`, limit: "1" } });
  },
  updateProfile: (userId: string, values: Record<string,string|string[]|boolean>) => request("/rest/v1/profiles", { method: "PATCH", headers: { Prefer: "return=representation" }, query: { id: `eq.${userId}` }, body: JSON.stringify(values) }),
  getSaved: () => {
    const userId = readSession()?.user?.id;
    if (!userId) return Promise.resolve([]);
    return request("/rest/v1/saved_opportunities", { query: { select: "id,opportunity_id,saved_at,opportunities(id,title,slug,organization,opportunity_type,country,location,description,eligibility,eligible_countries,benefits,funding_details,application_requirements,application_deadline,is_remote,is_featured,verification_status,publication_status,status)", user_id: `eq.${userId}`, order: "saved_at.desc" } });
  },
  saveOpportunity: (opportunityId: string, userId: string) => request("/rest/v1/saved_opportunities", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, query: { on_conflict: "user_id,opportunity_id" }, body: JSON.stringify({ opportunity_id: opportunityId, user_id: userId }) }),
  removeSaved: (opportunityId: string, userId: string) => request("/rest/v1/saved_opportunities", { method: "DELETE", query: { opportunity_id: `eq.${opportunityId}`, user_id: `eq.${userId}` } }),
  getApplications: () => {
    const userId = readSession()?.user?.id;
    if (!userId) return Promise.resolve([]);
    return request("/rest/v1/user_applications", { query: { select: "id,opportunity_id,application_status,notes,applied_at,created_at,opportunities(id,title,slug,organization,opportunity_type,country,location,application_deadline,is_remote,verification_status,publication_status,status)", user_id: `eq.${userId}`, order: "updated_at.desc" } });
  },
  getApplicationGuides: (opportunityId:string) => request("/rest/v1/application_guides", { query:{ select:"id,opportunity_id,title,content,step_number", opportunity_id:`eq.${opportunityId}`, order:"step_number.asc,created_at.asc" } }),
  getAdminOpportunityOptions: () => request("/rest/v1/opportunities", { query:{ select:"id,title,organization,verification_status,status", order:"created_at.desc", limit:"500" } }),
  getAdminGuides: (opportunityId:string) => request("/rest/v1/application_guides", { query:{ select:"id,opportunity_id,title,content,step_number", opportunity_id:`eq.${opportunityId}`, order:"step_number.asc,created_at.asc" } }),
  createApplicationGuide: (opportunityId:string, title:string, content:string, stepNumber:number) => request("/rest/v1/application_guides", { method:"POST", headers:{ Prefer:"return=representation" }, body:JSON.stringify({ opportunity_id:opportunityId, title, content, step_number:stepNumber }) }),
  updateApplicationGuide: (id:string, title:string, content:string, stepNumber:number) => request("/rest/v1/application_guides", { method:"PATCH", headers:{ Prefer:"return=representation" }, query:{ id:`eq.${id}` }, body:JSON.stringify({ title, content, step_number:stepNumber }) }),
  getNews: () => request("/rest/v1/opportunity_news", { query:{ select:"id,title,summary,content,source_name,source_url,image_url,published_at,created_at,categories(name)", status:"eq.published", order:"published_at.desc.nullslast,created_at.desc", limit:"50" } }),
  getAdminNews: () => request("/rest/v1/opportunity_news", { query:{ select:"id,title,summary,content,source_name,source_url,image_url,published_at,status,created_at", order:"created_at.desc", limit:"100" } }),
  createNews: (userId:string, values:Record<string,string|null>) => request("/rest/v1/opportunity_news", { method:"POST", headers:{ Prefer:"return=representation" }, body:JSON.stringify({ ...values, created_by:userId }) }),
  updateNews: (id:string, values:Record<string,string|null>) => request("/rest/v1/opportunity_news", { method:"PATCH", headers:{ Prefer:"return=representation" }, query:{ id:`eq.${id}` }, body:JSON.stringify(values) }),
  savePushSubscription: (identity:string, subscription:Record<string,unknown>, platform:string) => request("/rest/v1/push_subscriptions", { method:"POST", headers:{ Prefer:"resolution=merge-duplicates,return=minimal" }, query:{ on_conflict:"user_id,identity" }, body:JSON.stringify({ user_id:readSession()?.user?.id, identity, subscription, platform }) }),
  deletePushSubscription: (identity?:string) => request("/rest/v1/push_subscriptions", { method:"DELETE", query:identity ? { identity:`eq.${identity}`, user_id:`eq.${readSession()?.user?.id}` } : { user_id:`eq.${readSession()?.user?.id}` } }),
  reportOpportunity: (opportunityId:string, reason:string, details:string) => request("/rest/v1/opportunity_reports", { method:"POST", headers:{ Prefer:"return=minimal" }, body:JSON.stringify({ opportunity_id:opportunityId, report_reason:reason, details:details.trim()||null }) }),
  getAdminReports: () => request("/rest/v1/opportunity_reports", { query:{ select:"id,opportunity_id,report_reason,details,report_status,created_at,opportunities(title,organization,status,verification_status)", order:"created_at.desc", limit:"500" } }),
  updateReportStatus: (id:string, reportStatus:"reviewed"|"resolved"|"dismissed") => request("/rest/v1/opportunity_reports", { method:"PATCH", headers:{ Prefer:"return=representation" }, query:{ id:`eq.${id}` }, body:JSON.stringify({ report_status:reportStatus }) }),
  trackApplication: (opportunityId: string, userId: string, status = "interested") => request("/rest/v1/user_applications", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, query: { on_conflict: "user_id,opportunity_id" }, body: JSON.stringify({ opportunity_id: opportunityId, user_id: userId, application_status: status }) }),
  updateApplication: (id: string, userId: string, values: Record<string,string|null>) => request("/rest/v1/user_applications", { method: "PATCH", headers: { Prefer: "return=representation" }, query: { id: `eq.${id}`, user_id: `eq.${userId}` }, body: JSON.stringify(values) }),
  deleteApplication: (id: string, userId: string) => request("/rest/v1/user_applications", { method: "DELETE", query: { id: `eq.${id}`, user_id: `eq.${userId}` } }),
  getAdminOpportunities: async () => {
    const rows: any[] = [];
    const pageSize = 500;
    // Fetch in bounded pages so the review queue does not silently stop at its first page.
    for (let offset = 0; offset < 5000; offset += pageSize) {
      const page = await request("/rest/v1/opportunities", { query: { select: "id,title,slug,organization,description,opportunity_type,country,location,eligibility,benefits,application_url,application_deadline,is_remote,is_featured,verification_status,status,publication_status,source_url,source_id,eligible_countries,funding_details,application_requirements,created_at,external_item_id,canonical_url", verification_status: "eq.pending", order: "created_at.desc,id.asc", limit: String(pageSize), offset: String(offset) } });
      if (!Array.isArray(page)) throw new Error("The administrator review queue returned an unexpected response.");
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
    throw new Error("The review queue contains at least 5,000 pending records. The list was capped to protect the browser; narrow the queue or increase the page limit before reviewing the remainder.");
  },
  getAdminSources: () => request("/rest/v1/oportia_sources", { query: { select: "id,name,url,feed_url,source_type,collection_method,active,last_checked_at,categories", order: "name.asc" } }),
  getAdminQualityQueue: async () => {
    const rows: any[] = [];
    const pageSize = 500;
    // Keep quality metrics complete when the review queue grows beyond one REST page.
    for (let offset = 0; offset < 5000; offset += pageSize) {
      const page = await request("/rest/v1/admin_opportunity_quality_queue", { query: { select: "id,quality_flags,content_ready_for_human_review,deadline_passed", order: "id.asc", limit: String(pageSize), offset: String(offset) } });
      if (!Array.isArray(page)) throw new Error("The administrator quality queue returned an unexpected response.");
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
    throw new Error("The quality queue contains at least 5,000 records. Metrics were capped to protect the browser; narrow the queue or increase the page limit before reviewing the remainder.");
  },
  getAdminSourceHealth: () => request("/rest/v1/admin_source_operations_health", { query: { select: "id,name,operations_status,total_opportunities,pending_verification,published_opportunities,expired_opportunities", order: "name.asc" } }),
  createAdminOpportunity: async (values: { title:string; organization:string; description:string; opportunity_type:string; country:string|null; location:string|null; eligibility:string|null; application_requirements:string|null; benefits:string|null; application_url:string|null; application_deadline:string|null; source_url:string; created_by:string }) => {
    const session = readSession();
    if (!session?.user?.id || session.user.id !== values.created_by) throw new Error("Your administrator session is missing or has changed. Sign in again before creating a draft.");
    const title = values.title.trim();
    const organization = values.organization.trim();
    const description = values.description.trim();
    if (!title || title.length > 220) throw new Error("Enter an opportunity title of 1–220 characters.");
    if (!organization || organization.length > 180) throw new Error("Enter an organisation name of 1–180 characters.");
    if (!description || description.length > 20000) throw new Error("Enter a description of 1–20,000 characters.");
    if (values.opportunity_type.length > 100) throw new Error("Opportunity type must be 100 characters or fewer.");
    for (const [label, value] of [["Eligibility", values.eligibility], ["Application requirements", values.application_requirements], ["Benefits / funding", values.benefits]] as const) {
      if (value && value.length > 12000) throw new Error(label + " must be 12,000 characters or fewer.");
    }
    const source = safePublicHttpsUrl(values.source_url.trim());
    if (!source) throw new Error("The official source must be a valid public HTTPS URL.");
    const application = values.application_url?.trim() ? safePublicHttpsUrl(values.application_url.trim()) : null;
    if (values.application_url?.trim() && !application) throw new Error("The application link must be a valid public HTTPS URL.");
    const canonicalSource = canonicalUrlKey(source.toString());
    if (!canonicalSource) throw new Error("The official source URL could not be normalized safely.");
    const duplicate = await request("/rest/v1/opportunities", { query: { select:"id", canonical_url:"eq."+canonicalSource, limit:"1" } });
    if (Array.isArray(duplicate) && duplicate.length) throw new Error("A listing with this canonical source URL already exists. Review the existing record instead.");
    const payload = {
      title, organization, description,
      opportunity_type:values.opportunity_type.trim() || "Opportunity",
      country:values.country?.trim() || null,
      location:values.location?.trim() || null,
      eligibility:values.eligibility?.trim() || null,
      application_requirements:values.application_requirements?.trim() || null,
      benefits:values.benefits?.trim() || null,
      application_url:application?.toString() || null,
      application_deadline:values.application_deadline,
      created_by:session.user.id,
      source_url:source.toString(),
      canonical_url:canonicalSource,
      slug: `${title.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,78) || "opportunity"}-${crypto.randomUUID().slice(0,8)}`,
      verification_status:"pending",
      status:"draft",
      publication_status:"draft",
      published_at:null,
    };
    const created = await request("/rest/v1/opportunities", { method:"POST", headers:{ Prefer:"return=representation" }, body:JSON.stringify(payload) });
    if (!Array.isArray(created) || created.length !== 1) throw new Error("The opportunity draft could not be confirmed.");
    return created[0];
  },

  updateAdminOpportunity: async (id: string, values: Record<string, string | string[] | null>) => {
    const updated = await request("/rest/v1/opportunities", {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      query: { id: `eq.${id}`, verification_status: "eq.pending" },
      body: JSON.stringify(values),
    });
    // PostgREST returns an empty array when the conditional update matches no row.
    // Never report a successful save for a stale or already-reviewed item.
    if (!Array.isArray(updated) || updated.length !== 1) {
      throw new Error("This listing is no longer pending review. Refresh the queue before editing it.");
    }
    return updated;
  },


  getAdminProviderProfiles: () => request("/rest/v1/provider_profiles", { query:{ select:"id,provider_type,display_name,legal_name,website_url,contact_email,country,description,verification_status,verification_notes,created_at,verified_at", order:"created_at.desc", limit:"300" } }),
  getAdminProviderSubmissions: () => request("/rest/v1/opportunity_submissions", { query:{ select:"id,provider_id,submitted_by,title,organization,opportunity_type,description,source_url,application_url,application_deadline,country,location,eligibility,benefits,application_requirements,status,reviewer_notes,created_at,submitted_at,provider_profiles(id,display_name,provider_type,verification_status,website_url,contact_email)", order:"created_at.desc", limit:"500" } }),
  adminSetProviderStatus: (providerId:string,status:"verified"|"rejected"|"suspended"|"pending",notes:string) => request("/rest/v1/rpc/admin_set_provider_status",{method:"POST",body:JSON.stringify({p_provider_id:providerId,p_status:status,p_notes:notes.trim()||null})}),
  adminReviewProviderSubmission: (submissionId:string,decision:"approved"|"needs_changes"|"rejected",notes:string,checks:{source:boolean;details:boolean;application:boolean;deadline:boolean;scam:boolean}) => request("/rest/v1/rpc/admin_review_provider_submission",{method:"POST",body:JSON.stringify({p_submission_id:submissionId,p_decision:decision,p_notes:notes.trim()||null,p_source_checked:checks.source,p_details_checked:checks.details,p_application_checked:checks.application,p_deadline_checked:checks.deadline,p_scam_checked:checks.scam})}),

  getProviderMemberships: () => request("/rest/v1/provider_memberships", { query: { select: "id,member_role,provider_id,provider_profiles(id,provider_type,display_name,legal_name,website_url,contact_email,country,description,verification_status,verification_notes,created_at)", order: "created_at.asc" } }),
  createProviderProfile: (values: {provider_type:string;display_name:string;legal_name:string|null;website_url:string|null;contact_email:string;country:string|null;description:string|null}) => {
    const userId = readSession()?.user?.id;
    if (!userId) throw new Error("Sign in before creating a provider profile.");
    const website = values.website_url?.trim() ? safePublicHttpsUrl(values.website_url.trim()) : null;
    if (values.website_url?.trim() && !website) throw new Error("The provider website must be a valid public HTTPS URL.");
    return request("/rest/v1/provider_profiles", { method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify({...values,website_url:website?.toString()||null,created_by:userId}) });
  },
  updateProviderProfile: (providerId:string, values:{display_name:string;legal_name:string|null;website_url:string|null;contact_email:string;country:string|null;description:string|null}) => {
    const website = values.website_url?.trim() ? safePublicHttpsUrl(values.website_url.trim()) : null;
    if (values.website_url?.trim() && !website) throw new Error("The provider website must be a valid public HTTPS URL.");
    if (values.display_name.trim().length < 2 || !values.contact_email.trim()) throw new Error("Provide a provider name and contact email.");
    return request("/rest/v1/provider_profiles", { method:"PATCH", headers:{Prefer:"return=representation"}, query:{id:`eq.${providerId}`}, body:JSON.stringify({...values,website_url:website?.toString()||null}) }).then(rows=>{if(!Array.isArray(rows)||rows.length!==1)throw new Error("You do not have permission to update this provider profile.");return rows[0];});
  },
  getProviderSubmissions: (providerId:string) => request("/rest/v1/opportunity_submissions", { query: { select:"id,title,organization,opportunity_type,description,source_url,application_url,application_deadline,country,location,eligibility,benefits,application_requirements,status,reviewer_notes,created_at,submitted_at", provider_id:`eq.${providerId}`, order:"created_at.desc", limit:"100" } }),

  updateProviderSubmission: (submissionId:string, values: {title:string;organization:string;opportunity_type:string;description:string;source_url:string;application_url:string|null;application_deadline:string|null;country:string|null;location:string|null;eligibility:string|null;benefits:string|null;application_requirements:string|null}) => {
    const source = safePublicHttpsUrl(values.source_url.trim());
    const application = values.application_url?.trim() ? safePublicHttpsUrl(values.application_url.trim()) : null;
    if (!source) throw new Error("Provide a valid HTTPS official source URL.");
    if (!application) throw new Error("A direct HTTPS application URL is required.");
    if (values.title.trim().length < 5 || values.description.trim().length < 30) throw new Error("Add a clear title and a description of at least 30 characters.");
    if (!values.eligibility?.trim() || !values.application_requirements?.trim()) throw new Error("Eligibility and application requirements are required for verification.");
    return request("/rest/v1/opportunity_submissions", { method:"PATCH", headers:{Prefer:"return=representation"}, query:{id:`eq.${submissionId}`,status:"eq.needs_changes"}, body:JSON.stringify({...values,status:"submitted",submitted_at:new Date().toISOString(),source_url:source.toString(),application_url:application.toString()}) }).then(rows=>{if(!Array.isArray(rows)||rows.length!==1)throw new Error("This submission can no longer be edited. Refresh your provider workspace.");return rows[0];});
  },

  createProviderSubmission: (providerId:string, values: {title:string;organization:string;opportunity_type:string;description:string;source_url:string;application_url:string|null;application_deadline:string|null;country:string|null;location:string|null;eligibility:string|null;benefits:string|null;application_requirements:string|null}) => {
    const userId = readSession()?.user?.id;
    if (!userId) throw new Error("Sign in before submitting an opportunity.");
    const source = safePublicHttpsUrl(values.source_url.trim());
    const application = values.application_url?.trim() ? safePublicHttpsUrl(values.application_url.trim()) : null;
    if (!source) throw new Error("Provide a valid HTTPS official source URL.");
    if (!application) throw new Error("A direct HTTPS application URL is required.");
    if (values.title.trim().length < 5 || values.description.trim().length < 30) throw new Error("Add a clear title and a description of at least 30 characters.");
    if (!values.eligibility?.trim() || !values.application_requirements?.trim()) throw new Error("Eligibility and application requirements are required for verification.");
    return request("/rest/v1/opportunity_submissions", { method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify({...values,provider_id:providerId,submitted_by:userId,status:"submitted",submitted_at:new Date().toISOString(),source_url:source.toString(),application_url:application.toString()}) });
  },

  updateSourceFeedUrl: (sourceId:string, feedUrl:string) => request("/rest/v1/oportia_sources", { method:"PATCH", headers:{ Prefer:"return=representation" }, query:{ id:`eq.${sourceId}` }, body:JSON.stringify({ feed_url:feedUrl, collection_method:"api" }) }),
  approveOpportunity: async (id: string, evidenceUrl: string, checks: { source: boolean; deadline: boolean; eligibility: boolean; requirements: boolean }, notes: string) => {
    const evidence = evidenceUrl.trim();
    if (!safePublicHttpsUrl(evidence) || !checks.source || !checks.deadline || !checks.eligibility || !checks.requirements) throw new Error("Complete all four verification checks and provide a valid public HTTPS evidence URL before publishing.");
    return request("/rest/v1/rpc/approve_opportunity", {
      method: "POST",
      body: JSON.stringify({
        p_opportunity_id: id,
        p_evidence_url: evidence,
        p_notes: notes.trim() || null,
        p_source_checked: checks.source,
        p_deadline_checked: checks.deadline,
        p_eligibility_checked: checks.eligibility,
        p_requirements_checked: checks.requirements,
      }),
    });
  },
  rejectOpportunity: async (id: string, evidenceUrl: string, notes: string) => {
    const evidence = evidenceUrl.trim();
    if (evidence && !safePublicHttpsUrl(evidence)) throw new Error("Evidence URL must be a valid public HTTPS URL.");
    return request("/rest/v1/rpc/reject_opportunity", {
      method: "POST",
      body: JSON.stringify({
        p_opportunity_id: id,
        p_evidence_url: evidence || null,
        p_notes: notes.trim() || null,
      }),
    });
  },
};
