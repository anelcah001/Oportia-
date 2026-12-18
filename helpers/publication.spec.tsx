import { isPubliclyVerifiedOpportunity } from "./publication";

describe("isPubliclyVerifiedOpportunity", () => {
  it("requires verification and both published status fields", () => {
    expect(isPubliclyVerifiedOpportunity({ verification_status: "verified", publication_status: "published", status: "published" })).toBeTrue();
  });
  it("rejects pending or unverified records", () => {
    expect(isPubliclyVerifiedOpportunity({ verification_status: "pending", publication_status: "published", status: "published" })).toBeFalse();
    expect(isPubliclyVerifiedOpportunity({ verification_status: "verified", publication_status: "draft", status: "published" })).toBeFalse();
  });
  it("rejects records that are no longer published", () => {
    expect(isPubliclyVerifiedOpportunity({ verification_status: "verified", publication_status: "published", status: "archived" })).toBeFalse();
  });
  it("treats missing status data as not publicly verified", () => {
    expect(isPubliclyVerifiedOpportunity(null)).toBeFalse();
    expect(isPubliclyVerifiedOpportunity({ verification_status: "verified" })).toBeFalse();
  });
});
