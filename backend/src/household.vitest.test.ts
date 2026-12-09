
import { describe, test, expect } from "vitest";
import request from "supertest";

import { createApp } from "./app.js";
import { HOUSEHOLD_ID, openDatabase } from "./db/database.js";
import { FridgeStore } from "./store/fridgeStore.js";
import { MealPlanStore } from "./store/mealPlanStore.js";

// Przygotowanie bazy danych
const db = openDatabase(":memory:");

// Przygotowanie magazynów
const fridge = new FridgeStore(db, HOUSEHOLD_ID);

const store = new MealPlanStore({
    db,
    householdId: HOUSEHOLD_ID,
    fridge,
});

// Utworzenie aplikacji Express
const app = createApp(store, fridge);

describe("GET /api/household", () => {
    test("zwraca status 200 dla zalogowanego domownika", async () => {
        const response = await request(app)
            .get("/api/household")
            .set("X-User-Id", "ania");

        expect(response.status).toBe(200);
    });

    test("zwraca dane gospodarstwa domowego", async () => {
        const response = await request(app)
            .get("/api/household")
            .set("X-User-Id", "ania");

        expect(response.body).toBeDefined();
        expect(response.body).not.toBeNull();
    });

    test("zwraca status 401, gdy brakuje nagłówka X-User-Id", async () => {
        const response = await request(app)
            .get("/api/household");

        expect(response.status).toBe(401);
    });

    test("zwraca status 403 dla nieznanego użytkownika", async () => {
        const response = await request(app)
            .get("/api/household")
            .set("X-User-Id", "intruz");

        expect(response.status).toBe(403);
    });
});
