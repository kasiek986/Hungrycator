import { describe, test, expect } from "vitest";
import request from "supertest";

import { createApp } from "./app.js";
import { HOUSEHOLD_ID, openDatabase } from "./db/database.js";
import { FridgeStore } from "./store/fridgeStore.js";
import { MealPlanStore } from "./store/mealPlanStore.js";
import { ShoppingListStore } from "./store/shoppingListStore.js";

const db = openDatabase(":memory:");

const fridge = new FridgeStore(db, HOUSEHOLD_ID);

const store = new MealPlanStore({
    db,
    householdId: HOUSEHOLD_ID,
    fridge,
});

const shoppingList = new ShoppingListStore(db, HOUSEHOLD_ID, fridge);
const app = createApp(store, fridge, shoppingList);

// Funkcja pomocnicza dodająca produkt do lodówki.
let productCounter = 0;

async function createFridgeItem(quantity = 2) {
    productCounter++;

    const response = await request(app)
        .post("/api/fridge")
        .set("X-User-Id", "ania")
        .send({
            name: `Testowy produkt ${productCounter}`,
            category: "dairy",
            quantity,
            unit: "szt.",
            expiry: "week",
        });

    if (response.status !== 201) {
        throw new Error(
            `Nie udało się dodać produktu: ${JSON.stringify(response.body)}`
        );
    }

    return response.body;
}

describe("GET /api/fridge", () => {
    test("zwraca listę produktów z lodówki", async () => {
        await createFridgeItem();

        const response = await request(app)
            .get("/api/fridge")
            .set("X-User-Id", "ania");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBeGreaterThan(0);
    });

    test("zwraca status 401 bez nagłówka X-User-Id", async () => {
        const response = await request(app)
            .get("/api/fridge");

        expect(response.status).toBe(401);
    });

    test("zwraca status 403 dla nieznanego użytkownika", async () => {
        const response = await request(app)
            .get("/api/fridge")
            .set("X-User-Id", "intruz");

        expect(response.status).toBe(403);
    });
});

describe("POST /api/fridge", () => {
    test("dodaje nowy produkt do lodówki", async () => {
        const response = await request(app)
            .post("/api/fridge")
            .set("X-User-Id", "ania")
            .send({
                name: "Mleko testowe",
                category: "dairy",
                quantity: 2,
                unit: "szt.",
                expiry: "week",
            });

        expect(response.status).toBe(201);
        expect(response.body.name).toBe("Mleko testowe");
        expect(response.body.quantity).toBe(2);
    });

    test("zwraca status 409 przy próbie dodania duplikatu", async () => {
        const item = await createFridgeItem();

        const response = await request(app)
            .post("/api/fridge")
            .set("X-User-Id", "ania")
            .send({
                name: item.name,
                category: "dairy",
                quantity: 1,
                unit: "szt.",
                expiry: "week",
            });

        expect(response.status).toBe(409);
    });

    test("zwraca status 401 bez nagłówka X-User-Id", async () => {
        const response = await request(app)
            .post("/api/fridge")
            .send({
                name: "Mleko bez autoryzacji",
                category: "dairy",
                quantity: 1,
                unit: "szt.",
                expiry: "week",
            });

        expect(response.status).toBe(401);
    });

    test("zwraca status 403 dla nieznanego użytkownika", async () => {
        const response = await request(app)
            .post("/api/fridge")
            .set("X-User-Id", "intruz")
            .send({
                name: "Mleko intruza",
                category: "dairy",
                quantity: 1,
                unit: "szt.",
                expiry: "week",
            });

        expect(response.status).toBe(403);
    });
});

describe("PATCH /api/fridge/:id", () => {
    test("zwiększa ilość produktu", async () => {
        const item = await createFridgeItem(2);

        const response = await request(app)
            .patch(`/api/fridge/${item.id}`)
            .set("X-User-Id", "ania")
            .send({ change: 1 });

        expect(response.status).toBe(200);
        expect(response.body.quantity).toBe(3);
    });

    test("zmniejsza ilość produktu", async () => {
        const item = await createFridgeItem(2);

        const response = await request(app)
            .patch(`/api/fridge/${item.id}`)
            .set("X-User-Id", "ania")
            .send({ change: -1 });

        expect(response.status).toBe(200);
        expect(response.body.quantity).toBe(1);
    });

    test("usuwa produkt, gdy jego ilość spadnie do zera", async () => {
        const item = await createFridgeItem(1);

        const response = await request(app)
            .patch(`/api/fridge/${item.id}`)
            .set("X-User-Id", "ania")
            .send({ change: -1 });

        expect(response.status).toBe(204);

        const fridgeResponse = await request(app)
            .get("/api/fridge")
            .set("X-User-Id", "ania");

        const deletedItem = fridgeResponse.body.find(
            (product: { id: string }) => product.id === item.id
        );

        expect(deletedItem).toBeUndefined();
    });

    test("zwraca status 404 dla nieistniejącego produktu", async () => {
        const response = await request(app)
            .patch("/api/fridge/nieistniejacy-id")
            .set("X-User-Id", "ania")
            .send({ change: 1 });

        expect(response.status).toBe(404);
    });

    test("zwraca status 401 bez nagłówka X-User-Id", async () => {
        const item = await createFridgeItem();

        const response = await request(app)
            .patch(`/api/fridge/${item.id}`)
            .send({ change: 1 });

        expect(response.status).toBe(401);
    });

    test("zwraca status 403 dla nieznanego użytkownika", async () => {
        const item = await createFridgeItem();

        const response = await request(app)
            .patch(`/api/fridge/${item.id}`)
            .set("X-User-Id", "intruz")
            .send({ change: 1 });

        expect(response.status).toBe(403);
    });
});

describe("POST /api/fridge - walidacja danych", () => {
    test("odrzuca produkt z pustą nazwą", async () => {
        const response = await request(app)
            .post("/api/fridge")
            .set("X-User-Id", "ania")
            .send({
                name: "",
                category: "dairy",
                quantity: 1,
                unit: "szt.",
                expiry: "week",
            });

        expect(response.status).toBe(400);
    });

    test("odrzuca niepoprawną kategorię", async () => {
        const response = await request(app)
            .post("/api/fridge")
            .set("X-User-Id", "ania")
            .send({
                name: "Testowy produkt",
                category: "Nabiał",
                quantity: 1,
                unit: "szt.",
                expiry: "week",
            });

        expect(response.status).toBe(400);
    });

    test("odrzuca niepoprawną jednostkę", async () => {
        const response = await request(app)
            .post("/api/fridge")
            .set("X-User-Id", "ania")
            .send({
                name: "Testowy produkt",
                category: "dairy",
                quantity: 1,
                unit: "litry",
                expiry: "week",
            });

        expect(response.status).toBe(400);
    });

    test("odrzuca ilość równą zero", async () => {
        const response = await request(app)
            .post("/api/fridge")
            .set("X-User-Id", "ania")
            .send({
                name: "Testowy produkt",
                category: "dairy",
                quantity: 0,
                unit: "szt.",
                expiry: "week",
            });

        expect(response.status).toBe(400);
    });

    test("odrzuca ilość większą niż 999", async () => {
        const response = await request(app)
            .post("/api/fridge")
            .set("X-User-Id", "ania")
            .send({
                name: "Testowy produkt",
                category: "dairy",
                quantity: 1000,
                unit: "szt.",
                expiry: "week",
            });

        expect(response.status).toBe(400);
    });
});