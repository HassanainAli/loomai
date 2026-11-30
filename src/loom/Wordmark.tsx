import { useRef, type ElementType, type MouseEvent } from "react";
import { isTripleTap } from "./demo/script";

/** Window event fired by triple-tapping the yellow period (hidden presenter demo, SCRUM-55). */
export const DEMO_TRIGGER_EVENT = "loom:demo";

/** Brand wordmark: lowercase "loom" + bold yellow period. Single source of truth. */
export function Wordmark({
  as: Tag = "span",
  className = "",
}: {
  as?: ElementType;
  className?: string;
}) {
  const taps = useRef<number[]>([]);
  const onPeriod = (e: MouseEvent) => {
    taps.current = [...taps.current, Date.now()].slice(-3);
    e.preventDefault();
    if (isTripleTap(taps.current)) {
      taps.current = [];
      window.dispatchEvent(new Event(DEMO_TRIGGER_EVENT));
    }
  };
  return (
    <Tag className={`font-sans font-black lowercase tracking-[-0.05em] text-white ${className}`}>
      loom<span onClick={onPeriod} className="font-black text-[#FACC15]">.</span>
    </Tag>
  );
}
