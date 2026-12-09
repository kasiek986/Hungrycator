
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

let proposalCounter = 0;

// Funkcja pomocnicza tworząca propozycję.
async function createProposal(
    date = "2026-12-20",
    mealType = "dinner",
) {
    proposalCounter++;

    const response = await request(app)
        .post("/api/proposals")
        .set("X-User-Id", "ania")
        .send({
            name: `Testowy posiłek ${proposalCounter}`,
            date,
            mealType,
        });

    if (response.status !== 201) {
        throw new Error(
            `Nie udało się utworzyć propozycji: ${JSON.stringify(response.body)}`
        );
    }

    return response.body;
}

describe("GET /api/proposals", () => {
    test("zwraca listę propozycji", async () => {
        await createProposal();

        const response = await request(app)
            .get("/api/proposals?date=2026-12-20&mealType=dinner")
            .set("X-User-Id", "ania");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBeGreaterThan(0);
    });

    test("filtruje propozycje po dacie", async () => {
        await createProposal("2026-12-20", "dinner");
        await createProposal("2026-12-21", "dinner");

        const response = await request(app)
            .get("/api/proposals?date=2026-12-20&mealType=dinner")
            .set("X-User-Id", "ania");

        expect(response.status).toBe(200);

        expect(
            response.body.every(
                (proposal: { date: string }) =>
                    proposal.date === "2026-12-20"
            )
        ).toBe(true);
    });

    test("filtruje propozycje po typie posiłku", async () => {
        await createProposal("2026-12-22", "breakfast");
        await createProposal("2026-12-22", "dinner");

        const response = await request(app)
            .get("/api/proposals?date=2026-12-22&mealType=dinner")
            .set("X-User-Id", "ania");

        expect(response.status).toBe(200);

        expect(
            response.body.every(
                (proposal: { mealType: string }) =>
                    proposal.mealType === "dinner"
            )
        ).toBe(true);
    });

    test("zwraca status 400 dla niepoprawnej daty", async () => {
        const response = await request(app)
            .get("/api/proposals?date=niepoprawna-data&mealType=dinner")
            .set("X-User-Id", "ania");

        expect(response.status).toBe(400);
    });

    test("zwraca status 400 dla niepoprawnego typu posiłku", async () => {
        const response = await request(app)
            .get("/api/proposals?date=2026-12-20&mealType=invalid")
            .set("X-User-Id", "ania");

        expect(response.status).toBe(400);
    });

    test("zwraca status 401 bez nagłówka X-User-Id", async () => {
        const response = await request(app)
            .get("/api/proposals?date=2026-12-20&mealType=dinner");

        expect(response.status).toBe(401);
    });

    test("zwraca status 403 dla nieznanego użytkownika", async () => {
        const response = await request(app)
            .get("/api/proposals?date=2026-12-20&mealType=dinner")
            .set("X-User-Id", "intruz");

        expect(response.status).toBe(403);
    });
});
