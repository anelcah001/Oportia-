import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function parseGrantDate(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const [, monthText, dayText, yearText] = match;
  const month = Number(monthText);
  const day = Number(dayText);
  const year = Number(yearText);
  if (!Number.isInteger(month) || month < 1 || month > 12 ||
      !Number.isInteger(day) || day < 1 || day > 31 ||
      !Number.isInteger(year) || year < 1000 || year > 9999) return null;
  const date = new Date(Date.UTC(year, month - 1, day, 23, 59, 59));
  if (date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day) return null;
  return date.toISOString();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return response({ error: "Server Supabase configuration is missing." }, 500);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return response({ error: "Sign-in required." }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userResult, error: userError } = await admin.auth.getUser(token);
  if (userError || !userResult.user) return response({ error: "Invalid or expired session." }, 401);

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", userResult.user.id)
    .maybeSingle();

  if (profileError) return response({ error: "Could not confirm administrator access." }, 500);
  if (profile?.role !== "admin") return response({ error: "Administrator access required." }, 403);

  let requestedRows = 25;
  try {
    const body = await req.json();
    if (body?.rows !== undefined) requestedRows = Number(body.rows);
  } catch {
    return response({ error: "Request body must be valid JSON." }, 400);
  }
  if (!Number.isInteger(requestedRows) || requestedRows < 1 || requestedRows > 100) {
    return response({ error: "rows must be an integer between 1 and 100." }, 400);
  }

  const { data: source, error: sourceError } = await admin
    .from("oportia_sources")
    .select("id,name,active,feed_url")
    .eq("name", "Grants.gov — Public Opportunities API")
    .maybeSingle();

  if (sourceError || !source || !source.active) {
    return response({ error: "The active Grants.gov source record was not found." }, 500);
  }

  const { data: run, error: runError } = await admin
    .from("source_import_runs")
    .insert({ source_id: source.id, requested_count: requestedRows })
    .select("id")
    .single();
  if (runError || !run) return response({ error: "Could not create import run record." }, 500);

  try {
    const upstream = await fetch(source.feed_url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        rows: requestedRows,
        startRecordNum: 0,
        oppStatuses: "forecasted|posted",
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!upstream.ok) throw new Error(`Grants.gov returned HTTP ${upstream.status}`);
    const payload = await upstream.json();
    if (payload?.errorcode !== 0 || !Array.isArray(payload?.data?.oppHits)) {
      throw new Error("Grants.gov response did not contain a successful oppHits result.");
    }

    const hits = payload.data.oppHits;
    const records = hits
      .filter((hit: any) => hit && hit.id && typeof hit.title === "string" && hit.title.trim())
      .map((hit: any) => {
        const externalId = String(hit.id);
        const detailUrl = `https://www.grants.gov/search-results-detail/${encodeURIComponent(externalId)}`;
        const agency = String(hit.agencyName || hit.agencyCode || "United States Government agency");
        const status = String(hit.oppStatus || "unknown");
        const description = [
          `Official Grants.gov opportunity record ${externalId}.`,
          `Agency: ${agency}.`,
          `Current Grants.gov status at discovery: ${status}.`,
          hit.number ? `Opportunity number: ${String(hit.number)}.` : "",
          "This is an automatically collected draft. Eligibility, funding, deadline, attachments and the application destination require review against the original provider record before publication.",
        ].filter(Boolean).join(" ");

        return {
          title: String(hit.title).trim(),
          slug: `grants-gov-${externalId}`,
          organization: agency,
          description,
          opportunity_type: "Grant",
          country: "United States",
          application_deadline: parseGrantDate(hit.closeDate),
          application_url: null,
          source_url: detailUrl,
          canonical_url: detailUrl,
          source_id: source.id,
          external_item_id: externalId,
          discovered_at: new Date().toISOString(),
          verification_status: "pending",
          status: "draft",
          publication_status: "draft",
          is_featured: false,
        };
      });

    let inserted = 0;
    if (records.length) {
      const { data: saved, error: saveError } = await admin
        .from("opportunities")
        .upsert(records, {
          onConflict: "source_id,external_item_id",
          ignoreDuplicates: true,
        })
        .select("id");
      if (saveError) throw new Error(`Database import failed: ${saveError.message}`);
      inserted = saved?.length ?? 0;
    }

    const { error: finishError } = await admin
      .from("source_import_runs")
      .update({
        finished_at: new Date().toISOString(),
        run_status: "succeeded",
        received_count: hits.length,
        inserted_count: inserted,
        metadata: { hit_count: payload.data.hitCount ?? null, invalid_records_skipped: hits.length - records.length },
      })
      .eq("id", run.id);
    if (finishError) throw new Error(`Could not finalize import log: ${finishError.message}`);

    await admin.from("oportia_sources")
      .update({ last_checked_at: new Date().toISOString() })
      .eq("id", source.id);

    return response({
      success: true,
      run_id: run.id,
      source: source.name,
      received: hits.length,
      accepted_for_import: records.length,
      inserted: inserted,
      duplicates_ignored: Math.max(0, records.length - inserted),
      publication: "All imported records remain draft and pending verification.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown importer error";
    await admin.from("source_import_runs").update({
      finished_at: new Date().toISOString(),
      run_status: "failed",
      error_message: message.slice(0, 1000),
    }).eq("id", run.id);
    return response({ success: false, run_id: run.id, error: message }, 502);
  }
});