import { describe, expect, it } from "vitest";
import { profileEndVisible } from "./profileReading";

describe("profile decision reveal", () => {
  const viewport = { top: 0, bottom: 800 };
  it("keeps decisions hidden while the end is below the visible profile", () => {
    expect(profileEndVisible({ top: 1200, bottom: 1201 }, viewport)).toBe(false);
  });
  it("reveals decisions when the end is reached", () => {
    expect(profileEndVisible({ top: 798, bottom: 799 }, viewport)).toBe(true);
  });
  it("does not unlock a partially visible end", () => {
    expect(profileEndVisible({ top: 800, bottom: 804 }, viewport)).toBe(false);
  });
  it("allows a short profile whose entire content fits", () => {
    expect(profileEndVisible({ top: 400, bottom: 401 }, viewport)).toBe(true);
  });
});