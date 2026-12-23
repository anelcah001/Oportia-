export type ExtractedFact = { value: string | null; evidence: string | null; confidence: "high" | "medium" | "none" };
export type OpportunityPageFacts = {
  description: ExtractedFact;
  deadline: ExtractedFact;
  eligibility: ExtractedFact;
  benefits: ExtractedFact;
  requirements: ExtractedFact;
  notes: string[];
};

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (entity, n: string) => {
      const code = Number(n);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
        ? String.fromCodePoint(code) : entity;
    })
    .replace(/&#x([\da-f]+);/gi, (entity, n: string) => {
      const code = parseInt(n, 16);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
        ? String.fromCodePoint(code) : entity;
    });
}

export function htmlToReadableText(html: string): string {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|noscript|svg|template|nav|footer|header|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
      .replace(/<\/(h[1-6]|p|li|tr|section|article|div|br|dt|dd)\s*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[\t\f\v ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim()
    .slice(0, 40000);
}

function fact(value: string | null, evidence: string | null, confidence: ExtractedFact["confidence"] = "none"): ExtractedFact {
  const clean = value?.replace(/\s+/g, " ").trim() || null;
  return { value: clean, evidence: evidence?.replace(/\s+/g, " ").trim() || null, confidence: clean ? confidence : "none" };
}

function section(text: string, labels: string[]): { value: string; heading: string } | null {
  const lines = text.split(/\n+/).map(line => line.trim()).filter(Boolean);
  const escaped = labels.map(label => label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const heading = new RegExp(`^(?:${escaped})\\s*[:：-]?\\s*$`, "i");
  const inline = new RegExp(`^(?:${escaped})\\s*[:：-]\\s*(.{20,1200})$`, "i");
  for (let i = 0; i < lines.length; i++) {
    const direct = lines[i].match(inline);
    if (direct) return { value: direct[1], heading: lines[i] };
    if (!heading.test(lines[i])) continue;
    const collected: string[] = [];
    for (let j = i + 1; j < lines.length && j <= i + 8; j++) {
      if (/^(eligibility|who can apply|requirements|required documents|how to apply|application deadline|closing date|deadline|benefits|funding|salary|stipend)\s*[:：-]?$/i.test(lines[j])) break;
      collected.push(lines[j]);
      if (collected.join(" ").length >= 1200) break;
    }
    const value = collected.join(" ").slice(0, 1200);
    if (value.length >= 20) return { value, heading: lines[i] };
  }
  return null;
}

function deadline(text: string): ExtractedFact {
  const patterns = [
    /(?:application deadline|submission deadline|closing date|apply before|applications close|deadline)\s*[:：-]?\s*([A-Z][a-z]{2,8}\s+\d{1,2},?\s+\d{4}|(?:\d{1,2}\s+)?[A-Z][a-z]{2,8}\s+\d{1,2},?\s+\d{4}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{4}-\d{2}-\d{2})/i,
    /(?:application deadline|submission deadline|closing date|deadline)\s*[:：-]?\s*(\d{1,2}\s+[A-Z][a-z]{2,8}\s+\d{4})/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return fact(match[1], match[0], "medium");
  }
  return fact(null, null);
}

export function extractOpportunityPageFacts(html: string): OpportunityPageFacts {
  const text = htmlToReadableText(html);
  const description = section(text, ["About this opportunity", "About the role", "Job description", "Programme description", "Description", "Overview"]);
  const eligibility = section(text, ["Eligibility", "Who can apply", "Eligible applicants", "Eligibility criteria", "Candidate profile"]);
  const benefits = section(text, ["Benefits", "Funding", "Award", "Salary and benefits", "Stipend", "Compensation"]);
  const requirements = section(text, ["Application requirements", "Required documents", "How to apply", "Application process", "What you need to apply", "Requirements"]);
  const due = deadline(text);
  const notes: string[] = [];
  if (!description) notes.push("No clearly labelled description section was detected.");
  if (!eligibility) notes.push("Eligibility was not clearly labelled; do not assume nationality, age or education criteria.");
  if (!benefits) notes.push("Funding, salary or benefits were not clearly labelled; treat them as unknown.");
  if (!requirements) notes.push("Application steps or required documents were not clearly labelled.");
  if (!due.value) notes.push("No explicit deadline was detected. This does not prove that the opportunity has no deadline.");
  notes.push("Extracted values are review suggestions. Evidence is copied from the official page; an administrator must confirm it before saving or publishing.");
  return {
    description: fact(description?.value || null, description ? `${description.heading}: ${description.value}` : null, description ? "medium" : "none"),
    deadline: due,
    eligibility: fact(eligibility?.value || null, eligibility ? `${eligibility.heading}: ${eligibility.value}` : null, eligibility ? "medium" : "none"),
    benefits: fact(benefits?.value || null, benefits ? `${benefits.heading}: ${benefits.value}` : null, benefits ? "medium" : "none"),
    requirements: fact(requirements?.value || null, requirements ? `${requirements.heading}: ${requirements.value}` : null, requirements ? "medium" : "none"),
    notes,
  };
}
