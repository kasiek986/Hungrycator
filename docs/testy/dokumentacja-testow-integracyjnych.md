# Dokumentacja testów integracyjnych – Hungrycator

## 1. Cel testowania

Celem przeprowadzonych testów integracyjnych było sprawdzenie poprawności współpracy poszczególnych elementów backendu aplikacji Hungrycator.

Testy miały na celu zweryfikowanie, czy endpointy API prawidłowo komunikują się z logiką aplikacji oraz bazą danych SQLite, a także czy dane są poprawnie przekazywane, zapisywane, pobierane, modyfikowane i usuwane.

Dodatkowo sprawdzono poprawność obsługi błędów oraz kontrolę dostępu do zasobów aplikacji. Szczególną uwagę zwrócono na reakcje systemu na nieprawidłowe dane wejściowe, brak autoryzacji, próbę dostępu przez nieuprawnionego użytkownika oraz odwołanie do nieistniejących zasobów.

Testy miały potwierdzić, że poszczególne moduły backendu współpracują ze sobą zgodnie z założeniami projektu.

Wykorzystywano różne scenariusze:

- poprawne żądania wykonywane przez uprawnionych użytkowników;
- żądania bez wymaganego nagłówka autoryzacyjnego;
- żądania wykonywane przez nieznanego użytkownika;
- żądania zawierające niepoprawne dane;
- próby odwołania się do nieistniejących zasobów;
- operacje tworzenia, pobierania, modyfikowania i usuwania danych.

## 2. Szczegółowy opis przypadków testowych

### 2.1. Moduł Health

**Plik:** `health.vitest.test.ts`

Celem testowania modułu Health było sprawdzenie, czy API jest dostępne i zwraca prawidłową odpowiedź informującą o stanie aplikacji.

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| HEALTH-01 | Wysłanie żądania GET na endpoint `/api/health`. | Serwer zwraca kod HTTP 200. | ZALICZONY |
| HEALTH-02 | Sprawdzenie treści odpowiedzi endpointu Health. | Odpowiedź zawiera poprawny obiekt JSON z informacją o statusie ok i komunikatem działania API. | ZALICZONY |

**Wynik modułu:** 2/2 testy zaliczone.

### 2.2. Moduł Household

**Plik:** `household.vitest.test.ts`

Celem testowania modułu Household było sprawdzenie możliwości pobierania informacji o gospodarstwie domowym oraz poprawności mechanizmu autoryzacji użytkowników.

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| HOUSEHOLD-01 | Wysłanie żądania GET na `/api/household` przez użytkownika ania. | Serwer zwraca kod HTTP 200. | ZALICZONY |
| HOUSEHOLD-02 | Sprawdzenie treści odpowiedzi endpointu Household. | Odpowiedź jest zdefiniowana i nie jest wartością null. | ZALICZONY |
| HOUSEHOLD-03 | Wysłanie żądania bez nagłówka `X-User-Id`. | Serwer zwraca kod HTTP 401 – brak autoryzacji. | ZALICZONY |
| HOUSEHOLD-04 | Wysłanie żądania przez nieznanego użytkownika `intruz`. | Serwer zwraca kod HTTP 403 – brak uprawnień. | ZALICZONY |

**Wynik modułu:** 4/4 testy zaliczone.

### 2.3. Moduł Recipes

**Plik:** `recipes.vitest.test.ts`

Celem testowania modułu Recipes było sprawdzenie poprawności pobierania przepisów oraz kontroli dostępu do endpointu.

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| RECIPES-01 | Wysłanie żądania GET na `/api/recipes` przez użytkownika ania. | Serwer zwraca kod HTTP 200. | ZALICZONY |
| RECIPES-02 | Sprawdzenie struktury odpowiedzi endpointu Recipes. | Odpowiedź jest tablicą. | ZALICZONY |
| RECIPES-03 | Wysłanie żądania bez nagłówka `X-User-Id`. | Serwer zwraca kod HTTP 401. | ZALICZONY |
| RECIPES-04 | Wysłanie żądania przez nieznanego użytkownika `intruz`. | Serwer zwraca kod HTTP 403. | ZALICZONY |

**Wynik modułu:** 4/4 testy zaliczone.

### 2.4. Moduł Proposals – tworzenie propozycji

**Plik:** `proposals-create.vitest.test.ts`

Celem testowania było sprawdzenie możliwości tworzenia nowych propozycji posiłków oraz poprawności walidacji danych przekazywanych przez użytkownika.

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| PROPOSAL-CREATE-01 | Utworzenie nowej propozycji posiłku za pomocą `POST /api/proposals`. | Serwer zwraca kod HTTP 201, a odpowiedź zawiera nazwę utworzonej propozycji. | ZALICZONY |
| PROPOSAL-CREATE-02 | Sprawdzenie głosu autora nowo utworzonej propozycji. | Autor propozycji automatycznie otrzymuje głos `yes`. | ZALICZONY |
| PROPOSAL-CREATE-03 | Próba utworzenia propozycji bez podania nazwy. | Serwer zwraca kod HTTP 400 – niepoprawne dane. | ZALICZONY |
| PROPOSAL-CREATE-04 | Próba utworzenia propozycji z nazwą dłuższą niż 60 znaków. | Serwer zwraca kod HTTP 400. | ZALICZONY |
| PROPOSAL-CREATE-05 | Próba utworzenia propozycji o tej samej nazwie dla tej samej daty i typu posiłku. | Serwer zwraca kod HTTP 409 – konflikt danych. | ZALICZONY |
| PROPOSAL-CREATE-06 | Próba utworzenia propozycji bez nagłówka `X-User-Id`. | Serwer zwraca kod HTTP 401. | ZALICZONY |
| PROPOSAL-CREATE-07 | Próba utworzenia propozycji przez nieznanego użytkownika `intruz`. | Serwer zwraca kod HTTP 403. | ZALICZONY |

**Wynik modułu:** 7/7 testów zaliczonych.

### 2.5. Moduł Proposals – głosowanie

**Plik:** `proposals-vote.vitest.test.ts`

Celem testowania było sprawdzenie poprawności oddawania głosów na propozycje posiłków oraz możliwości zmiany wcześniej oddanego głosu.

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| PROPOSAL-VOTE-01 | Oddanie głosu `yes` na propozycję posiłku. | Serwer prawidłowo zapisuje głos użytkownika. | ZALICZONY |
| PROPOSAL-VOTE-02 | Oddanie głosu `no` na propozycję posiłku. | Serwer prawidłowo zapisuje głos użytkownika. | ZALICZONY |
| PROPOSAL-VOTE-03 | Oddanie głosu `maybe` na propozycję posiłku. | Serwer prawidłowo zapisuje głos użytkownika. | ZALICZONY |
| PROPOSAL-VOTE-04 | Zmiana wcześniej oddanego głosu z `yes` na `no`. | Głos użytkownika zostaje zaktualizowany. | ZALICZONY |
| PROPOSAL-VOTE-05 | Próba oddania głosu z nieprawidłową wartością. | Serwer zwraca kod HTTP 400. | ZALICZONY |
| PROPOSAL-VOTE-06 | Próba głosowania bez nagłówka `X-User-Id`. | Serwer zwraca kod HTTP 401. | ZALICZONY |
| PROPOSAL-VOTE-07 | Próba głosowania przez nieznanego użytkownika `intruz`. | Serwer zwraca kod HTTP 403. | ZALICZONY |

**Wynik modułu:** 7/7 testów zaliczonych.

### 2.6. Moduł Proposals – usuwanie propozycji

**Plik:** `proposals-delete.vitest.test.ts`

Celem testowania było sprawdzenie poprawności usuwania propozycji posiłków oraz kontroli uprawnień użytkowników.

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| PROPOSAL-DELETE-01 | Usunięcie propozycji przez jej autora. | Serwer zwraca kod HTTP 204, a usunięta propozycja nie jest już dostępna. | ZALICZONY |
| PROPOSAL-DELETE-02 | Próba usunięcia propozycji przez innego domownika. | Serwer zwraca kod HTTP 403. | ZALICZONY |
| PROPOSAL-DELETE-03 | Próba usunięcia propozycji, która nie istnieje. | Serwer zwraca kod HTTP 404. | ZALICZONY |
| PROPOSAL-DELETE-04 | Próba usunięcia propozycji bez nagłówka `X-User-Id`. | Serwer zwraca kod HTTP 401. | ZALICZONY |
| PROPOSAL-DELETE-05 | Próba usunięcia propozycji przez nieznanego użytkownika `intruz`. | Serwer zwraca kod HTTP 403. | ZALICZONY |

**Wynik modułu:** 5/5 testów zaliczonych.

### 2.7. Moduł Proposals – pobieranie i filtrowanie propozycji

**Plik:** `proposals-list.vitest.test.ts`

Celem testowania było sprawdzenie możliwości pobierania propozycji posiłków oraz filtrowania ich na podstawie daty i rodzaju posiłku.

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| PROPOSAL-LIST-01 | Wysłanie żądania GET na `/api/proposals` z wymaganymi parametrami. | Serwer zwraca listę propozycji. | ZALICZONY |
| PROPOSAL-LIST-02 | Filtrowanie propozycji według daty. | Zwrócone zostają propozycje odpowiadające podanej dacie. | ZALICZONY |
| PROPOSAL-LIST-03 | Filtrowanie propozycji według rodzaju posiłku. | Zwrócone zostają propozycje odpowiadające podanemu typowi posiłku. | ZALICZONY |
| PROPOSAL-LIST-04 | Przekazanie nieprawidłowej daty w parametrze zapytania. | Serwer zwraca kod HTTP 400. | ZALICZONY |
| PROPOSAL-LIST-05 | Przekazanie nieprawidłowego typu posiłku. | Serwer zwraca kod HTTP 400. | ZALICZONY |
| PROPOSAL-LIST-06 | Próba pobrania propozycji bez nagłówka `X-User-Id`. | Serwer zwraca kod HTTP 401. | ZALICZONY |
| PROPOSAL-LIST-07 | Próba pobrania propozycji przez nieznanego użytkownika `intruz`. | Serwer zwraca kod HTTP 403. | ZALICZONY |

**Wynik modułu:** 7/7 testów zaliczonych.

### 2.8. Moduł Fridge – obsługa produktów w lodówce

**Plik:** `fridge.vitest.test.ts`

Celem testowania modułu Fridge było sprawdzenie poprawności operacji na produktach przechowywanych w lodówce. Testy obejmowały pobieranie listy produktów, dodawanie nowych produktów, aktualizowanie ich ilości oraz sprawdzanie poprawności przekazywanych danych.

#### A. Pobieranie produktów

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| FRIDGE-01 | Wysłanie żądania GET na `/api/fridge` przez uprawnionego użytkownika. | Serwer zwraca listę produktów z lodówki. | ZALICZONY |
| FRIDGE-02 | Próba pobrania produktów bez nagłówka `X-User-Id`. | Serwer zwraca kod HTTP 401. | ZALICZONY |
| FRIDGE-03 | Próba pobrania produktów przez nieznanego użytkownika `intruz`. | Serwer zwraca kod HTTP 403. | ZALICZONY |

#### B. Dodawanie produktów

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| FRIDGE-04 | Dodanie poprawnego produktu za pomocą `POST /api/fridge`. | Produkt zostaje dodany do lodówki. | ZALICZONY |
| FRIDGE-05 | Próba dodania produktu, który już istnieje. | Serwer zwraca kod HTTP 409 – konflikt danych. | ZALICZONY |
| FRIDGE-06 | Próba dodania produktu bez nagłówka `X-User-Id`. | Serwer zwraca kod HTTP 401. | ZALICZONY |
| FRIDGE-07 | Próba dodania produktu przez nieznanego użytkownika `intruz`. | Serwer zwraca kod HTTP 403. | ZALICZONY |

#### C. Aktualizowanie ilości produktów

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| FRIDGE-08 | Zwiększenie ilości istniejącego produktu za pomocą `PATCH /api/fridge/:id`. | Ilość produktu zostaje prawidłowo zwiększona. | ZALICZONY |
| FRIDGE-09 | Zmniejszenie ilości istniejącego produktu. | Ilość produktu zostaje prawidłowo zmniejszona. | ZALICZONY |
| FRIDGE-10 | Zmniejszenie ilości produktu do zera. | Produkt zostaje usunięty z lodówki. | ZALICZONY |
| FRIDGE-11 | Próba aktualizacji produktu, który nie istnieje. | Serwer zwraca kod HTTP 404. | ZALICZONY |
| FRIDGE-12 | Próba aktualizacji produktu bez nagłówka `X-User-Id`. | Serwer zwraca kod HTTP 401. | ZALICZONY |
| FRIDGE-13 | Próba aktualizacji produktu przez nieznanego użytkownika `intruz`. | Serwer zwraca kod HTTP 403. | ZALICZONY |

#### D. Walidacja danych podczas dodawania produktów

| ID | Scenariusz testowy | Oczekiwany rezultat | Wynik |
|---|---|---|---|
| FRIDGE-14 | Próba dodania produktu z pustą nazwą. | Serwer zwraca kod HTTP 400. | ZALICZONY |
| FRIDGE-15 | Próba dodania produktu z nieprawidłową kategorią. | Serwer zwraca kod HTTP 400. | ZALICZONY |
| FRIDGE-16 | Próba dodania produktu z nieprawidłową jednostką. | Serwer zwraca kod HTTP 400. | ZALICZONY |
| FRIDGE-17 | Próba dodania produktu z ilością równą zero. | Serwer zwraca kod HTTP 400. | ZALICZONY |
| FRIDGE-18 | Próba dodania produktu z ilością większą niż 999. | Serwer zwraca kod HTTP 400. | ZALICZONY |

**Wynik modułu:** 18/18 testów zaliczonych.

**Łączna liczba testów integracyjnych: 54.**

Wyniki wskazują, że wszystkie przygotowane przypadki testowe zakończyły się powodzeniem.

## 3. Dodatkowe kontrole projektu

Oprócz właściwych testów integracyjnych wykonano również dodatkowe kontrole backendu.

| Polecenie | Cel | Wynik |
|---|---|---|
| `npm test` | Uruchomienie dodatkowego zestawu testów Node.js. | 19/19 zaliczonych |
| `npm run build` | Sprawdzenie poprawności kompilacji TypeScript. | Bez błędów |
| `npm run lint` | Sprawdzenie jakości i poprawności kodu za pomocą ESLint. | Bez błędów |
| `npm run test:integration` | Uruchomienie testów integracyjnych Vitest. | 54/54 zaliczone |

Testy Node.js stanowią osobny zestaw od testów integracyjnych Vitest i nie zostały doliczone do liczby 54 przypadków opisanych w niniejszej dokumentacji.

## 4. Dokumentacja fotograficzna

W celu potwierdzenia przeprowadzenia testów przygotowano zrzuty ekranu przedstawiające wyniki poleceń uruchamianych w terminalu.

W dokumentacji należy umieścić następujące zrzuty ekranu:

1. **Rysunek 1. Wyniki testów integracyjnych Vitest**  
   Zrzut ekranu przedstawiający wykonanie polecenia `npm run test:integration`, na którym widoczne są:
   - 8 zaliczonych plików testowych;
   - 54 zaliczone testy;
   - brak błędów.

2. **Rysunek 2. Wyniki dodatkowych testów Node.js**  
   Zrzut ekranu przedstawiający wykonanie polecenia `npm test`, na którym widoczne są:
   - 19 zaliczonych testów;
   - 0 testów niezaliczonych.

3. **Rysunek 3. Wynik kompilacji projektu**  
   Zrzut ekranu przedstawiający wykonanie polecenia `npm run build` i poprawne zakończenie kompilacji bez błędów.

4. **Rysunek 4. Wynik analizy kodu**  
   Zrzut ekranu przedstawiający wykonanie polecenia `npm run lint` i brak zgłoszonych błędów ESLint.

<!-- Wstaw tutaj cztery zrzuty ekranu z terminala. -->
