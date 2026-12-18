import { formatDisplayDate } from "./formatDate";

describe("formatDisplayDate", () => {
  it("preserves date-only calendar values", () => {
    expect(formatDisplayDate("2026-12-11", { year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA")).toBe("2026-12-11");
  });
  it("handles missing and invalid values", () => {
    expect(formatDisplayDate(null)).toBe("");
    expect(formatDisplayDate("not-a-date")).toBe("");
  });
  it("formats timestamp values", () => {
    expect(formatDisplayDate("2026-12-11T00:00:00.000Z")).not.toBe("");
  });
});