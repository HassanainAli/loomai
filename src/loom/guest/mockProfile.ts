// GUEST MODE: dummy account used by the account menu, preview and edit screens.
// Delete with the rest of src/loom/guest/ before launch.
import { SEED_PROMPTS } from "../screens/Onboard2";
import { GUEST_PROMPT, type Match } from "../types";
import { DEMO_SCRIPT } from "../demo/script";
import alexPortraitAsset from "@/assets/alex-portrait.webp.asset.json";

// Alex is his own person: none of these answers are shared with Eli or Maya.
// He arrives with his own portrait so Preview/Edit always have something to show.
// The presenter demo clears it on start (resetGuestPhotos) so the walkthrough can
// watch the photo being added in the Spec Sheet, exactly like a real student.
export const ALEX_GUEST_PHOTO = alexPortraitAsset.url;
export const guestProfile = {
  name: "Alex", age: 22, email: "alex.guest@uw.edu",
  gender: "Man", seeking: "Women", campus: "UW Seattle", classYear: "Senior", major: "Computer Science",
  hobbies: [...DEMO_SCRIPT.pickedHobbies, DEMO_SCRIPT.typedHobby],
  photos: [ALEX_GUEST_PHOTO] as string[],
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

// GUEST MODE: presenter demo only. Empties Alex's photos so the Spec Sheet
// completion gate stays locked until the walkthrough uploads one.
export function resetGuestPhotos() {
  guestProfile.photos = [];
}

// GUEST MODE: puts Alex's portrait back after a demo run or an exit to guest mode.
export function restoreGuestPhotos() {
  guestProfile.photos = [ALEX_GUEST_PHOTO];
}
