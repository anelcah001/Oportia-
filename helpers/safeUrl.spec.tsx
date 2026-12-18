import { safePublicHttpsUrl } from "./safeUrl";

describe("safePublicHttpsUrl", () => {
  it("accepts a normal public HTTPS URL", () => {
    expect(safePublicHttpsUrl("https://careers.example.org/jobs/123")?.hostname).toBe("careers.example.org");
  });

  it("rejects non-HTTPS protocols and URLs with credentials", () => {
    expect(safePublicHttpsUrl("http://careers.example.org/jobs")).toBeNull();
    expect(safePublicHttpsUrl("https://user:pass@careers.example.org/jobs")).toBeNull();
  });

  it("rejects local names, IP literals and overlong URLs", () => {
    expect(safePublicHttpsUrl("https://localhost/feed")).toBeNull();
    expect(safePublicHttpsUrl("https://localhost./feed")).toBeNull();
    expect(safePublicHttpsUrl("https://router.lan/feed")).toBeNull();
    expect(safePublicHttpsUrl("https://printer.home/feed")).toBeNull();
    expect(safePublicHttpsUrl("https://127.0.0.1/feed")).toBeNull();
    expect(safePublicHttpsUrl("https://[::1]/feed")).toBeNull();
    expect(safePublicHttpsUrl("https://" + "a".repeat(2050) + ".org/feed")).toBeNull();
  });
});