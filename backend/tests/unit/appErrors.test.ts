import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createApp } from "../../src/app.js";
import {
  HOUSEHOLD_ID,
  openDatabase,
  type Database,
} from "../../src/db/database.js";
import { FridgeStore } from "../../src/store/fridgeStore.js";
import { MealPlanStore } from "../../src/store/mealPlanStore.js";
import { ShoppingListStore } from "../../src/store/shoppingListStore.js";

describe("obsługa błędów HTTP", () => {
  let db: Database;
  let fridge: FridgeStore;
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    db = openDatabase(":memory:");
    fridge = new FridgeStore(db, HOUSEHOLD_ID);
    const mealPlan = new MealPlanStore({
      db,
      householdId: HOUSEHOLD_ID,
      fridge,
    });
    const shoppingList = new ShoppingListStore(db, HOUSEHOLD_ID, fridge);
    server = createApp(mealPlan, fridge, shoppingList).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    db.close();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("zwraca 400 dla niepoprawnego JSON-a", async () => {
    const response = await fetch(`${baseUrl}/api/proposals`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-User-Id": "ania",
      },
      body: "{",
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Nieprawidłowy format JSON.",
    });
  });

  it("zwraca 401, gdy brakuje identyfikatora domownika", async () => {
    const response = await fetch(`${baseUrl}/api/household`);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: "Brak identyfikatora domownika.",
    });
  });

  it("zwraca 404 dla nieznanego zasobu API", async () => {
    const response = await fetch(`${baseUrl}/api/not-a-resource`, {
      headers: { "X-User-Id": "ania" },
    });

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: "Nie znaleziono zasobu.",
    });
  });

  it("loguje nieoczekiwany błąd i zwraca bezpieczny status 500", async () => {
    const error = new Error("database failure");
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(fridge, "list").mockImplementation(() => {
      throw error;
    });

    const response = await fetch(`${baseUrl}/api/fridge`, {
      headers: { "X-User-Id": "ania" },
    });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: "Wewnętrzny błąd serwera.",
    });
    expect(logError).toHaveBeenCalledWith(error);
  });
});
