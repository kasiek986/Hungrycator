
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

// Licznik zapewnia unikalne nazwy propozycji w kolejnych testach.
let proposalCounter = 0;

// Funkcja pomocnicza tworząca propozycję do testów głosowania.
async function createProposal() {
    proposalCounter++;

    const response = await request(app)
        .post("/api/proposals")
        .set("X-User-Id", "ania")
        .send({
            name: `Testowy obiad ${proposalCounter}`,
            date: "2026-12-20",
            mealType: "dinner",
        });

    // Sprawdzamy, czy propozycja została poprawnie utworzona.
    if (response.status !== 201) {
        throw new Error(
            `Nie udało się utworzyć propozycji: ${JSON.stringify(response.body)}`
        );
    }

    return response.body.id;
}

describe("PUT /api/proposals/:id/vote", () => {
    test("pozwala oddać głos Tak", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .put(`/api/proposals/${proposalId}/vote`)
            .set("X-User-Id", "marek")
            .send({ value: "yes" });

        expect(response.status).toBe(200);
        expect(response.body.summary.yes).toBe(2);
    });

    test("pozwala oddać głos Nie", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .put(`/api/proposals/${proposalId}/vote`)
            .set("X-User-Id", "marek")
            .send({ value: "no" });

        expect(response.status).toBe(200);
        expect(response.body.summary.no).toBe(1);
    });

    test("pozwala oddać głos Może", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .put(`/api/proposals/${proposalId}/vote`)
            .set("X-User-Id", "marek")
            .send({ value: "maybe" });

        expect(response.status).toBe(200);
        expect(response.body.summary.maybe).toBe(1);
    });

    test("zmiana głosu nadpisuje poprzedni głos", async () => {
        const proposalId = await createProposal();

        await request(app)
            .put(`/api/proposals/${proposalId}/vote`)
            .set("X-User-Id", "marek")
            .send({ value: "yes" });

        const response = await request(app)
            .put(`/api/proposals/${proposalId}/vote`)
            .set("X-User-Id", "marek")
            .send({ value: "no" });

        expect(response.status).toBe(200);
        expect(response.body.summary.yes).toBe(1);
        expect(response.body.summary.no).toBe(1);
    });

    test("odrzuca niepoprawną wartość głosu", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .put(`/api/proposals/${proposalId}/vote`)
            .set("X-User-Id", "marek")
            .send({ value: "invalid" });

        expect(response.status).toBe(400);
    });

    test("zwraca status 401 bez nagłówka X-User-Id", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .put(`/api/proposals/${proposalId}/vote`)
            .send({ value: "yes" });

        expect(response.status).toBe(401);
    });

    test("zwraca status 403 dla nieznanego użytkownika", async () => {
        const proposalId = await createProposal();

        const response = await request(app)
            .put(`/api/proposals/${proposalId}/vote`)
            .set("X-User-Id", "intruz")
            .send({ value: "yes" });

        expect(response.status).toBe(403);
    });
});
