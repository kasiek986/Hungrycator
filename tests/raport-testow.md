# Raport z testów (Osoba 3)

Projekt: Hungrycator  
Autor: Antonina Bober  
Data testów: 11.12.2026

## 1. Testy wydajnościowe (k6)

Narzędzie: k6 (wersja 2.4.0), plik `tests/performance/load-test.js`.  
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

| ID                | Żądania | Żądania/s | Średni czas |      p95 | Maks. czas |  Błędy | Wynik        |
| ----------------- | ------: | --------: | ----------: | -------: | ---------: | -----: | ------------ |
| P-1               |     600 |      19,8 |     3,89 ms | 10,58 ms |   26,68 ms | 0,00 % | zaliczony    |
| P-2               |    6000 |     196,9 |     5,67 ms | 27,81 ms |  112,34 ms | 0,00 % | zaliczony    |
| P-3               |   29820 |     961,9 |    10,54 ms |  37,3 ms |  582,68 ms | 1,54 % | niezaliczony |
| P-3 (powtórzenie) |   29896 |     964,2 |     9,82 ms | 35,44 ms |  490,24 ms | 1,53 % | niezaliczony |

Wynik: zaliczony, jeśli oba progi (thresholds) w k6 są spełnione.

### 1.3. Analiza

- Liczba żądań na sekundę: ok. 19,8 (10 użytkowników), 196,9 (100), 961,9 (500).
- Czas p95: 10,58 ms (10 użytkowników), 27,81 ms (100), 37,3 ms (500).
- Błędy: brak przy 10 i 100 użytkownikach. Przy 500 użytkownikach nie udało się 461 z 29820 żądań (1,54%) – wszystkie w pierwszej sekundzie testu, gdy 500 użytkowników łączyło się z serwerem w tej samej chwili (błąd "connection refused"). Później wszystkie odpowiedzi miały kod 200. Powtórzenie testu P-3 dało prawie ten sam wynik (459 z 29896 żądań, 1,53%, znowu tylko w pierwszej sekundzie), więc błąd się powtarza.
- Kryteria spełnione w 2 z 3 przypadków.
- Wniosek: aplikacja spełnia wymaganie NFR-01 z dużym zapasem – nawet przy 500 użytkownikach 95% odpowiedzi przyszło w czasie poniżej 38 ms (limit 2000 ms). Czas odpowiedzi rośnie razem z liczbą żądań, ale pozostaje krótki. Problemem jest tylko nagły start bardzo wielu połączeń naraz (BŁ-2).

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

| ID   | Gdzie                       | Oczekiwany wynik                 | Rzeczywisty wynik                                                                                                                                                | Priorytet |
| ---- | --------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| BŁ-1 | zakładka Home               | tekst zgodny ze stanem aplikacji | "Ten ekran jest w przygotowaniu. Zostanie zrealizowany w historii S-01...", a lodówka już działa                                                                 | niski     |
| BŁ-2 | test P-3 (500 użytkowników) | mniej niż 1% nieudanych żądań    | 1,54% nieudanych (461 z 29820), w powtórzeniu 1,53% (459 z 29896), błąd "connection refused" w pierwszej sekundzie testu, potem wszystkie odpowiedzi z kodem 200 | niski     |

Testy UAT nie wykryły błędów.

## 4. Podsumowanie

- Testy wydajnościowe: kryteria spełnione w 2 z 3 przypadków (P-3 niezaliczony dwa razy przez ok. 1,5% błędów na początku testu).
- Testy UAT: 2 z 2 scenariuszy zaliczone.
- Wykryte błędy: 2 (oba o niskim priorytecie).
