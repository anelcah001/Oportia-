import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

// Node type stripping does not support .tsx; transpile this JSX-free utility in memory.
const matchingSource = await readFile(new URL("../helpers/matching.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(matchingSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const moduleUrl = "data:text/javascript;base64," + Buffer.from(compiled).toString("base64");
const { matchOpportunity } = await import(moduleUrl);

const opportunity = (overrides = {}) => ({
  id: "opp-1",
  title: "Global technology scholarship",
  organization: "Example Foundation",
  opportunity_type: "Scholarship",
  country: "Germany",
  location: "Berlin",
  is_remote: false,
  eligible_countries: [],
  eligibility: "Open to applicants worldwide",
  description: "Computer science and technology programme.",
  benefits: "Tuition support",
  funding_details: null,
  application_requirements: "Secondary school certificate",
  ...overrides,
});

test("recognises DRC nationality aliases as the same country", () => {
  for (const nationality of ["DRC", "DR Congo", "Democratic Republic of Congo", "Congo-Kinshasa"]) {
    const result = matchOpportunity(
      { nationality },
      opportunity({ eligible_countries: ["Democratic Republic of the Congo"] }),
    );
    assert.equal(result.score, 5, nationality);
    assert.match(result.reasons.join(" "), /nationality appears/i);
  }
});

test("never silently excludes an applicant when the feed has no eligible-country list", () => {
  const result = matchOpportunity(
    { nationality: "Democratic Republic of the Congo" },
    opportunity({ eligible_countries: [] }),
  );
  assert.equal(result.excluded, false);
  assert.equal(result.label, "Check eligibility");
});

test("unknown country lists prompt a manual eligibility check rather than exclusion", () => {
  const result = matchOpportunity(
    { nationality: "Democratic Republic of the Congo" },
    opportunity({ eligible_countries: ["Germany", "France"] }),
  );
  assert.equal(result.excluded, false);
  assert.match(result.reasons.join(" "), /confirm eligibility/i);
});

test("recognises global eligibility language", () => {
  for (const term of ["Worldwide", "Global", "All nationalities", "Open to all"]) {
    const result = matchOpportunity(
      { nationality: "DRC" },
      opportunity({ eligible_countries: [term] }),
    );
    assert.equal(result.excluded, false, term);
    assert.equal(result.score, 3, term);
  }
});

test("matches preferred countries as complete country values", () => {
  const exact = matchOpportunity(
    { preferred_countries: ["United States"] },
    opportunity({ country: "USA" }),
  );
  const partial = matchOpportunity(
    { preferred_countries: ["United States"] },
    opportunity({ country: "United States Minor Outlying Islands" }),
  );
  assert.equal(exact.score, 2);
  assert.equal(partial.score, 0);
});

test("uses profile interests and field of study as match signals", () => {
  const result = matchOpportunity(
    { interests: ["technology"], field_of_study: "computer science" },
    opportunity(),
  );
  assert.equal(result.score, 2);
  assert.match(result.reasons.join(" "), /interests or field/i);
});

test("remote-only preference adds a signal only for remote opportunities", () => {
  const remote = matchOpportunity({ remote_only: true }, opportunity({ is_remote: true }));
  const onsite = matchOpportunity({ remote_only: true }, opportunity({ is_remote: false }));
  assert.equal(remote.score, 1);
  assert.equal(onsite.score, 0);
});

test("returns a useful prompt when the profile has no matching details", () => {
  const result = matchOpportunity({}, opportunity({ title: "Opportunity", description: null, eligibility: null }));
  assert.equal(result.label, "Check eligibility");
  assert.deepEqual(result.reasons, ["Add more profile details to improve this match"]);
  assert.equal(result.excluded, false);
});
