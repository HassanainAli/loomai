/** The end of the profile must be visible inside its own scrolling viewport. */
export function profileEndVisible(end: { top: number; bottom: number }, viewport: { top: number; bottom: number }): boolean {
  return end.top >= viewport.top - 1 && end.bottom <= viewport.bottom + 1;
}