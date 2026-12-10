import { describe, expect, it } from "vitest";
import type { Member } from "../types";
import {
  defaultMealType,
  joinNames,
  memberById,
  toIsoDate,
  weekdayName,
} from "./meals";

describe("narzędzia posiłków", () => {
  it("formatuje lokalną datę jako ISO", () => {
    expect(toIsoDate(new Date(2026, 11, 9))).toBe("2026-12-09");
  });

  it("zwraca nazwę dnia tygodnia po polsku", () => {
    expect(weekdayName(new Date(2026, 11, 9))).toBe("Środa");
  });

  it.each([
    [3, "dinner"],
    [4, "breakfast"],
    [10, "breakfast"],
    [11, "lunch"],
    [15, "lunch"],
    [16, "dinner"],
  ] as const)("wybiera domyślny posiłek dla godziny %i", (hour, expected) => {
    const date = new Date(2026, 11, 9, hour);
    expect(defaultMealType(date)).toBe(expected);
  });

  it.each([
    [[], ""],
    [["Ania"], "Ania"],
    [["Ania", "Marek"], "Ania i Marek"],
    [["Ania", "Marek", "Ola"], "Ania, Marek i Ola"],
  ] as const)("łączy listę imion %j", (names, expected) => {
    expect(joinNames([...names])).toBe(expected);
  });

  it("znajduje domownika po identyfikatorze", () => {
    const members: Member[] = [
      {
        id: "ania",
        firstName: "Ania",
        firstNameGenitive: "Ani",
        fullName: "Ania Kowalska",
        role: "admin",
        color: "#22543a",
      },
    ];

    expect(memberById(members, "ania")).toBe(members[0]);
    expect(memberById(members, "marek")).toBeUndefined();
  });
});
