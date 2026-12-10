import { GUEST_PROMPT } from "./types";

export type CurrentPrompt = { id: number | null; text: string; dropDate: string | null };
type PromptRow = { id: number; prompt_text: string; drop_date: string };

export async function loadCurrentPrompt(
  isGuest: boolean,
  fetchLive: () => PromiseLike<{ data: PromptRow[] | null; error: unknown }>,
): Promise<CurrentPrompt> {
  const fallback = { id: null, text: GUEST_PROMPT, dropDate: null };
  if (isGuest) return fallback;
  const { data, error } = await fetchLive();
  const row = !error ? data?.[0] : null;
  return row ? { id: row.id, text: row.prompt_text, dropDate: row.drop_date } : fallback;
}