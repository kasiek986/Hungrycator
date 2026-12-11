# Raport z testów – Osoba 3 (testy wydajnościowe i UAT)

**Projekt:** Hungrycator  
**Autor:** Antonina Bober  
**Data wykonania testów:** …

## 1. Testy wydajnościowe (k6)

### 1.1. Środowisko testowe

- Narzędzie: k6 (wersja: …), skrypt `tests/performance/load-test.js`.
- Testowany system: backend Hungrycatora uruchomiony lokalnie poleceniem `npm --prefix backend run dev` (adres `http://localhost:3000`).
- k6 i backend działały na tym samym komputerze.

### 1.2. Scenariusz obciążeniowy

Każdy wirtualny użytkownik (VU) powtarza w pętli:

1. pobranie listy produktów z lodówki – `GET /api/fridge` (historia S-01),
2. pobranie propozycji na dzisiejszą kolację – `GET /api/proposals` (historia S-02),
3. 1 sekundę przerwy.

Jeden użytkownik wysyła więc ok. 2 żądania na sekundę. Jeden test trwa 30 s. Test uruchamiamy 3 razy z różną liczbą użytkowników, żeby sprawdzić zachowanie aplikacji przy różnej liczbie żądań.

### 1.3. Przypadki testowe

| ID  | Liczba użytkowników | Żądania na sekundę (ok.) | Polecenie                                         | Oczekiwany wynik                                                   |
| --- | ------------------: | -----------------------: | ------------------------------------------------- | ------------------------------------------------------------------ |
| P-1 |                  10 |                       20 | `k6 run tests/performance/load-test.js`           | 95% odpowiedzi w czasie poniżej 2 s, mniej niż 1% nieudanych żądań |
| P-2 |                 100 |                      200 | `k6 run --vus 100 tests/performance/load-test.js` | 95% odpowiedzi w czasie poniżej 2 s, mniej niż 1% nieudanych żądań |
| P-3 |                 500 |                     1000 | `k6 run --vus 500 tests/performance/load-test.js` | 95% odpowiedzi w czasie poniżej 2 s, mniej niż 1% nieudanych żądań |

Kryterium 2 s pochodzi z wymagania NFR-01 (`.specify/spec.md`).

### 1.4. Wyniki rzeczywiste

| ID  | Liczba żądań | Żądania na sekundę | Średni czas |  p95 | Maksymalny czas | Nieudane żądania | Wynik |
| --- | -----------: | -----------------: | ----------: | ---: | --------------: | ---------------: | ----- |
| P-1 |            … |                  … |        … ms | … ms |            … ms |              … % | …     |
| P-2 |            … |                  … |        … ms | … ms |            … ms |              … % | …     |
| P-3 |            … |                  … |        … ms | … ms |            … ms |              … % | …     |

Wynik ✅ – oba progi (thresholds) w k6 mają znak ✓; wynik ❌ – któryś próg ma znak ✗.

### 1.5. Analiza wyników

- Przy 10 użytkownikach serwer obsługiwał ok. … żądań na sekundę, przy 100 – ok. …, a przy 500 – ok. … .
- Czas p95 wyniósł … ms przy 10 użytkownikach, … ms przy 100 i … ms przy 500.
- Nieudanych żądań było: … .
- Kryteria zostały spełnione w … z 3 przypadków testowych.
- Wniosek: …

## 2. Testy akceptacyjne użytkownika – UAT (Playwright)

### 2.1. Środowisko testowe

- Narzędzie: Playwright, przeglądarka Chromium, testy w pliku `tests/uat/uat.spec.ts`, ustawienia w `playwright.config.ts`.
- Playwright sam uruchamia backend (z pustą bazą w pamięci) i frontend, a potem klika w aplikację tak jak użytkownik.
- Uruchomienie: `npx playwright test`; raport HTML ze zrzutami ekranu: `npx playwright show-report`.

### 2.2. UAT-1: dodanie produktu do lodówki i zmiana ilości (historia S-01)

**Cel:** sprawdzić, czy domownik może od początku do końca zarządzać produktami w lodówce: dodać produkt, zmienić ilość i usunąć produkt.  
**Warunki początkowe:** w lodówce jest „Mleko” w ilości 2 szt. (dane startowe aplikacji).

| Krok | Działanie                                                                                                  | Oczekiwany wynik                                        | Rzeczywisty wynik                               |
| :--: | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------- |
|  1   | Otwarcie zakładki „Lodówka”                                                                                | Widać ekran „Moja lodówka”                              | Ekran „Moja lodówka” się wyświetlił ✅          |
|  2   | Dodanie produktu: „Pomidory”, kategoria „Warzywa”, ilość 4, termin „Do 3 dni”, przycisk „Dodaj do lodówki” | „Pomidory” pojawiają się w sekcji „Zjedz mnie najpierw” | „Pomidory” są w sekcji „Zjedz mnie najpierw” ✅ |
|  3   | Kliknięcie „−” przy „Mleko” (2 szt.)                                                                       | Ilość mleka zmniejsza się do 1 szt.                     | Mleko: 1 szt. ✅                                |
|  4   | Kliknięcie kosza przy „Mleko”                                                                              | Mleko znika z lodówki                                   | Mleka nie ma na liście ✅                       |

**Wynik scenariusza:** ✅ zaliczony

### 2.3. UAT-2: wspólny wybór kolacji (historia S-02)

**Cel:** sprawdzić, czy domownicy mogą od początku do końca wspólnie wybrać kolację: zaproponować danie, zagłosować i poznać wynik.  
**Warunki początkowe:** brak propozycji na dzisiejszą kolację; w gospodarstwie są Ania, Marek i Ola.

| Krok | Działanie                                                        | Oczekiwany wynik                                                    | Rzeczywisty wynik                      |
| :--: | ---------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------- |
|  1   | Ania otwiera zakładkę „Posiłki” i wybiera „Kolacja”              | Widać napis „Nikt jeszcze nic nie zaproponował”                     | Napis jest widoczny ✅                 |
|  2   | Ania wpisuje „makaron” i wybiera przepis „Makaron ze szpinakiem” | Pojawia się karta propozycji „Makaron ze szpinakiem”                | Karta propozycji się wyświetliła ✅    |
|  3   | Marek (przełącznik „Jesteś:” u góry) głosuje „Tak”               | Przy „Tak” są 2 głosy (Ania i Marek)                                | „Tak” ma 2 głosy ✅                    |
|  4   | Ola głosuje „Nie”                                                | Głosowanie się kończy (2 × „Tak”, 1 × „Nie”), napis „Jemy to dziś!” | Napis „Jemy to dziś!” jest widoczny ✅ |

**Wynik scenariusza:** ✅ zaliczony

## 3. Wykryte błędy

| ID   | Gdzie           | Oczekiwany wynik                                                      | Rzeczywisty wynik                                                                            | Priorytet |
| ---- | --------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------- |
| BŁ-1 | Zakładka „Home” | Tekst zgodny ze stanem aplikacji (lodówka z historii S-01 już działa) | „Ten ekran jest w przygotowaniu. Zostanie zrealizowany w historii S-01…” – tekst nieaktualny | niski     |

Błąd BŁ-1 zauważono podczas przygotowania testów UAT. Testy automatyczne (k6 i Playwright) nie wykryły innych błędów.

## 4. Podsumowanie

- Testy wydajnościowe: kryteria spełnione w … z 3 przypadków testowych.
- Testy UAT: 2 z 2 scenariuszy zaliczone – aplikacja pozwala wykonać oba zadania od początku do końca.
- Wykryto 1 błąd o niskim priorytecie (BŁ-1).
