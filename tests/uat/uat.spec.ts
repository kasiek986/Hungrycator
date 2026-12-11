import { test, expect } from "@playwright/test";

// testy uat: dwa najwazniejsze scenariusze uzytkownika
// uruchomienie: npx playwright test

// scenariusz 1 (S-01): lodowka
test("UAT-1 dodanie produktu do lodowki i zmiana ilosci", async ({ page }) => {
  await test.step("otwarcie lodowki", async () => {
    await page.goto("/");
    await page.getByRole("button", { name: "Lodówka" }).click();
    await expect(page.getByRole("heading", { name: "Moja lodówka" })).toBeVisible();
  });

  await test.step("dodanie pomidorow", async () => {
    await page.getByRole("button", { name: "Dodaj produkt" }).click();
    await page.getByLabel("Nazwa").fill("Pomidory");
    await page.getByLabel("Kategoria").selectOption("Warzywa");
    // exact bo inaczej lapie tez przyciski ilosci przy produktach
    await page.getByLabel("Ilość", { exact: true }).fill("4");
    await page.getByRole("radio", { name: "Do 3 dni" }).click();
    await page.getByRole("button", { name: "Dodaj do lodówki" }).click();

    // produkt z terminem do 3 dni ma byc w sekcji zjedz mnie najpierw
    const eatFirst = page.locator("section", { hasText: "Zjedz mnie najpierw" });
    await expect(eatFirst.getByText("Pomidory")).toBeVisible();
  });

  const milk = page.getByRole("listitem").filter({ hasText: "Mleko" });

  await test.step("zmniejszenie ilosci mleka z 2 do 1", async () => {
    await expect(milk).toContainText("2 szt.");
    await milk.getByRole("button", { name: "Zmniejsz ilość" }).click();
    await expect(milk).toContainText("1 szt.");
  });

  await test.step("usuniecie mleka", async () => {
    // przy ilosci 1 zamiast minusa jest kosz
    await milk.getByRole("button", { name: "Usuń: Mleko" }).click();
    await expect(milk).toHaveCount(0);
  });
});

// scenariusz 2 (S-02): wspolny wybor kolacji
test("UAT-2 wspolny wybor kolacji", async ({ page }) => {
  await test.step("ania otwiera kolacje", async () => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Kolacja" }).click();
    await expect(page.getByText("Nikt jeszcze nic nie zaproponował")).toBeVisible();
  });

  await test.step("ania proponuje makaron ze szpinakiem", async () => {
    await page.getByPlaceholder("Wpisz danie lub wybierz przepis").fill("makaron");
    await page.getByRole("option", { name: "Makaron ze szpinakiem" }).click();
    await expect(page.getByRole("heading", { name: "Makaron ze szpinakiem" })).toBeVisible();
  });

  // nie ma logowania wiec osobe zmienia sie przelacznikiem na gorze
  // po zmianie osoby ekran laduje sie od nowa i trzeba znowu kliknac kolacje
  await test.step("marek glosuje tak", async () => {
    await page.getByRole("radio", { name: "Marek" }).click();
    await page.getByRole("tab", { name: "Kolacja" }).click();
    await page.getByRole("button", { name: "Tak, głosy: 1" }).click();
    await expect(page.getByRole("button", { name: "Tak, głosy: 2" })).toBeVisible();
  });

  await test.step("ola glosuje nie", async () => {
    await page.getByRole("radio", { name: "Ola" }).click();
    await page.getByRole("tab", { name: "Kolacja" }).click();
    await page.getByRole("button", { name: "Nie, głosy: 0" }).click();
    // wszyscy zaglosowali (2x tak, 1x nie) wiec makaron wygrywa
    await expect(page.getByText("Jemy to dziś!")).toBeVisible();
  });
});
