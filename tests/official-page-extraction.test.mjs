import test from "node:test";
import assert from "node:assert/strict";
import { isJavaScriptApplicationShell, extractInspiraField, extractInspiraJob } from "../helpers/officialPageExtraction.ts";

test("detects an empty Angular application shell", () => {
  assert.equal(isJavaScriptApplicationShell("<main><b>Welcome</b><app-root></app-root></main>"), true);
});

test("does not classify server-rendered content as an empty application shell", () => {
  assert.equal(isJavaScriptApplicationShell("<main><article><h1>Programme Officer</h1></article></main>"), false);
});

test("extracts a labelled field from an official Inspira job page", () => {
  const html = '<p id="win0divHRS_JO_WRK_POSTING_TITLE$0">Special Assistant, Administration</p>';
  assert.equal(extractInspiraField(html, "win0divHRS_JO_WRK_POSTING_TITLE$0"), "Special Assistant, Administration");
});

test("extracts official job title, organization, station, deadline and qualification sections", () => {
  const html = [
    '<p id="win0divHRS_JO_WRK_POSTING_TITLE$0">Programme Officer</p>',
    '<p id="win0divUN_SHRCO_WRK_UN_LGDESCR$0">Economic Commission for Africa</p>',
    '<p id="win0divHRS_CE_WRK2_HRS_CE_JO_LCTNS$0">ADDIS ABABA</p>',
    '<p id="win0divUN_SHRCO_WRK_DESCR50$0">3 December 2026-1 January 2027</p>',
    '<p id="HRS_JO_PDSC_VW_DESCRLONG$0">Programme overview</p>',
    '<p id="HRS_JO_PDSC_VW_DESCRLONG$1">Key responsibilities</p>',
    '<p id="HRS_JO_PDSC_VW_DESCRLONG$2">Core competencies</p>',
    '<p id="HRS_JO_PDSC_VW_DESCRLONG$3">Master degree required</p>',
    '<p id="HRS_JO_PDSC_VW_DESCRLONG$5">Five years experience</p>',
    '<p id="HRS_JO_PDSC_VW_DESCRLONG$6">Fluent English</p>',
    '<p id="HRS_JO_PDSC_VW_DESCRLONG$8">Applicants must be eligible</p>'
  ].join("");
  const result = extractInspiraJob(html);
  assert.equal(result.title, "Programme Officer");
  assert.equal(result.organization, "Economic Commission for Africa");
  assert.equal(result.location, "ADDIS ABABA");
  assert.equal(result.deadline, "1 January 2027");
  assert.match(result.requirements || "", /Master degree required/);
  assert.match(result.requirements || "", /Five years experience/);
  assert.match(result.description || "", /Key responsibilities/);
  assert.match(result.eligibility || "", /eligible/);
});

test("does not invent missing fields", () => {
  const result = extractInspiraJob('<p id="win0divHRS_JO_WRK_POSTING_TITLE$0">Intern</p>');
  assert.equal(result.organization, null);
  assert.equal(result.deadline, null);
  assert.equal(result.requirements, null);
});
