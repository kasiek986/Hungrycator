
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

// Licznik zapewnia unikalne nazwy propozycji.
let proposalCounter = 0;

// Funkcja pomocnicza tworząca propozycję do testów.
async function createProposal() {
    proposalCounter++;

    const response = await request(app)
        .post("/api/proposals")
        .set("X-User-Id", "ania")
        .send({
            name: `Propozycja do usunięcia ${proposalCounter}`,
            date: "2026-12-20",
            mealType: "dinner",
        });

    if (response.status !== 201) {
        throw new Error(
            `Nie udało się utworzyć propozycji: ${JSON.stringify(response.body)}`
        );
    }

    return response.body.id;
}

describe("DELETE /api/proposals/:id", () => {
    test("autor może usunąć swoją propozycję", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .delete(`/api/proposals/${proposalId}`)
            .set("X-User-Id", "ania");

        expect(response.status).toBe(204);

        // Sprawdzamy, czy propozycja rzeczywiście została usunięta.
        const checkResponse = await request(app)
            .put(`/api/proposals/${proposalId}/vote`)
            .set("X-User-Id", "marek")
            .send({ value: "yes" });

        expect(checkResponse.status).toBe(404);
    });

    test("inny domownik nie może usunąć cudzej propozycji", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .delete(`/api/proposals/${proposalId}`)
            .set("X-User-Id", "marek");

        expect(response.status).toBe(403);
    });

    test("zwraca status 404 dla nieistniejącej propozycji", async () => {
        const response = await request(app)
            .delete("/api/proposals/nieistniejace-id")
            .set("X-User-Id", "ania");

        expect(response.status).toBe(404);
    });

    test("zwraca status 401 bez nagłówka X-User-Id", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .delete(`/api/proposals/${proposalId}`);

        expect(response.status).toBe(401);
    });

    test("zwraca status 403 dla nieznanego użytkownika", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .delete(`/api/proposals/${proposalId}`)
            .set("X-User-Id", "intruz");

        expect(response.status).toBe(403);
    });
});
