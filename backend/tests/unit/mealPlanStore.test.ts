import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  HOUSEHOLD_ID,
  openDatabase,
  type Database,
} from "../../src/db/database.js";
import { ApiError } from "../../src/errors.js";
import { FridgeStore } from "../../src/store/fridgeStore.js";
import { MealPlanStore } from "../../src/store/mealPlanStore.js";

const DATE = "2026-12-09";

describe("MealPlanStore", () => {
  let db: Database;
  let store: MealPlanStore;

  beforeEach(() => {
    db = openDatabase(":memory:");
    const fridge = new FridgeStore(db, HOUSEHOLD_ID);
    store = new MealPlanStore({
      db,
      householdId: HOUSEHOLD_ID,
      fridge,
      now: () => new Date("2026-12-09T12:00:00.000Z"),
    });
  });

  afterEach(() => {
    db.close();
  });

  it("returns the household and resolves members", () => {
    expect(store.getHousehold()).toMatchObject({
      id: HOUSEHOLD_ID,
      members: [{ id: "ania" }, { id: "marek" }, { id: "ola" }],
    });
    expect(store.findMember("ania")?.fullName).toBe("Ania Kowalska");
    expect(store.findMember("intruder")).toBeUndefined();
  });

  it("lists matching recipes with current ingredient availability", () => {
    const recipes = store.listRecipes("MAKARON ZE SZPINAKIEM");

    expect(recipes).toHaveLength(1);
    expect(recipes[0]?.name).toBe("Makaron ze szpinakiem");
    expect(
      recipes[0]?.ingredients.find(
        (ingredient) => ingredient.name === "Makaron",
      )?.inFridge,
    ).toBe(true);
    expect(
      recipes[0]?.ingredients.find(
        (ingredient) => ingredient.name === "Ser parmezan",
      )?.inFridge,
    ).toBe(false);
  });

  it("creates recipe and custom proposals and lists them by day and meal", () => {
    const recipeProposal = store.createProposal("ania", {
      date: DATE,
      mealType: "dinner",
      recipeId: "makaron-ze-szpinakiem",
    });
    const customProposal = store.createProposal("marek", {
      date: DATE,
      mealType: "dinner",
      name: "Kebab",
    });
    const inferredRecipeProposal = store.createProposal("ola", {
      date: DATE,
      mealType: "lunch",
      name: "Makaron ze szpinakiem",
    });

    expect(recipeProposal.recipe?.id).toBe("makaron-ze-szpinakiem");
    expect(recipeProposal.votes).toMatchObject([
      { memberId: "ania", value: "yes" },
    ]);
    expect(customProposal.recipe).toBeNull();
    expect(
      store.listProposals(DATE, "dinner").map((proposal) => proposal.name),
    ).toEqual(["Makaron ze szpinakiem", "Kebab"]);
    expect(inferredRecipeProposal.recipe?.name).toBe("Makaron ze szpinakiem");
    expect(store.listProposals(DATE, "breakfast")).toEqual([]);
  });

  it("rejects duplicate proposals and invalid custom names", () => {
    store.createProposal("ania", {
      date: DATE,
      mealType: "dinner",
      name: "Kebab",
    });
    expect(() =>
      store.createProposal("marek", {
        date: DATE,
        mealType: "dinner",
        name: "  kebab ",
      }),
    ).toThrowError(ApiError);
    expect(() =>
      store.createProposal("marek", {
        date: DATE,
        mealType: "lunch",
        name: " ",
      }),
    ).toThrowError(ApiError);
    expect(() =>
      store.createProposal("marek", {
        date: DATE,
        mealType: "lunch",
        name: "x".repeat(61),
      }),
    ).toThrowError(ApiError);
  });

  it("updates votes and recalculates the result when a member changes their vote", () => {
    const created = store.createProposal("ania", {
      date: DATE,
      mealType: "dinner",
      recipeId: "makaron-ze-szpinakiem",
    });
    store.castVote("marek", created.id, "yes");
    const accepted = store.castVote("ola", created.id, "no");
    expect(accepted.status).toBe("accepted");
    expect(accepted.summary).toMatchObject({ yes: 2, no: 1 });

    const rejected = store.castVote("marek", created.id, "no");
    expect(rejected.status).toBe("rejected");
    expect(rejected.summary).toMatchObject({ yes: 1, no: 2 });
    expect(rejected.votes).toHaveLength(3);
  });

  it("only lets the author delete a proposal and returns 404 afterwards", () => {
    const created = store.createProposal("ania", {
      date: DATE,
      mealType: "dinner",
      name: "Kebab",
    });
    expect(() => store.deleteProposal("marek", created.id)).toThrowError(
      ApiError,
    );

    store.deleteProposal("ania", created.id);
    expect(() => store.deleteProposal("ania", created.id)).toThrowError(
      ApiError,
    );
  });

  it("returns 404 for missing household or recipe", () => {
    const missingHousehold = new MealPlanStore({
      db,
      householdId: "missing-household",
      fridge: new FridgeStore(db, "missing-household"),
    });
    expect(() => missingHousehold.getHousehold()).toThrowError(ApiError);
    expect(() =>
      store.createProposal("ania", {
        date: DATE,
        mealType: "dinner",
        recipeId: "missing-recipe",
      }),
    ).toThrowError(ApiError);
  });
});
