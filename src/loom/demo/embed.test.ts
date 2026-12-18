import { describe, expect, it } from "vitest";
import { isAllowedEmbedOrigin, isEmbedSearch, parseEmbedCommand } from "./embed";

describe("embedded demo controls", () => {
  it("accepts only the approved portfolio origins", () => {
    expect(isAllowedEmbedOrigin("https://hassanainali.com")).toBe(true);
    expect(isAllowedEmbedOrigin("https://www.hassanainali.com")).toBe(true);
    expect(isAllowedEmbedOrigin("https://id-preview--bdb214c7-f57c-4ba3-ab93-5a6c543bedae.lovable.app")).toBe(true);
    expect(isAllowedEmbedOrigin("https://hassanain.lovable.app")).toBe(true);
    expect(isAllowedEmbedOrigin("https://id-preview--other.lovable.app")).toBe(false);
    expect(isAllowedEmbedOrigin("https://hassanain.lovable.app.evil.example")).toBe(false);
    expect(isAllowedEmbedOrigin("http://hassanain.lovable.app")).toBe(false);
    expect(isAllowedEmbedOrigin("https://evil.example")).toBe(false);
    expect(isAllowedEmbedOrigin("https://hassanainali.com.evil.example")).toBe(false);
    expect(isAllowedEmbedOrigin("http://localhost:9000")).toBe(false);
    expect(isAllowedEmbedOrigin("http://localhost:9000", true)).toBe(true);
  });

  it("accepts play, pause, restart, step and status commands", () => {
    for (const type of ["play", "pause", "restart", "next", "prev", "status"]) {
      expect(parseEmbedCommand({ source: "loom-demo", type })).toEqual({ type });
    }
  });

  it("accepts only the three playback speeds", () => {
    expect(parseEmbedCommand({ source: "loom-demo", type: "speed", value: 1.5 })).toEqual({ type: "speed", value: 1.5 });
    expect(parseEmbedCommand({ source: "loom-demo", type: "speed", value: 10 })).toBeNull();
    expect(parseEmbedCommand({ source: "loom-demo", type: "speed", value: "2" })).toBeNull();
    expect(parseEmbedCommand({ source: "loom-demo", type: "speed" })).toBeNull();
  });

  it("drops unknown commands and messages from other senders", () => {
    expect(parseEmbedCommand({ source: "loom-demo", type: "exit" })).toBeNull();
    expect(parseEmbedCommand({ source: "other", type: "play" })).toBeNull();
    expect(parseEmbedCommand({ type: "play" })).toBeNull();
    expect(parseEmbedCommand("play")).toBeNull();
    expect(parseEmbedCommand(null)).toBeNull();
  });

  it("turns on only when both demo and embed are set", () => {
    expect(isEmbedSearch({ demo: 1, embed: 1 })).toBe(true);
    expect(isEmbedSearch({ demo: "1", embed: "1" })).toBe(true);
    expect(isEmbedSearch({ embed: 1 })).toBe(false);
    expect(isEmbedSearch({ demo: 1 })).toBe(false);
  });
});
