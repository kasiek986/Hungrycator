import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { after, before, describe, test } from "node:test";
import { createApp } from "./app.js";
import { HOUSEHOLD_ID, openDatabase } from "./db/database.js";
import { FridgeStore } from "./store/fridgeStore.js";
import { MealPlanStore } from "./store/mealPlanStore.js";
import { ShoppingListStore } from "./store/shoppingListStore.js";
import type { ShoppingListItem } from "./store/shoppingListStore.js";

let server: Server;
let baseUrl: string;

async function api(
  method: string,
  path: string,
  userId: string | null = "ania",
  body?: unknown,
): Promise<{ status: number; data: unknown }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (userId) {
    headers["X-User-Id"] = userId;
  }
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

before(async () => {
  const db = openDatabase(":memory:");
  const fridge = new FridgeStore(db, HOUSEHOLD_ID);
  const store = new MealPlanStore({ db, householdId: HOUSEHOLD_ID, fridge });
  const shoppingList = new ShoppingListStore(db, HOUSEHOLD_ID, fridge);
  server = createApp(store, fridge, shoppingList).listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
});

describe("S-04: lista zakupów z brakujących składników", () => {
  test("dodaje brakujące składniki przepisu wraz z ilością do wspólnej listy", async () => {
    const added = await api(
      "POST",
      "/api/shopping-list/recipes/makaron-ze-szpinakiem/missing",
    );
    assert.equal(added.status, 201);
    assert.deepEqual(added.data, [
      {
        id: (added.data as ShoppingListItem[])[0]?.id,
        name: "Ser parmezan",
        quantity: 50,
        unit: "g",
        isBought: false,
        sourceRecipeId: "makaron-ze-szpinakiem",
      },
    ]);

    const listed = await api("GET", "/api/shopping-list", "marek");
    assert.equal(listed.status, 200);
    assert.deepEqual(listed.data, added.data);
  });

  test("ponowne dodanie nie powiela pozycji, a składnik można oznaczyć jako kupiony", async () => {
    const list = (await api("GET", "/api/shopping-list"))
      .data as ShoppingListItem[];
    const parmesan = list.find((item) => item.name === "Ser parmezan");
    assert.ok(parmesan);

    const duplicate = await api(
      "POST",
      "/api/shopping-list/recipes/makaron-ze-szpinakiem/missing",
    );
    assert.deepEqual(duplicate.data, []);

    const bought = await api(
      "PATCH",
      `/api/shopping-list/${parmesan.id}`,
      "marek",
      { isBought: true },
    );
    assert.equal(bought.status, 200);
    assert.equal((bought.data as ShoppingListItem).isBought, true);

    const stillMissing = (await api("GET", "/api/recipes?q=makaron")).data as {
      ingredients: { name: string; inFridge: boolean }[];
    }[];
    assert.equal(
      stillMissing[0]?.ingredients.find(
        (ingredient) => ingredient.name === "Ser parmezan",
      )?.inFridge,
      false,
    );

    await api(
      "POST",
      "/api/shopping-list/recipes/makaron-ze-szpinakiem/missing",
    );
    const reset = await api("DELETE", "/api/shopping-list/bought", "ania");
    assert.equal(reset.status, 204);
    const afterReset = (await api("GET", "/api/shopping-list"))
      .data as ShoppingListItem[];
    assert.equal(afterReset.length, 1);
    assert.equal(afterReset[0]?.isBought, false);

    const invalid = await api(
      "PATCH",
      `/api/shopping-list/${parmesan.id}`,
      "marek",
      { isBought: "tak" },
    );
    assert.equal(invalid.status, 400);
  });

  test("wymaga członkostwa w gospodarstwie i odrzuca nieznany przepis", async () => {
    assert.equal((await api("GET", "/api/shopping-list", null)).status, 401);
    assert.equal(
      (await api("GET", "/api/shopping-list", "intruz")).status,
      403,
    );
    assert.equal(
      (await api("POST", "/api/shopping-list/recipes/nieznany/missing", "ania"))
        .status,
      404,
    );
  });
});
