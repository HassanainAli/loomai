// Presenter-only autoplay demo (SCRUM-55): Alex's scripted journey. Copy only, no app logic.

export const DEMO_MATCH_NAME = "Maya";

export const DEMO_SCRIPT = {
  intention: "Committed, long-term relationship",
  seeds: [
    "I ask for a minute to cool off, then come back and talk it through. I'd rather fix it than win it.",
    "Slow coffee on the Ave, a long walk around Green Lake, then cooking something new and a movie at night.",
    "The 44 bus is never on time, and pineapple on pizza is completely fine.",
  ],
  balance: "The Mirror",
  gender: "Man",
  seeking: "Women",
  campus: "UW Seattle",
  classYear: "Senior",
  major: "Computer Science",
  typedHobby: "Photography",
  pickedHobbies: ["Coffee", "Thrifting"],
  dailyAnswer: "Coffee and a quiet hangout on the fourth floor of Suzzallo. A little studying, a lot of talking between breaks.",
  chat: [
    { from: "me", text: "Hey Maya! Your rainy walk and hot chocolate answer sold me." },
    { from: "them", text: "Okay, I have to know. Fourth floor of Suzzallo or the reading room?" },
    { from: "me", text: "Fourth floor. The reading room is beautiful but way too quiet to think." },
    { from: "them", text: "Hot take, but I respect it. I sketch in there sometimes, it's my reset spot." },
    { from: "me", text: "That's so cool. What do you sketch?" },
    { from: "them", text: "Mostly buildings around campus. Architecture brain, I can't turn it off." },
    { from: "me", text: "So you'd be the perfect person to walk the Quad with when the cherry blossoms hit." },
    { from: "them", text: "Only if you're okay waiting while I take way too many photos." },
    { from: "me", text: "Deal. I'll bring the hot chocolate from the Ave." },
    { from: "them", text: "Thursday after class?" },
    { from: "me", text: "Thursday works. 4pm by the fountain?" },
    { from: "them", text: "See you there 🌸" },
  ] as { from: "me" | "them"; text: string }[],
};

export const DEMO_SPEEDS = [1, 1.5, 2] as const;
export type DemoSpeed = (typeof DEMO_SPEEDS)[number];

/** Human-like delay (ms) after typing one character, scaled by playback speed. */
export function typingDelay(ch: string, speed: number, rand: () => number = Math.random): number {
  let base = 48 + rand() * 40;
  if (ch === " ") base += 25;
  if (/[.,!?]/.test(ch)) base += 180;
  return Math.round(base / Math.max(speed, 0.25));
}

/** How long Maya "types" before her reply lands, scaled by speed. */
export function replyDelay(text: string, speed: number): number {
  return Math.round(Math.min(900 + text.length * 22, 2600) / Math.max(speed, 0.25));
}

/** True when three taps landed inside the window (used for the hidden trigger). */
export function isTripleTap(times: number[], windowMs = 1200): boolean {
  if (times.length < 3) return false;
  const last = times[times.length - 1] ?? 0;
  const third = times[times.length - 3] ?? 0;
  return last - third <= windowMs;
}

/**
 * Which step the "previous step" control lands on. `anchors[i]` is false for a step that is
 * only a transition (no screen of its own). `current` equals anchors.length once the demo is done.
 */
export function previousStep(current: number, anchors: boolean[]): number {
  if (current >= anchors.length) return Math.max(anchors.length - 1, 0);
  let i = current - 1;
  while (i > 0 && anchors[i] === false) i--;
  return Math.max(i, 0);
}
