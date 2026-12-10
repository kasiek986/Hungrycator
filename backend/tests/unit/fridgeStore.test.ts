import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  HOUSEHOLD_ID,
  openDatabase,
  type Database,
} from "../../src/db/database.js";
import { ApiError } from "../../src/errors.js";
import { FridgeStore } from "../../src/store/fridgeStore.js";

describe("FridgeStore", () => {
  let db: Database;
  let fridge: FridgeStore;

  beforeEach(() => {
    db = openDatabase(":memory:");
    fridge = new FridgeStore(
      db,
      HOUSEHOLD_ID,
      () => new Date("2026-12-09T12:00:00"),
    );
  });

  afterEach(() => {
    db.close();
  });

  it("szuka produktów po nazwie bez uwzględniania wielkości liter i spacji", () => {
    expect(fridge.has("makaron")).toBe(true);
    expect(fridge.has("  MAKARON ")).toBe(true);
    expect(fridge.has("Ser parmezan")).toBe(false);
  });

  it("dodaje produkt z datą ważności i wylicza jego status", () => {
    const item = fridge.add({
      name: "Ser parmezan",
      category: "dairy",
      quantity: 1,
      unit: "opak.",
      expiry: "date",
      expiresOn: "2026-12-11",
    });

    expect(item).toMatchObject({
      name: "Ser parmezan",
      daysLeft: 2,
      eatFirst: true,
    });
  });

  it("odrzuca powtórny produkt z czytelnym błędem 409", () => {
    try {
      fridge.add({
        name: "makaron",
        category: "other",
        quantity: 1,
        unit: "opak.",
        expiry: "week",
        expiresOn: null,
      });
      throw new Error("Oczekiwano błędu duplikatu.");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 409 });
    }
  });

  it("zmienia ilość i usuwa produkt po zmniejszeniu do zera", () => {
    expect(fridge.changeQuantity("jajka", 1)?.quantity).toBe(9);
    expect(fridge.changeQuantity("jajka", -1)?.quantity).toBe(8);
    expect(fridge.changeQuantity("jajka", -8)).toBeNull();
    expect(fridge.has("Jajka")).toBe(false);
  });

  it("odrzuca zwiększenie ilości ponad limit", () => {
    fridge.add({
      name: "Duży zapas",
      category: "other",
      quantity: 999,
      unit: "szt.",
      expiry: "later",
      expiresOn: null,
    });
    const item = fridge.list().find((entry) => entry.name === "Duży zapas");
    expect(item).toBeDefined();
    expect(() => fridge.changeQuantity(item?.id ?? "", 1)).toThrowError(
      ApiError,
    );
  });

  it("odrzuca produkt z datą ważności w przeszłości", () => {
    expect(() =>
      fridge.add({
        name: "Przeterminowany ser",
        category: "dairy",
        quantity: 1,
        unit: "szt.",
        expiry: "date",
        expiresOn: "2026-12-08",
      }),
    ).toThrowError(ApiError);
  });
});
