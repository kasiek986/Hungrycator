import { describe, expect, it } from "vitest";
import { ApiError } from "../../src/errors.js";
import {
  MAX_PRODUCT_NAME_LENGTH,
  parseDate,
  parseMealType,
  parseNewFridgeItem,
  parseNewProposal,
  parseQuantityChange,
  parseShoppingItemBought,
  parseVoteValue,
} from "../../src/validation.js";

function expectBadRequest(action: () => unknown): void {
  try {
    action();
    throw new Error("Oczekiwano błędu walidacji.");
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400 });
  }
}

describe("walidacja dat", () => {
  it("akceptuje prawidłową datę ISO", () => {
    expect(parseDate("2024-02-29")).toBe("2024-02-29");
  });

  it.each(["2023-02-29", "2024-13-01", "09-12-2026", "", null, 123])(
    "odrzuca nieprawidłową datę: %s",
    (value) => {
      expectBadRequest(() => parseDate(value));
    },
  );
});

describe("walidacja propozycji i głosów", () => {
  it.each(["breakfast", "lunch", "dinner"] as const)(
    "akceptuje rodzaj posiłku %s",
    (mealType) => {
      expect(parseMealType(mealType)).toBe(mealType);
    },
  );

  it("odrzuca nieobsługiwany rodzaj posiłku", () => {
    expectBadRequest(() => parseMealType("supper"));
  });

  it.each(["yes", "maybe", "no"] as const)("akceptuje głos %s", (value) => {
    expect(parseVoteValue({ value })).toBe(value);
  });

  it.each([null, {}, { value: "sometimes" }, { value: 1 }, []])(
    "odrzuca nieprawidłowy głos: %j",
    (body) => {
      expectBadRequest(() => parseVoteValue(body));
    },
  );

  it("parsuje propozycję opartą o przepis", () => {
    expect(
      parseNewProposal({
        date: "2026-12-09",
        mealType: "dinner",
        recipeId: "makaron-ze-szpinakiem",
      }),
    ).toEqual({
      date: "2026-12-09",
      mealType: "dinner",
      recipeId: "makaron-ze-szpinakiem",
    });
  });

  it("parsuje własną nazwę dania", () => {
    expect(
      parseNewProposal({
        date: "2026-12-09",
        mealType: "lunch",
        name: "Kebab",
      }),
    ).toEqual({
      date: "2026-12-09",
      mealType: "lunch",
      name: "Kebab",
    });
  });

  it.each([null, [], {}, { date: "2026-02-30", mealType: "dinner" }])(
    "odrzuca niekompletną lub nieprawidłową propozycję: %j",
    (body) => {
      expectBadRequest(() => parseNewProposal(body));
    },
  );
});

describe("walidacja produktu lodówki", () => {
  const validItem = {
    name: "  Ser   parmezan ",
    category: "dairy",
    quantity: 2,
    unit: "opak.",
    expiry: "week",
  };

  it("normalizuje nazwę i uzupełnia brak daty dla gotowego terminu", () => {
    expect(parseNewFridgeItem(validItem)).toEqual({
      name: "Ser parmezan",
      category: "dairy",
      quantity: 2,
      unit: "opak.",
      expiry: "week",
      expiresOn: null,
    });
  });

  it("wymaga poprawnej daty przy opcji własnego terminu", () => {
    expect(
      parseNewFridgeItem({
        ...validItem,
        expiry: "date",
        expiresOn: "2026-12-12",
      }),
    ).toMatchObject({ expiry: "date", expiresOn: "2026-12-12" });
    expectBadRequest(() =>
      parseNewFridgeItem({ ...validItem, expiry: "date" }),
    );
    expectBadRequest(() =>
      parseNewFridgeItem({
        ...validItem,
        expiry: "date",
        expiresOn: "2026-02-30",
      }),
    );
  });

  it("akceptuje graniczne długości nazwy i ilości", () => {
    expect(
      parseNewFridgeItem({
        ...validItem,
        name: "x".repeat(MAX_PRODUCT_NAME_LENGTH),
        quantity: 999,
      }),
    ).toMatchObject({
      name: "x".repeat(MAX_PRODUCT_NAME_LENGTH),
      quantity: 999,
    });
  });

  it.each([
    { ...validItem, name: " " },
    { ...validItem, name: "x".repeat(MAX_PRODUCT_NAME_LENGTH + 1) },
    { ...validItem, quantity: 0 },
    { ...validItem, quantity: 1.5 },
    { ...validItem, quantity: 1000 },
    { ...validItem, category: "snacks" },
    { ...validItem, unit: "łyżki" },
    { ...validItem, expiry: "tomorrow" },
    null,
  ])("odrzuca nieprawidłowy produkt: %j", (body) => {
    expectBadRequest(() => parseNewFridgeItem(body));
  });

  it.each([1, -1])("akceptuje zmianę ilości %i", (change) => {
    expect(parseQuantityChange({ change })).toBe(change);
  });

  it.each([0, 2, -2, "1", null])("odrzuca zmianę ilości %j", (change) => {
    expectBadRequest(() => parseQuantityChange({ change }));
  });
});

describe("walidacja statusu zakupów", () => {
  it.each([true, false])("akceptuje status %s", (isBought) => {
    expect(parseShoppingItemBought({ isBought })).toBe(isBought);
  });

  it.each([{}, null, { isBought: "tak" }, { isBought: 1 }])(
    "odrzuca nieprawidłowy status: %j",
    (body) => {
      expectBadRequest(() => parseShoppingItemBought(body));
    },
  );
});
