import test from "node:test";
import assert from "node:assert/strict";
import { extractOpportunityPageFacts, htmlToReadableText } from "../helpers/evidenceExtraction.ts";

test("extracts labelled eligibility, requirements and funding as review suggestions", () => {
  const html = `
    <html><head><title>Example Fellowship</title><script>ignore this script</script></head>
    <body><nav>Navigation noise</nav>
      <h1>Research Fellowship</h1>
      <h2>Eligibility</h2><p>Applicants must hold a recognised bachelor's degree and have two years of relevant experience.</p>
      <h2>Funding</h2><p>Successful fellows receive a monthly stipend of USD 900 and travel support.</p>
      <h2>How to apply</h2><ol><li>Submit a CV</li><li>Provide two references</li><li>Complete the online form</li></ol>
      <p>Application deadline: 15 January 2027</p>
      <footer>Footer must not be extracted</footer>
    </body></html>`;
  const result = extractOpportunityPageFacts(html);
  assert.match(result.eligibility.value || "", /recognised bachelor's degree/);
  assert.match(result.benefits.value || "", /USD 900/);
  assert.match(result.requirements.value || "", /Submit a CV/);
  assert.equal(result.deadline.value, "15 January 2027");
  assert.equal(result.eligibility.confidence, "medium");
  assert.ok(result.notes.some(note => /review suggestions/.test(note)));
});

test("missing facts remain unknown and are never invented", () => {
  const result = extractOpportunityPageFacts("<html><body><h1>Open programme</h1><p>Learn more about this programme.</p></body></html>");
  assert.equal(result.eligibility.value, null);
  assert.equal(result.benefits.value, null);
  assert.equal(result.requirements.value, null);
  assert.equal(result.deadline.value, null);
  assert.ok(result.notes.some(note => /does not prove/.test(note)));
});

test("removes scripts and navigation and decodes common entities", () => {
  const text = htmlToReadableText("<nav>menu</nav><script>secret()</script><p>Applicants &amp; students</p>");
  assert.equal(text, "Applicants & students");
});

test("retains the labelled source excerpt for manual verification", () => {
  const result = extractOpportunityPageFacts("<h2>Eligibility</h2><p>Applicants must hold a recognised bachelor's degree and have two years of relevant experience.</p>");
  assert.match(result.eligibility.evidence || "", /Eligibility: Applicants must hold a recognised bachelor's degree/);
});


test("recognises month-first deadlines and preserves invalid numeric entities safely", () => {
  const result = extractOpportunityPageFacts("<p>Applications close: January 15, 2027</p>");
  assert.equal(result.deadline.value, "January 15, 2027");
  assert.equal(htmlToReadableText("<p>Safe &#x110000; text &#55296;</p>"), "Safe &#x110000; text &#55296;");
});

test("recognises ISO and day-first explicit deadlines", () => {
  assert.equal(extractOpportunityPageFacts("<p>Application deadline: 2027-01-15</p>").deadline.value, "2027-01-15");
  assert.equal(extractOpportunityPageFacts("<p>Closing date: 15 January 2027</p>").deadline.value, "15 January 2027");
});
