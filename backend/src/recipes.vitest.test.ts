
import { describe, test, expect } from "vitest";
import request from "supertest";

import { createApp } from "./app.js";
import { HOUSEHOLD_ID, openDatabase } from "./db/database.js";
import { FridgeStore } from "./store/fridgeStore.js";
import { MealPlanStore } from "./store/mealPlanStore.js";

const db = openDatabase(":memory:");

const fridge = new FridgeStore(db, HOUSEHOLD_ID);

const store = new MealPlanStore({
    db,
    householdId: HOUSEHOLD_ID,
    fridge,
});

const app = createApp(store, fridge);

describe("GET /api/recipes", () => {
    test("zwraca status 200 dla zalogowanego domownika", async () => {
        const response = await request(app)
            .get("/api/recipes")
            .set("X-User-Id", "ania");

        expect(response.status).toBe(200);
    });

    test("zwraca listę przepisów", async () => {
        const response = await request(app)
            .get("/api/recipes")
            .set("X-User-Id", "ania");

        expect(Array.isArray(response.body)).toBe(true);
    });

    test("zwraca status 401 bez nagłówka X-User-Id", async () => {
        const response = await request(app)
            .get("/api/recipes");

        expect(response.status).toBe(401);
    });

    test("zwraca status 403 dla nieznanego użytkownika", async () => {
        const response = await request(app)
            .get("/api/recipes")
            .set("X-User-Id", "intruz");

        expect(response.status).toBe(403);
    });
});
