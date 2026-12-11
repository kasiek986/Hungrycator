# Raport z testów (Osoba 3)

Projekt: Hungrycator  
Autor: Antonina Bober  
Data testów: ...

## 1. Testy wydajnościowe (k6)

Narzędzie: k6 (wersja ...), plik `tests/performance/load-test.js`.  
Backend uruchomiony lokalnie (`npm --prefix backend run dev`), k6 na tym samym komputerze.

Scenariusz: każdy wirtualny użytkownik w pętli pobiera listę produktów (`GET /api/fridge`), pobiera propozycje na dzisiejszą kolację (`GET /api/proposals`) i czeka 1 s. Jeden test trwa 30 s.

### 1.1. Przypadki testowe

| ID  | Użytkownicy | Żądania/s (ok.) | Polecenie                                         | Oczekiwany wynik          |
| --- | ----------: | --------------: | ------------------------------------------------- | ------------------------- |
| P-1 |          10 |              20 | `k6 run tests/performance/load-test.js`           | p95 < 2000 ms, błędy < 1% |
| P-2 |         100 |             200 | `k6 run --vus 100 tests/performance/load-test.js` | p95 < 2000 ms, błędy < 1% |
| P-3 |         500 |            1000 | `k6 run --vus 500 tests/performance/load-test.js` | p95 < 2000 ms, błędy < 1% |

Próg 2000 ms wynika z wymagania NFR-01.

### 1.2. Wyniki

| ID  | Żądania | Żądania/s | Średni czas |    p95 | Maks. czas | Błędy | Wynik |
| --- | ------: | --------: | ----------: | -----: | ---------: | ----: | ----- |
| P-1 |     ... |       ... |      ... ms | ... ms |     ... ms | ... % | ...   |
| P-2 |     ... |       ... |      ... ms | ... ms |     ... ms | ... % | ...   |
| P-3 |     ... |       ... |      ... ms | ... ms |     ... ms | ... % | ...   |

Wynik: zaliczony, jeśli oba progi (thresholds) w k6 są spełnione.

### 1.3. Analiza

- Liczba żądań na sekundę: ok. ... (10 użytkowników), ... (100), ... (500).
- Czas p95: ... ms (10 użytkowników), ... ms (100), ... ms (500).
- Błędy: ...
- Kryteria spełnione w ... z 3 przypadków.
- Wniosek: ...

## 2. Testy UAT (Playwright)

Narzędzie: Playwright (Chromium), plik `tests/uat/uat.spec.ts`, ustawienia `playwright.config.ts`.  
Playwright sam uruchamia backend (baza w pamięci) i frontend. Uruchomienie: `npx playwright test`.

### 2.1. UAT-1: dodanie produktu do lodówki i zmiana ilości (S-01)

Warunek początkowy: w lodówce jest Mleko, 2 szt.

| Krok | Działanie                                    | Oczekiwany wynik                        | Rzeczywisty wynik      |
| ---: | -------------------------------------------- | --------------------------------------- | ---------------------- |
|    1 | otwarcie zakładki Lodówka                    | widać ekran "Moja lodówka"              | ekran się wyświetlił   |
|    2 | dodanie: Pomidory, Warzywa, 4 szt., Do 3 dni | Pomidory w sekcji "Zjedz mnie najpierw" | Pomidory są w sekcji   |
|    3 | kliknięcie "-" przy Mleko                    | Mleko: 1 szt.                           | Mleko: 1 szt.          |
|    4 | kliknięcie kosza przy Mleko                  | Mleko znika z listy                     | Mleka nie ma na liście |

Wynik: zaliczony

### 2.2. UAT-2: wspólny wybór kolacji (S-02)

Warunek początkowy: brak propozycji na dzisiejszą kolację, domownicy: Ania, Marek, Ola.

| Krok | Działanie                                      | Oczekiwany wynik                          | Rzeczywisty wynik     |
| ---: | ---------------------------------------------- | ----------------------------------------- | --------------------- |
|    1 | Ania otwiera Posiłki, zakładka Kolacja         | napis "Nikt jeszcze nic nie zaproponował" | napis jest widoczny   |
|    2 | Ania proponuje przepis "Makaron ze szpinakiem" | karta propozycji z tym daniem             | karta się wyświetliła |
|    3 | Marek głosuje "Tak"                            | "Tak" ma 2 głosy                          | "Tak" ma 2 głosy      |
|    4 | Ola głosuje "Nie"                              | koniec głosowania, napis "Jemy to dziś!"  | napis jest widoczny   |

Wynik: zaliczony

## 3. Wykryte błędy

| ID   | Gdzie         | Oczekiwany wynik                 | Rzeczywisty wynik                                                                                | Priorytet |
| ---- | ------------- | -------------------------------- | ------------------------------------------------------------------------------------------------ | --------- |
| BŁ-1 | zakładka Home | tekst zgodny ze stanem aplikacji | "Ten ekran jest w przygotowaniu. Zostanie zrealizowany w historii S-01...", a lodówka już działa | niski     |

Testy automatyczne nie wykryły innych błędów.

## 4. Podsumowanie

- Testy wydajnościowe: kryteria spełnione w ... z 3 przypadków.
- Testy UAT: 2 z 2 scenariuszy zaliczone.
- Wykryte błędy: 1 (niski priorytet).
