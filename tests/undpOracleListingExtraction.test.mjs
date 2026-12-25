import test from "node:test";
import assert from "node:assert/strict";
import { parseUndpOracleListing, normalizeUndpOracleDetail } from "../helpers/undpOracleListingExtraction.ts";

test("parses UNDP Oracle requisition listing", () => {
  const rows = parseUndpOracleListing({ items: [{ requisitionList: [{ Id: "123", Title: "Programme Officer" }] }] });
  assert.equal(rows.length, 1);
  assert.equal(String(rows[0].Id), "123");
});

test("normalizes official UNDP vacancy detail without inventing fields", () => {
  const row = normalizeUndpOracleDetail({
    Id: "123",
    Title: "Programme Officer (Open to all applicants)",
    ExternalPostedEndDate: "2027-01-05T04:59:00+00:00",
    PrimaryLocation: "Nairobi, Kenya",
    ExternalDescriptionStr: "<p>Background</p><p>UNDP role.</p><p><strong>Required Skills and Experience</strong></p><ul><li>Five years of experience.</li></ul><p><strong>Equal opportunity</strong></p>"
  }, "https://estm.fa.em2.oraclecloud.com");
  assert.equal(row.externalId, "123");
  assert.match(row.itemLink, /\/job\/123$/);
  assert.equal(row.organization, "United Nations Development Programme");
  assert.equal(row.location, "Nairobi, Kenya");
  assert.match(row.requirements || "", /Five years/);
  assert.equal(row.eligibility, "Open to all applicants");
  assert.ok(row.deadline);
});

test("preserves restricted UNDP internal tier eligibility from the official title", () => {
  const row = normalizeUndpOracleDetail({
    Id: "38720",
    Title: "Monitoring, Evaluation Accountability and Learning Analyst [Open to Tier 0, 1 & 2 applicants]",
    ExternalPostedEndDate: "2026-12-30T04:50:00+00:00",
    ExternalDescriptionStr: "<p>Role description.</p>"
  }, "https://estm.fa.em2.oraclecloud.com");
  assert.match(row.eligibility || "", /Tier 0, 1 & 2 applicants/i);
  assert.equal(row.deadline, "2026-12-30T04:50:00.000Z");
});

test("normalizes official deadline offsets without changing the instant", () => {
  const row = normalizeUndpOracleDetail({
    Id: "38027",
    Title: "Programme Specialist",
    ExternalPostedEndDate: "2026-12-10T23:59:00-05:00"
  }, "https://estm.fa.em2.oraclecloud.com");
  assert.equal(row.deadline, "2026-12-11T04:59:00.000Z");
});
