// GUEST MODE: dummy account used by the account menu, preview and edit screens.
// Delete with the rest of src/loom/guest/ before launch.
import { SEED_PROMPTS } from "../screens/Onboard2";
import { GUEST_PROMPT, type Match } from "../types";
import { DEMO_SCRIPT } from "../demo/script";

// Alex is his own person: none of these answers are shared with Eli or Maya.
// He starts with no photo, so guests (and the presenter demo) add one in the Spec Sheet.
export const guestProfile = {
  name: "Alex", age: 22, email: "alex.guest@uw.edu",
  gender: "Man", seeking: "Women", campus: "UW Seattle", classYear: "Senior", major: "Computer Science",
  hobbies: [...DEMO_SCRIPT.pickedHobbies, DEMO_SCRIPT.typedHobby],
  photos: [] as string[],
  intention: "committed" as "committed" | "intentional",
  balance: "mirror" as "mirror" | "counterweight",
  seeds: [...DEMO_SCRIPT.seeds],
  dailyAnswer: DEMO_SCRIPT.dailyAnswer,
};

export function guestCard(): Match {
  const g = guestProfile;
  return {
    id: "me", name: g.name, age: g.age, major: [g.classYear, g.major].filter(Boolean).join(" · "),
    location: g.campus,
    intention: g.intention === "committed" ? "Committed, long-term relationship" : "Intentional dating, open to seeing where it goes",
    photos: [...g.photos],
    hobbies: [...g.hobbies], whyMatched: "", promptText: GUEST_PROMPT,
    dailyAnswer: g.dailyAnswer,
    conflictAnswer: g.seeds[0] ?? "", sundayAnswer: g.seeds[1] ?? "", pace: g.seeds[2] ?? "",
  };
}
export const GUEST_SEED_COUNT = SEED_PROMPTS.length;
