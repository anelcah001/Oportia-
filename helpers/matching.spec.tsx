import { matchOpportunity } from "./matching";

describe("opportunity matching", () => {
  const opportunity = {
    id: "1",
    title: "Computer Science Scholarship",
    organization: "Example University",
    opportunity_type: "Scholarship",
    country: "Germany",
    eligible_countries: ["Kenya", "Uganda"],
    eligibility: "Applicants must hold a secondary school certificate and have an interest in computer science.",
    description: "A funded programme for technology students.",
  };

  it("recognises a listed nationality and relevant study interest", () => {
    const result = matchOpportunity({ nationality: "Kenya", field_of_study: "computer science", opportunity_types: ["Scholarship"] }, opportunity);
    expect(result.excluded).toBeFalse();
    expect(result.label).toBe("Strong match");
    expect(result.reasons.length).toBeGreaterThan(1);
  });

  it("flags an explicit country exclusion instead of presenting a false match", () => {
    const result = matchOpportunity({ nationality: "Canada", field_of_study: "computer science" }, opportunity);
    expect(result.excluded).toBeTrue();
    expect(result.label).toBe("Check eligibility");
  });

  it("does not treat missing eligible-country data as an exclusion", () => {
    const result = matchOpportunity({ nationality: "Canada" }, { ...opportunity, eligible_countries: null });
    expect(result.excluded).toBeFalse();
  });

  it("does not exclude applicants when a listing is explicitly open worldwide", () => {
    const result = matchOpportunity({ nationality: "Canada" }, { ...opportunity, eligible_countries: ["Worldwide"] });
    expect(result.excluded).toBeFalse();
    expect(result.reasons.some(reason => reason.toLowerCase().includes("internationally"))).toBeTrue();
  });

  it("does not treat an explicitly open global listing as a country mismatch", () => {
    const result = matchOpportunity({ nationality: "Uganda" }, { ...opportunity, eligible_countries: ["Global"] });
    expect(result.excluded).toBeFalse();
  });

  it("recognises common abbreviations for the same country", () => {
    const result = matchOpportunity({ nationality: "DR Congo" }, { ...opportunity, eligible_countries: ["Democratic Republic of the Congo"] });
    expect(result.excluded).toBeFalse();
    expect(result.reasons.some(reason => reason.includes("nationality"))).toBeTrue();
  });

  it("does not confuse a country with another country sharing its name prefix", () => {
    const result = matchOpportunity({ nationality: "India" }, { ...opportunity, eligible_countries: ["Indiana"] });
    expect(result.excluded).toBeTrue();
  });
});