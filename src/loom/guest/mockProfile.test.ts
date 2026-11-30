import { describe, expect, it } from "vitest";
import { ELI_SAMPLE, MATCHES, MAYA_SAMPLE } from "../types";
import { guestCard, guestProfile } from "./mockProfile";

describe("guest profile data", () => {
  it("keeps Maya and Eli as the two guest matches", () => {
    expect(MATCHES).toHaveLength(2);
    expect(MATCHES.map((match) => match.name)).toEqual(["Maya", "Eli"]);
    expect(MAYA_SAMPLE.location).toBe("UW Seattle");
    expect(MAYA_SAMPLE.dailyAnswer).not.toBe(ELI_SAMPLE.dailyAnswer);
    expect(MAYA_SAMPLE.conflictAnswer).not.toBe(ELI_SAMPLE.conflictAnswer);
    expect(MAYA_SAMPLE.sundayAnswer).not.toBe(ELI_SAMPLE.sundayAnswer);
    expect(MAYA_SAMPLE.pace).not.toBe(ELI_SAMPLE.pace);
  });

  it("gives Alex his own profile instead of copying a sample match", () => {
    const alex = guestCard();
    expect(alex.name).toBe("Alex");
    for (const m of MATCHES) {
      expect(alex.dailyAnswer).not.toBe(m.dailyAnswer);
      expect(alex.conflictAnswer).not.toBe(m.conflictAnswer);
      expect(alex.sundayAnswer).not.toBe(m.sundayAnswer);
      expect(alex.pace).not.toBe(m.pace);
      expect(alex.hobbies).not.toEqual(m.hobbies);
    }
  });

  it("starts Alex with no photo so it has to be added in the Spec Sheet", () => {
    expect(guestProfile.photos).toEqual([]);
  });

  it("keeps guest edits local instead of changing the sample match", () => {
    const saved = guestProfile.major;
    try {
      guestProfile.major = "Psychology";
      expect(guestCard().major).toBe("Senior · Psychology");
      expect(ELI_SAMPLE.major).toBe("Senior · Computer Science");
    } finally {
      guestProfile.major = saved;
    }
  });
});