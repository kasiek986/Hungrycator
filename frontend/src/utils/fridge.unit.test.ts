import { afterEach, describe, expect, it, vi } from "vitest";
import { daysUntil, describeDaysLeft, formatDate } from "./fridge";

afterEach(() => {
  vi.useRealTimers();
});

describe("formatowanie informacji o terminie", () => {
  it("formatuje datę ISO do formatu dziennego", () => {
    expect(formatDate("2026-12-05")).toBe("05.12.2026");
  });

  it("oblicza liczbę dni względem dzisiejszej daty", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 9, 12));

    expect(daysUntil("2026-12-10")).toBe(1);
    expect(daysUntil("2026-12-08")).toBe(-1);
  });

  it.each([
    [-1, "po terminie"],
    [0, "ważne do dziś"],
    [1, "jeszcze 1 dzień"],
    [3, "jeszcze 3 dni"],
  ] as const)("opisuje pozostałe dni: %i", (days, expected) => {
    expect(describeDaysLeft(days)).toBe(expected);
  });
});
