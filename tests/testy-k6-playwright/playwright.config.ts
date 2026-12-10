// Ustawienia Playwrighta – narzędzia do automatycznych testów UAT w przeglądarce.

import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/uat", // folder z testami

  // wyniki w terminalu (razem z krokami) i raport HTML
  reporter: [["list", { printSteps: true }], ["html", { open: "never" }]],

  use: {
    baseURL: "http://localhost:5173", // adres frontendu – page.goto("/") otwiera tę stronę
    screenshot: "on", // zrzut ekranu na końcu każdego testu (widać go w raporcie HTML)
  },

  // Przed testami Playwright sam uruchamia aplikację, a po testach ją zamyka.
  webServer: [
    {
      command: "npm --prefix backend run dev", // uruchomienie backendu
      url: "http://localhost:3000/api/health", // Playwright czeka, aż ten adres odpowie
      env: { DB_PATH: ":memory:" }, // pusta baza w pamięci – testy nie zmieniają Twojej bazy
    },
    {
      command: "npm --prefix frontend run dev", // uruchomienie frontendu
      url: "http://localhost:5173", // Playwright czeka, aż ten adres odpowie
    },
  ],
});
