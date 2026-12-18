// Embed mode for the presenter demo: lets an approved outside page (the owner's portfolio)
// show the guest-only walkthrough in an iframe and drive it with messages. Copy and rules only.
import { DEMO_SPEEDS, type DemoSpeed } from "./script";

/** Tag on every message in either direction, so unrelated messages are ignored. */
export const EMBED_SOURCE = "loom-demo";

/** Sites allowed to control the embedded demo. */
export const EMBED_ALLOWED_ORIGINS: readonly string[] = [
  "https://hassanainali.com",
  "https://www.hassanainali.com",
  "https://id-preview--bdb214c7-f57c-4ba3-ab93-5a6c543bedae.lovable.app",
  "https://hassanain.lovable.app",
];

export type EmbedCommand =
  | { type: "play" | "pause" | "restart" | "next" | "prev" | "status" }
  | { type: "speed"; value: DemoSpeed };

/** `allowLocal` is for local development only (a test page on localhost). */
export function isAllowedEmbedOrigin(origin: string, allowLocal = false): boolean {
  if (EMBED_ALLOWED_ORIGINS.includes(origin)) return true;
  return allowLocal && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

/** Accepts only the fixed command list; anything else is dropped. */
export function parseEmbedCommand(data: unknown): EmbedCommand | null {
  if (typeof data !== "object" || data === null) return null;
  const msg = data as Record<string, unknown>;
  if (msg["source"] !== EMBED_SOURCE) return null;
  const type = msg["type"];
  if (type === "play" || type === "pause" || type === "restart" || type === "next" || type === "prev" || type === "status") return { type };
  if (type === "speed") {
    const value = DEMO_SPEEDS.find((v) => v === msg["value"]);
    return value ? { type, value } : null;
  }
  return null;
}

/** Embed mode needs both flags: /?demo=1&embed=1 */
export function isEmbedSearch(search: Record<string, unknown>): boolean {
  return String(search["demo"]) === "1" && String(search["embed"]) === "1";
}
