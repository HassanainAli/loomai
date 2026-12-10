import { describe, expect, it, vi } from "vitest";
import { loadCurrentPrompt } from "./current-prompt";
import { GUEST_PROMPT, MATCHES } from "./types";

describe("daily prompt selection", () => {
  it("keeps guest and demo questions aligned with sample profiles without fetching live data", async () => {
    const fetchLive = vi.fn();
    expect(await loadCurrentPrompt(true, fetchLive)).toEqual({ id: null, text: GUEST_PROMPT, dropDate: null });
    expect(fetchLive).not.toHaveBeenCalled();
    for (const match of MATCHES) expect(match.promptText).toBe(GUEST_PROMPT);
  });

  it("preserves the live question and submission identifiers for signed-in users", async () => {
    const fetchLive = vi.fn().mockResolvedValue({ data: [{ id: 20, prompt_text: "Today's live question", drop_date: "2026-12-10" }], error: null });
    expect(await loadCurrentPrompt(false, fetchLive)).toEqual({ id: 20, text: "Today's live question", dropDate: "2026-12-10" });
    expect(fetchLive).toHaveBeenCalledOnce();
  });
});