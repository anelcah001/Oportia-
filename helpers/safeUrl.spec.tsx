import { safePublicHttpsUrl } from "./safeUrl";

describe("safePublicHttpsUrl", () => {
  it("accepts a normal public HTTPS URL", () => {
    expect(safePublicHttpsUrl("https://careers.example.org/jobs/123")?.hostname).toBe("careers.example.org");
  });

  it("rejects non-HTTPS protocols and URLs with credentials", () => {
    expect(safePublicHttpsUrl("http://careers.example.org/jobs")).toBeNull();
    expect(safePublicHttpsUrl("https://user:pass@careers.example.org/jobs")).toBeNull();
  });

  it("rejects alternate numeric IPv4 spellings after URL parsing", () => {
    // WHATWG URL parsing canonicalizes these legacy IPv4 forms to dotted decimal.
    expect(safePublicHttpsUrl("https://2130706433/feed")).toBeNull();
    expect(safePublicHttpsUrl("https://0x7f000001/feed")).toBeNull();
    expect(safePublicHttpsUrl("https://0177.0.0.1/feed")).toBeNull();
    expect(safePublicHttpsUrl("https://127.1/feed")).toBeNull();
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

  it("rejects non-standard HTTPS ports to keep server fetches on the public web port", () => {
    expect(safePublicHttpsUrl("https://careers.example.org:8443/jobs")).toBeNull();
    expect(safePublicHttpsUrl("https://careers.example.org:8080/feed")).toBeNull();
    expect(safePublicHttpsUrl("https://careers.example.org/jobs")).not.toBeNull();
  });
});
