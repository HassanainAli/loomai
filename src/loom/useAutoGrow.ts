import { useLayoutEffect, type RefObject } from "react";

// iMessage-style composer: grow a textarea with its content up to maxPx, then scroll inside.
export function useAutoGrow(ref: RefObject<HTMLTextAreaElement | null>, value: string, maxPx = 136) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const next = Math.min(el.scrollHeight, maxPx);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > maxPx ? "auto" : "hidden";
  }, [ref, value, maxPx]);
}
