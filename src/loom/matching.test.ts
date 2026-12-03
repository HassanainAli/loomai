import { describe, expect, it } from "vitest";
import { ageFromDob, parseHeightInches, rowToMatch } from "./types";

describe("onboarding parsing", () => {
  it("parses feet/inches height", () => {
    expect(parseHeightInches(`5'10"`)).toBe(70);
    expect(parseHeightInches("6 ft 1 in")).toBe(73);
    expect(parseHeightInches("tall")).toBeNull();
  });
  it("computes age before and after birthday", () => {
    const now = new Date(2026, 9, 23);
    expect(ageFromDob("2005-10-24", now)).toBe(20);
    expect(ageFromDob("2005-10-23", now)).toBe(21);
  });
  it("shows similarity as a percent", () => {
    const m = rowToMatch({ match_id: "x", display_name: "A", campus_hub: "UW Seattle", date_of_birth: null, height_in: null, intention: "committed", seed_prompts: null, daily_answer: "a", my_answer: "b", prompt_text: null, similarity_score: 0.734 });
    expect(m.similarity).toBe(73);
  });
});

import { matchState, cleanMessage } from "./types";
describe("match lifecycle states", () => {
  it("one-sided green light shows waiting", () => expect(matchState("greenlit")).toBe("waiting"));
  it("mutual with an open chat shows mutual", () => expect(matchState("mutual", "t1")).toBe("mutual"));
  it("mutual without an open chat counts as ended", () => expect(matchState("mutual", null)).toBe("ended"));
});
describe("message length rule", () => {
  it("rejects empty", () => expect(cleanMessage("   ")).toBeNull());
  it("accepts 1000 chars", () => expect(cleanMessage("a".repeat(1000))).toHaveLength(1000));
  it("rejects 1001 chars", () => expect(cleanMessage("a".repeat(1001))).toBeNull());
});

import { emptyQueueMessage } from "./types";
describe("edge case rules", () => {
  it("closed matches stay closed", () => expect(matchState("closed")).toBe("closed"));
  it("active chat explains the pause", () =>
    expect(emptyQueueMessage({ answered_today: false, had_match_last_drop: true, in_active_chat: true })).toMatch(/Focus Mode/));
  it("no answer today asks for the prompt", () =>
    expect(emptyQueueMessage({ answered_today: false, had_match_last_drop: true, in_active_chat: false })).toMatch(/before 8 PM/));
  it("no match last drop says so", () =>
    expect(emptyQueueMessage({ answered_today: false, had_match_last_drop: false, in_active_chat: false })).toMatch(/No match this time/));
});

import { campusProgressLabel } from "./types";
describe("campus threshold", () => {
  it("shows progress toward 20", () => {
    expect(campusProgressLabel({ campus: "UW", participants: 14, threshold: 20, unlocked: false }))
      .toBe("Unlocking UW: 14 / 20 students verified for the first drop.");
  });
});

import { inviteText, emptyQueueHeadline } from "./types";
describe("quality floor messaging", () => {
  it("entered but unmatched says quality over random pairing", () =>
    expect(emptyQueueMessage({ answered_today: false, had_match_last_drop: false, in_active_chat: false, entered_last_drop: true }))
      .toBe("Quality over random pairing, always. If the vibe isn't there, we don't send them. Answer today's prompt for tonight's drop."));
  it("unmatched after entering gets the honest headline", () =>
    expect(emptyQueueHeadline({ answered_today: false, had_match_last_drop: false, in_active_chat: false, entered_last_drop: true }))
      .toBe("Nothing that felt right tonight."));
  it("other empty states keep the neutral headline", () => {
    expect(emptyQueueHeadline({ answered_today: true, had_match_last_drop: false, in_active_chat: false })).toBe("No matches yet.");
    expect(emptyQueueHeadline({ answered_today: false, had_match_last_drop: false, in_active_chat: true })).toBe("No matches yet.");
    expect(emptyQueueHeadline(null)).toBe("No matches yet.");
  });
  it("invite names the student's campus", () => expect(inviteText("UW Bothell")).toContain("UW Bothell"));
});
