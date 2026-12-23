function clean(value: string): string {
  return value.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&rsquo;/g, "’").replace(/&ndash;/g, "–")
    .replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
}

export function isJavaScriptApplicationShell(html: string): boolean {
  const hasEmptyAppRoot = /<app-root\b[^>]*>\s*<\/app-root>/i.test(html);
  const hasServerRenderedContent = /<(?:h1|article|section)\b/i.test(html);
  return hasEmptyAppRoot && !hasServerRenderedContent;
}

export function extractInspiraField(html: string, fieldId: string): string | null {
  const marker = 'id="' + fieldId + '"';
  const position = html.indexOf(marker);
  if (position < 0) return null;
  const start = html.indexOf(">", position);
  if (start < 0) return null;
  const openTag = html.slice(position, start + 1).match(/^id="[^"]+"\s*[^>]*>/i)?.[0] || "";
  const tagName = html.slice(position, start + 1).match(/^id="[^"]+"\s*[^>]*>/i)
    ? (html.slice(position, start + 1).match(/<([a-z0-9]+)/i)?.[1] || "p").toLowerCase()
    : "p";
  let end = -1;
  if (tagName === "div") {
    const tags = new RegExp("<\\/?div\\b[^>]*>", "gi");
    tags.lastIndex = start + 1;
    let depth = 1;
    let match: RegExpExecArray | null;
    while ((match = tags.exec(html))) {
      if (/^<\\s*div\\b/i.test(match[0])) depth++;
      else depth--;
      if (depth === 0) { end = match.index; break; }
    }
  } else {
    end = html.indexOf("</" + tagName + ">", start);
  }
  if (end < 0) return null;
  const value = clean(html.slice(start + 1, end));
  return value || null;
}

export function extractInspiraJob(html: string) {
  const title = extractInspiraField(html, "win0divHRS_JO_WRK_POSTING_TITLE$0");
  const organization = extractInspiraField(html, "win0divUN_SHRCO_WRK_UN_LGDESCR$0");
  const location = extractInspiraField(html, "win0divHRS_CE_WRK2_HRS_CE_JO_LCTNS$0");
  const postingPeriod = extractInspiraField(html, "win0divUN_SHRCO_WRK_DESCR50$0");
  const sections = {
    overview: extractInspiraField(html, "HRS_JO_PDSC_VW_DESCRLONG$0"),
    responsibilities: extractInspiraField(html, "HRS_JO_PDSC_VW_DESCRLONG$1"),
    competencies: extractInspiraField(html, "HRS_JO_PDSC_VW_DESCRLONG$2"),
    education: extractInspiraField(html, "HRS_JO_PDSC_VW_DESCRLONG$3"),
    experience: extractInspiraField(html, "HRS_JO_PDSC_VW_DESCRLONG$5"),
    languages: extractInspiraField(html, "HRS_JO_PDSC_VW_DESCRLONG$6"),
    assessment: extractInspiraField(html, "HRS_JO_PDSC_VW_DESCRLONG$7"),
    specialNotice: extractInspiraField(html, "HRS_JO_PDSC_VW_DESCRLONG$8")
  };
  const requirements = [sections.education, sections.experience, sections.languages].filter(Boolean).join("\n\n");
  const description = [sections.overview, sections.responsibilities, sections.competencies].filter(Boolean).join("\n\n");
  const deadlineMatch = postingPeriod?.match(/[-–]\s*(\d{1,2}\s+[A-Za-z]+\s+\d{4})/);
  return {
    title, organization, location, postingPeriod,
    deadline: deadlineMatch?.[1] || null,
    description: description || null,
    requirements: requirements || null,
    eligibility: sections.specialNotice?.match(/eligible|eligibility|applicants|candidates/i) ? sections.specialNotice : null,
    sections
  };
}
