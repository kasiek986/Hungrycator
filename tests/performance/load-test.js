// test wydajnosciowy w k6
// najpierw odpalic backend: npm --prefix backend run dev
// potem w drugim terminalu: k6 run tests/performance/load-test.js
// wiecej uzytkownikow: k6 run --vus 100 tests/performance/load-test.js

import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 10, // ilu uzytkownikow naraz
  duration: "30s", // ile trwa test
  thresholds: {
    http_req_duration: ["p(95)<2000"], // 95% odpowiedzi szybciej niz 2 s (NFR-01)
    http_req_failed: ["rate<0.01"], // mniej niz 1% bledow
  },
};

const API = "http://localhost:3000/api";
const PARAMS = { headers: { "X-User-Id": "ania" } }; // bez tego naglowka backend zwraca 401

// to robi kazdy wirtualny uzytkownik w petli az do konca testu
export default function () {
  // lodowka (S-01)
  const fridge = http.get(`${API}/fridge`, PARAMS);
  check(fridge, { "status 200": (res) => res.status === 200 });

  // propozycje na dzisiejsza kolacje (S-02)
  const today = new Date().toISOString().slice(0, 10); // data w formacie 2026-12-11
  const proposals = http.get(`${API}/proposals?date=${today}&mealType=dinner`, PARAMS);
  check(proposals, { "status 200": (res) => res.status === 200 });

  sleep(1); // przerwa 1 s miedzy kliknieciami
}
