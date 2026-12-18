import { isDeadlinePassed } from "./deadline";

describe("isDeadlinePassed", () => {
  it("keeps a date-only deadline valid throughout its calendar day", () => {
    const now = new Date(2026, 11, 11, 23, 59, 59);
    expect(isDeadlinePassed("2026-12-11", now)).toBeFalse();
  });
  it("marks a date-only deadline passed on the following day", () => {
    const now = new Date(2026, 11, 12, 0, 0, 1);
    expect(isDeadlinePassed("2026-12-11", now)).toBeTrue();
  });
  it("does not treat impossible date-only values as expired deadlines", () => {\n    expect(isDeadlinePassed("2026-02-31", new Date(2026, 11, 12))).toBeFalse();\n    expect(isDeadlinePassed("2026-13-01", new Date(2027, 0, 2))).toBeFalse();\n  });\n  it("checks timestamp deadlines at their exact time", () => {
    expect(isDeadlinePassed("2026-12-11T10:00:00.000Z", new Date("2026-12-11T10:00:01.000Z"))).toBeTrue();
  });
});