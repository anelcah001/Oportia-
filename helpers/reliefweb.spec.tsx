import { normalizeReliefWebJob, normalizeReliefWebResponse } from "./reliefweb";

describe("ReliefWeb job normalization", () => {
  it("maps official job fields into Oportia draft fields", () => {
    const job = normalizeReliefWebJob({ id: 123, fields: { title: "Programme Officer", url: "https://reliefweb.int/job/123", body: "<p>Support a humanitarian programme.</p>", how_to_apply: "Apply through the employer website.", date: { closing: "2027-01-15T23:59:00+00:00" }, country: [{ name: "Kenya" }], city: [{ name: "Nairobi" }], source: [{ name: "Example NGO" }] } });
    expect(job?.externalId).toBe("123");
    expect(job?.organization).toBe("Example NGO");
    expect(job?.description).toBe("Support a humanitarian programme.");
    expect(job?.applicationRequirements).toBe("Apply through the employer website.");
    expect(job?.country).toBe("Kenya");
    expect(job?.location).toBe("Nairobi, Kenya");
    expect(job?.deadline).toContain("2027-01-15");
  });
  it("rejects items without a safe official listing URL", () => {
    expect(normalizeReliefWebJob({ id: 1, fields: { title: "Broken listing", url: "javascript:alert(1)" } })).toBeNull();
  });
  it("returns only valid items from a response envelope", () => {
    const result = normalizeReliefWebResponse({ data: [{ id: 1, fields: { title: "Valid", url: "https://reliefweb.int/job/1" } }, { id: 2, fields: { title: "Invalid", url: "http://example.org/job/2" } }] });
    expect(result.length).toBe(1);
  });
});