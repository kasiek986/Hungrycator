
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

describe("POST /api/proposals", () => {
    test("tworzy propozycję własnego dania", async () => {
        const response = await request(app)
            .post("/api/proposals")
            .set("X-User-Id", "ania")
            .send({
                name: "Pizza domowa",
                date: "2026-12-10",
                mealType: "dinner",
            });

        expect(response.status).toBe(201);
        expect(response.body.name).toBe("Pizza domowa");
    });

    test("autor propozycji automatycznie otrzymuje głos Tak", async () => {
        const response = await request(app)
            .post("/api/proposals")
            .set("X-User-Id", "ania")
            .send({
                name: "Zupa pomidorowa",
                date: "2026-12-11",
                mealType: "lunch",
            });

        expect(response.status).toBe(201);
        expect(response.body.votes).toHaveLength(1);
        expect(response.body.votes[0]).toMatchObject({
            memberId: "ania",
            value: "yes",
        });
    });

    test("odrzuca propozycję bez nazwy dania", async () => {
        const response = await request(app)
            .post("/api/proposals")
            .set("X-User-Id", "ania")
            .send({
                date: "2026-12-12",
                mealType: "dinner",
            });

        expect(response.status).toBe(400);
    });

    test("odrzuca nazwę dłuższą niż 60 znaków", async () => {
        const response = await request(app)
            .post("/api/proposals")
            .set("X-User-Id", "ania")
            .send({
                name: "A".repeat(61),
                date: "2026-12-13",
                mealType: "dinner",
            });

        expect(response.status).toBe(400);
    });

    test("odrzuca ponowne dodanie tej samej propozycji na ten sam posiłek", async () => {
        const proposal = {
            name: "Naleśniki",
            date: "2026-12-14",
            mealType: "dinner",
        };

        await request(app)
            .post("/api/proposals")
            .set("X-User-Id", "ania")
            .send(proposal);

        const response = await request(app)
            .post("/api/proposals")
            .set("X-User-Id", "marek")
            .send(proposal);

        expect(response.status).toBe(409);
    });

    test("zwraca status 401 bez nagłówka X-User-Id", async () => {
        const response = await request(app)
            .post("/api/proposals")
            .send({
                name: "Risotto",
                date: "2026-12-15",
                mealType: "dinner",
            });

        expect(response.status).toBe(401);
    });

    test("zwraca status 403 dla nieznanego użytkownika", async () => {
        const response = await request(app)
            .post("/api/proposals")
            .set("X-User-Id", "intruz")
            .send({
                name: "Risotto",
                date: "2026-12-15",
                mealType: "dinner",
            });

        expect(response.status).toBe(403);
    });
});
