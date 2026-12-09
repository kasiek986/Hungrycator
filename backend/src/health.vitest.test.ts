
import { describe, test, expect } from "vitest";
import request from "supertest";

import { createApp } from "./app.js";
import { HOUSEHOLD_ID, openDatabase } from "./db/database.js";
import { FridgeStore } from "./store/fridgeStore.js";
import { MealPlanStore } from "./store/mealPlanStore.js";

// Przygotowanie bazy danych
const db = openDatabase(":memory:");

// Utworzenie magazynu lodówki
const fridge = new FridgeStore(db, HOUSEHOLD_ID);

// Utworzenie magazynu planu posiłków
const store = new MealPlanStore({
    db,
    householdId: HOUSEHOLD_ID,
    fridge,
});

// Utworzenie aplikacji Express
const app = createApp(store, fridge);

describe("GET /api/health", () => {
    test("zwraca status 200", async () => {
        const response = await request(app)
            .get("/api/health");

        expect(response.status).toBe(200);
    });

    test("zwraca poprawny komunikat JSON", async () => {
        const response = await request(app)
            .get("/api/health");

        expect(response.body).toEqual({
            status: "ok",
            message: "Hungrycator API działa!",
        });
    });
});
