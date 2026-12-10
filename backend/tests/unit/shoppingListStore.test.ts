import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  HOUSEHOLD_ID,
  openDatabase,
  type Database,
} from "../../src/db/database.js";
import { ApiError } from "../../src/errors.js";
import { FridgeStore } from "../../src/store/fridgeStore.js";
import { ShoppingListStore } from "../../src/store/shoppingListStore.js";

describe("ShoppingListStore", () => {
  let db: Database;
  let fridge: FridgeStore;
  let shoppingList: ShoppingListStore;

  beforeEach(() => {
    db = openDatabase(":memory:");
    fridge = new FridgeStore(db, HOUSEHOLD_ID);
    shoppingList = new ShoppingListStore(
      db,
      HOUSEHOLD_ID,
      fridge,
      () => new Date("2026-12-09T12:00:00.000Z"),
    );
  });

  afterEach(() => {
    db.close();
  });

  it("zaczyna z pustą listą", () => {
    expect(shoppingList.list()).toEqual([]);
  });

  it("dodaje brakujące składniki, zachowuje ilość i pomija składniki z lodówki", () => {
    const added = shoppingList.addMissingFromRecipe(
      "makaron-ze-szpinakiem",
      "ania",
    );

    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({
      name: "Ser parmezan",
      quantity: 50,
      unit: "g",
      isBought: false,
      sourceRecipeId: "makaron-ze-szpinakiem",
    });
    expect(shoppingList.list()).toEqual(added);
    expect(fridge.has("Ser parmezan")).toBe(false);
  });

  it("nie dodaje ponownie aktywnej pozycji", () => {
    shoppingList.addMissingFromRecipe("makaron-ze-szpinakiem", "ania");

    expect(
      shoppingList.addMissingFromRecipe("makaron-ze-szpinakiem", "marek"),
    ).toEqual([]);
    expect(shoppingList.list()).toHaveLength(1);
  });

  it("po oznaczeniu jako kupione pozwala wyczyścić tylko kupione pozycje", () => {
    const [bought] = shoppingList.addMissingFromRecipe(
      "makaron-ze-szpinakiem",
      "ania",
    );
    expect(bought).toBeDefined();
    shoppingList.setBought(bought!.id, "ania", true);
    const [pending] = shoppingList.addMissingFromRecipe(
      "makaron-ze-szpinakiem",
      "marek",
    );
    expect(pending).toBeDefined();

    shoppingList.clearBought();

    expect(shoppingList.list()).toEqual([pending]);
    expect(shoppingList.list()[0]?.isBought).toBe(false);
  });

  it("pozwala cofnąć oznaczenie zakupu", () => {
    const [item] = shoppingList.addMissingFromRecipe(
      "makaron-ze-szpinakiem",
      "ania",
    );
    expect(item).toBeDefined();
    shoppingList.setBought(item!.id, "ania", true);

    expect(shoppingList.setBought(item!.id, "marek", false).isBought).toBe(
      false,
    );
  });

  it("zgłasza 404 dla obcego przepisu i brakującej pozycji", () => {
    expect(() =>
      shoppingList.addMissingFromRecipe("nie-ma-takiego-przepisu", "ania"),
    ).toThrowError(ApiError);
    expect(() =>
      shoppingList.setBought("missing-id", "ania", true),
    ).toThrowError(ApiError);
  });
});
