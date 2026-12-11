// Test wydajnościowy aplikacji Hungrycator (narzędzie k6).
//
// Uruchomienie (w głównym folderze projektu):
//   1. terminal 1 – backend:  npm --prefix backend run dev
//   2. terminal 2 – test:     k6 run tests/performance/load-test.js
//      więcej użytkowników:   k6 run --vus 100 tests/performance/load-test.js

import http from "k6/http";
import { check, sleep } from "k6";

// Ustawienia testu
export const options = {
  vus: 10, // liczba wirtualnych użytkowników działających jednocześnie
  duration: "30s", // czas trwania testu
  thresholds: {
    http_req_duration: ["p(95)<2000"], // 95% odpowiedzi w czasie poniżej 2 s (NFR-01)
    http_req_failed: ["rate<0.01"], // mniej niż 1% nieudanych żądań
  },
};

const API = "http://localhost:3000/api"; // adres backendu
const PARAMS = { headers: { "X-User-Id": "ania" } }; // domownik, w imieniu którego pytamy

// Scenariusz jednego użytkownika. k6 powtarza go w pętli aż do końca testu.
export default function () {
  // 1. Użytkownik otwiera lodówkę (historia S-01)
  const fridge = http.get(`${API}/fridge`, PARAMS);
  check(fridge, { "lodówka: status 200": (res) => res.status === 200 });

  // 2. Użytkownik otwiera propozycje na dzisiejszą kolację (historia S-02)
  const today = new Date().toISOString().slice(0, 10); // np. "2026-12-10"
  const proposals = http.get(`${API}/proposals?date=${today}&mealType=dinner`, PARAMS);
  check(proposals, { "propozycje: status 200": (res) => res.status === 200 });

  sleep(1); // użytkownik czeka 1 s przed kolejnym kliknięciem
}
