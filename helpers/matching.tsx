export type MatchProfile = {
  nationality?: string | null;
  education_level?: string | null;
  field_of_study?: string | null;
  experience_level?: string | null;
  opportunity_types?: string[] | null;
  preferred_countries?: string[] | null;
  interests?: string[] | null;
  remote_only?: boolean | null;
};

export type MatchOpportunity = {
  id: string;
  title: string;
  organization: string;
  opportunity_type?: string | null;
  country?: string | null;
  location?: string | null;
  is_remote?: boolean | null;
  eligible_countries?: string[] | null;
  eligibility?: string | null;
  description?: string | null;
  benefits?: string | null;
  funding_details?: string | null;
  application_requirements?: string | null;
};

export type MatchResult = { score: number; label: "Strong match" | "Possible match" | "Check eligibility"; reasons: string[]; excluded: boolean };

const norm = (value: string) => value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const includesAny = (text: string, values: string[]) => values.some(value => value.length > 1 && text.includes(norm(value)));
const countryAliases: Record<string,string> = {
  "drc":"democratic republic of the congo",
  "dr congo":"democratic republic of the congo",
  "democratic republic of congo":"democratic republic of the congo",
  "congo-kinshasa":"democratic republic of the congo",
  "republic of congo":"republic of the congo",
  "congo-brazzaville":"republic of the congo",
  "usa":"united states",
  "u.s.a.":"united states",
  "us":"united states",
  "uk":"united kingdom",
};
const canonicalCountry = (value:string) => {
  const key=norm(value).replace(/[.]/g,"").replace(/\s+/g," ");
  return countryAliases[key] || key;
};

/** Compare country names as complete values, never as arbitrary substrings. */
const countryMatches = (preferred:string[], country:string|null|undefined, location:string|null|undefined) => {
  const wanted = new Set(preferred.map(canonicalCountry).filter(Boolean));
  if (!wanted.size) return false;
  const candidates = [country || "", location || ""]
    .flatMap(value => value.split(/[;,|/]/))
    .map(canonicalCountry)
    .filter(Boolean);
  return candidates.some(candidate => wanted.has(candidate));
};

export function matchOpportunity(profile: MatchProfile, opportunity: MatchOpportunity): MatchResult {
  const reasons: string[] = [];
  const body = norm([opportunity.title, opportunity.description, opportunity.eligibility, opportunity.application_requirements, opportunity.benefits, opportunity.funding_details, opportunity.opportunity_type].filter(Boolean).join(" "));
  let score = 0;
  // A feed's eligible-country array may be incomplete. Absence from that array
  // is not proof of ineligibility, so matching must never silently exclude a person.
  const nationality = canonicalCountry(profile.nationality || "");
  const eligible = (opportunity.eligible_countries || []).map(canonicalCountry).filter(Boolean);
  const globalTerms = /^(global|worldwide|international|all countries|any country|all nationalities|any nationality|open to all)$/;
  const hasGlobalEligibility = eligible.some(country => globalTerms.test(country));
  const nationalityMatches = !!nationality && eligible.some(country => country === nationality);
  if (nationality && eligible.length) {
    if (nationalityMatches) {
      score += 5; reasons.push("Your nationality appears in the eligible-country list");
    } else if (hasGlobalEligibility) {
      score += 3; reasons.push("The listing appears open internationally; confirm any additional restrictions");
    } else {
      reasons.push("Your nationality is not listed; confirm eligibility with the official provider");
    }
  } else if (nationality && /citizens?|nationals?|passport holders?/i.test(opportunity.eligibility || "")) {
    reasons.push("Check nationality restrictions in the official listing");
  }
  const types = (profile.opportunity_types || []).map(norm);
  if (types.length && opportunity.opportunity_type && includesAny(norm(opportunity.opportunity_type), types)) {
    score += 2; reasons.push("Matches your preferred opportunity type");
  }
  const preferred = profile.preferred_countries || [];
  if (preferred.length && countryMatches(preferred, opportunity.country, opportunity.location)) {
    score += 2; reasons.push("Matches a country you selected");
  }
  const interests = [...(profile.interests || []), profile.field_of_study || ""].map(norm).filter(Boolean);
  if (interests.length && includesAny(body, interests)) {
    score += 2; reasons.push("Related to your interests or field of study");
  }
  if (profile.education_level && includesAny(body, [profile.education_level])) {
    score += 1; reasons.push("Mentions your education level");
  }
  if (profile.experience_level && includesAny(body, [profile.experience_level])) {
    score += 1; reasons.push("Mentions your experience level");
  }
  if (profile.remote_only && opportunity.is_remote) {
    score += 1; reasons.push("Remote opportunity");
  }
  const label = score >= 5 ? "Strong match" : score >= 2 ? "Possible match" : "Check eligibility";
  if (!reasons.length) reasons.push("Add more profile details to improve this match");
  return { score, label, reasons, excluded: false };
}
