import { defineConfig } from "@playwright/test";

// ustawienia playwrighta do testow uat
export default defineConfig({
  testDir: "tests/uat", // tu sa testy
  reporter: [["list"], ["html", { open: "never" }]], // wyniki w terminalu i raport html
  use: {
    baseURL: "http://localhost:5173", // adres frontendu
    screenshot: "only-on-failure", // zrzut ekranu tylko jak test nie przejdzie
  },
  // playwright sam uruchamia backend i frontend przed testami i wylacza je po testach
  webServer: [
    {
      command: "npm --prefix backend run dev",
      url: "http://localhost:3000/api/health", // czeka az backend odpowie
      env: { DB_PATH: ":memory:" }, // baza w pamieci, zeby testy nie ruszaly prawdziwej bazy
    },
    {
      command: "npm --prefix frontend run dev",
      url: "http://localhost:5173", // czeka az frontend sie uruchomi
    },
  ],
});
