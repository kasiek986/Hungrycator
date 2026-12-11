// Testy akceptacyjne użytkownika (UAT) – dwa najważniejsze scenariusze aplikacji.
// Playwright otwiera aplikację w przeglądarce i klika w nią tak jak użytkownik.
// Uruchomienie (w głównym folderze projektu): npx playwright test

import { test, expect } from "@playwright/test";

// Scenariusz 1 – historia S-01: wirtualna lodówka
test("UAT-1: dodanie produktu do lodówki i zmiana ilości", async ({ page }) => {
  await test.step("Krok 1: otwarcie zakładki Lodówka", async () => {
    await page.goto("/");
    await page.getByRole("button", { name: "Lodówka" }).click();
    await expect(page.getByRole("heading", { name: "Moja lodówka" })).toBeVisible();
  });

  await test.step("Krok 2: dodanie produktu Pomidory", async () => {
    await page.getByRole("button", { name: "Dodaj produkt" }).click();
    await page.getByLabel("Nazwa").fill("Pomidory");
    await page.getByLabel("Kategoria").selectOption("Warzywa");
    await page.getByLabel("Ilość", { exact: true }).fill("4");
    await page.getByRole("radio", { name: "Do 3 dni" }).click();
    await page.getByRole("button", { name: "Dodaj do lodówki" }).click();

    const eatFirst = page.locator("section", { hasText: "Zjedz mnie najpierw" });
    await expect(eatFirst.getByText("Pomidory")).toBeVisible();
  });

  const milk = page.getByRole("listitem").filter({ hasText: "Mleko" }); // wiersz „Mleko”

  await test.step("Krok 3: zmniejszenie ilości mleka z 2 do 1", async () => {
    await expect(milk).toContainText("2 szt.");
    await milk.getByRole("button", { name: "Zmniejsz ilość" }).click();
    await expect(milk).toContainText("1 szt.");
  });

  await test.step("Krok 4: usunięcie mleka", async () => {
    await milk.getByRole("button", { name: "Usuń: Mleko" }).click();
    await expect(milk).toHaveCount(0); // mleka nie ma już na liście
  });
});

// Scenariusz 2 – historia S-02: propozycja kolacji i głosowanie domowników
test("UAT-2: wspólny wybór kolacji", async ({ page }) => {
  await test.step("Krok 1: Ania otwiera kolację", async () => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Kolacja" }).click();
    await expect(page.getByText("Nikt jeszcze nic nie zaproponował")).toBeVisible();
  });

  await test.step("Krok 2: Ania proponuje Makaron ze szpinakiem", async () => {
    await page.getByPlaceholder("Wpisz danie lub wybierz przepis").fill("makaron");
    await page.getByRole("option", { name: "Makaron ze szpinakiem" }).click();
    await expect(page.getByRole("heading", { name: "Makaron ze szpinakiem" })).toBeVisible();
  });

  await test.step("Krok 3: Marek głosuje Tak", async () => {
    await page.getByRole("radio", { name: "Marek" }).click();
    await page.getByRole("tab", { name: "Kolacja" }).click();
    await page.getByRole("button", { name: "Tak, głosy: 1" }).click();
    await expect(page.getByRole("button", { name: "Tak, głosy: 2" })).toBeVisible();
  });

  await test.step("Krok 4: Ola głosuje Nie i głosowanie się kończy", async () => {
    await page.getByRole("radio", { name: "Ola" }).click();
    await page.getByRole("tab", { name: "Kolacja" }).click();
    await page.getByRole("button", { name: "Nie, głosy: 0" }).click();
    await expect(page.getByText("Jemy to dziś!")).toBeVisible();
  });
});
