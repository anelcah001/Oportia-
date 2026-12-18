import { canonicalUrlKey } from "./urlIdentity";

describe("canonicalUrlKey",()=>{
  it("normalizes fragments, trailing slashes and tracking parameters",()=>{
    expect(canonicalUrlKey("https://EXAMPLE.org/jobs/123/?utm_source=news#apply"))
      .toBe(canonicalUrlKey("https://example.org/jobs/123"));
  });
  it("keeps meaningful query parameters and rejects unsafe URLs",()=>{
    expect(canonicalUrlKey("https://example.org/job?id=1"))
      .not.toBe(canonicalUrlKey("https://example.org/job?id=2"));
    expect(canonicalUrlKey("http://example.org/job")).toBeNull();
  });
});