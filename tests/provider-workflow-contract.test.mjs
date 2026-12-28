import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("provider submissions require official HTTPS source and direct application URLs", async () => {
  const helper = await read("../helpers/supabase.tsx");
  assert.match(helper, /createProviderSubmission:[\s\S]*?safePublicHttpsUrl\(values\.source_url\.trim\(\)\)/);
  assert.match(helper, /updateProviderSubmission:[\s\S]*?safePublicHttpsUrl\(values\.source_url\.trim\(\)\)/);
  assert.match(helper, /A direct HTTPS application URL is required/);
  assert.match(helper, /Eligibility and application requirements are required for verification/);
});

test("provider approval sends the five independent review decisions to the database", async () => {
  const helper = await read("../helpers/supabase.tsx");
  const admin = await read("../pages/admin.provider-submissions.tsx");
  assert.match(helper, /p_source_checked:checks\.source/);
  assert.match(helper, /p_details_checked:checks\.details/);
  assert.match(helper, /p_application_checked:checks\.application/);
  assert.match(helper, /p_deadline_checked:checks\.deadline/);
  assert.match(helper, /p_scam_checked:checks\.scam/);
  assert.match(admin, /Object\.values\(checks\)\.every\(Boolean\)/);
  assert.match(admin, /provider\?\.verification_status!==\"verified\"/);
});

test("provider submission permissions are restricted to owners and editors", async () => {
  const migration = await read("../supabase/migrations/20261228190000_restrict_provider_submission_writes.sql");
  assert.match(migration, /member_role\s+IN\s*\('owner',\s*'editor'\)/i);
  assert.doesNotMatch(migration, /member_role\s+IN\s*\([^)]*'viewer'[^)]*\)/i);
});

test("incomplete submissions cannot enter review or approval", async () => {
  const migration = await read("../supabase/migrations/20261228180000_require_complete_provider_submissions.sql");
  assert.match(migration, /application_url\s+IS\s+NOT\s+NULL/i);
  assert.match(migration, /length\(btrim\(coalesce\(eligibility,\s*''\)\)\)\s*>\s*0/i);
  assert.match(migration, /length\(btrim\(coalesce\(application_requirements,\s*''\)\)\)\s*>\s*0/i);
  assert.match(migration, /submitted|under_review|approved/i);
});

test("provider resubmission updates the existing needs-changes record", async () => {
  const page = await read("../pages/provider.tsx");
  const helper = await read("../helpers/supabase.tsx");
  assert.match(page, /if\(editingId\) await supabase\.updateProviderSubmission\(editingId,values\)/);
  assert.match(helper, /status:\"eq\.needs_changes\"/);
  assert.match(helper, /This submission can no longer be edited/);
});

test("provider owner membership trigger is not exposed as a callable client RPC", async () => {
  const migration = await read("../supabase/migrations/20261228200000_revoke_provider_owner_trigger_rpc_execution.sql");
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.add_provider_owner_membership\(\) FROM PUBLIC/i);
  assert.match(migration, /REVOKE EXECUTE ON FUNCTION public\.add_provider_owner_membership\(\) FROM anon, authenticated/i);
});

test("provider RLS policies cache auth.uid() per statement", async () => {
  const migration = await read("../supabase/migrations/20261228210000_optimize_provider_rls_auth_lookups.sql");
  assert.match(migration, /CREATE POLICY opportunity_submissions_create_member[\s\S]*?auth\.uid\(\)/);
  assert.match(migration, /CREATE POLICY opportunity_submissions_update_provider_draft[\s\S]*?auth\.uid\(\)/);
  assert.match(migration, /CREATE POLICY provider_profiles_update_owner_or_admin[\s\S]*?auth\.uid\(\)/);
  assert.match(migration, /\(SELECT auth\.uid\(\)\)/);
});

test("provider/admin RLS consolidation preserves admin actions without broad ALL policies", async () => {
  const migration = await read("../supabase/migrations/20261228220000_consolidate_provider_admin_rls_policies.sql");
  assert.match(migration, /DROP POLICY IF EXISTS opportunity_submissions_admin_manage/i);
  assert.match(migration, /public\.is_oportia_admin\(\)/);
  assert.match(migration, /member_role IN \('owner', 'editor'\)/);
  assert.match(migration, /CREATE POLICY opportunity_submissions_admin_delete[\s\S]*?FOR DELETE/i);
  assert.match(migration, /CREATE POLICY provider_memberships_admin_insert[\s\S]*?FOR INSERT/i);
  assert.match(migration, /CREATE POLICY provider_memberships_admin_update[\s\S]*?FOR UPDATE/i);
  assert.match(migration, /CREATE POLICY provider_memberships_admin_delete[\s\S]*?FOR DELETE/i);
  assert.doesNotMatch(migration, /FOR ALL/i);
});

test("public discovery excludes already-expired opportunities but retains undated listings", async () => {
  const deadline = await read("../helpers/deadline.tsx");
  const helper = await read("../helpers/supabase.tsx");
  assert.match(deadline, /application_deadline\.is\.null,application_deadline\.gte\.\$\{now\.toISOString\(\)\}/);
  assert.match(helper, /getOpportunities:[\s\S]*?or:\s*activeOpportunityDeadlineFilter\(\)/);
});

test("direct opportunity pages clearly disable applications after the deadline", async () => {
  const page = await read("../pages/opportunity.$opportunityId.tsx");
  assert.match(page, /isDeadlinePassed\(item\?\.application_deadline\)/);
  assert.match(page, /Applications closed/);
  assert.match(page, /deadlinePassed\?<Button disabled>/);
});
