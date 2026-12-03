import { describe, expect, it } from "vitest";
import { ADMIN_ACTIONS, validCampusMinimum } from "./adminActions";

describe("god mode rules", () => {
  it("no admin action calls an external API", () => {
    for (const info of Object.values(ADMIN_ACTIONS)) expect(info.externalCalls).toBe(0);
  });
  it("test account seeding and wiping are gone", () => {
    expect(Object.keys(ADMIN_ACTIONS)).not.toContain("seed");
    expect(Object.keys(ADMIN_ACTIONS)).not.toContain("wipe");
  });
  it("campus minimum must be 1-500", () => {
    expect(validCampusMinimum(2)).toBe(true);
    expect(validCampusMinimum(0)).toBe(false);
    expect(validCampusMinimum(501)).toBe(false);
    expect(validCampusMinimum(2.5)).toBe(false);
  });
});
