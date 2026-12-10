import { describe, expect, it } from "vitest";
import { isTripleTap, previousStep, replyDelay, typingDelay } from "./script";

describe("demo trigger", () => {
  it("starts on three taps within 1.2s", () => {
    expect(isTripleTap([0, 400, 900])).toBe(true);
  });
  it("ignores slow taps", () => {
    expect(isTripleTap([0, 800, 1500])).toBe(false);
  });
  it("needs three taps", () => {
    expect(isTripleTap([0, 100])).toBe(false);
  });
});

describe("demo pacing", () => {
  it("pauses longer after punctuation than letters", () => {
    expect(typingDelay(".", 1, () => 0)).toBeGreaterThan(typingDelay("a", 1, () => 0));
  });
  it("2x speed halves the delay", () => {
    expect(typingDelay("a", 2, () => 0)).toBe(Math.round(typingDelay("a", 1, () => 0) / 2));
    expect(replyDelay("hello", 2)).toBe(Math.round(replyDelay("hello", 1) / 2));
  });
});

describe("stepping back", () => {
  const anchors = [true, true, true, false, true];
  it("goes to the step before the current one", () => {
    expect(previousStep(2, anchors)).toBe(1);
  });
  it("replays the first step when already on it", () => {
    expect(previousStep(0, anchors)).toBe(0);
  });
  it("skips a transition-only step", () => {
    expect(previousStep(4, anchors)).toBe(2);
  });
  it("returns to the last step once the demo is complete", () => {
    expect(previousStep(5, anchors)).toBe(4);
  });
});
