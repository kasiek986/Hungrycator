# Testy

Projekt używa Vitest do testów jednostkowych oraz wbudowanego runnera Node.js
do istniejących testów API.

## Uruchamianie

Z katalogu głównego repozytorium:

```bash
npm run test:unit
npm run test:coverage
npm --prefix backend test
```

- `test:unit` uruchamia testy Vitest z `backend/tests/unit` oraz testy
  jednostkowe funkcji pomocniczych frontendu.
- `test:coverage` uruchamia te same testy i generuje raport pokrycia V8
  w konsoli oraz w `coverage/index.html`.
- `npm --prefix backend test` uruchamia testy API oparte o `node:test`;
  korzystają z osobnej bazy SQLite w pamięci.

## Zakres

- `backend/tests/unit/validation.test.ts` sprawdza poprawne i błędne wartości
  dat, posiłków, głosów, propozycji, produktów, ilości i statusu zakupów.
- `backend/tests/unit/mealPlanStore.test.ts` sprawdza gospodarstwo, przepisy,
  propozycje, głosy, wyniki głosowania i uprawnienia autora.
- `backend/tests/unit/fridgeStore.test.ts` sprawdza wyszukiwanie, dodawanie,
  duplikaty, terminy ważności, limity ilości i usuwanie produktów.
- `backend/tests/unit/shoppingListStore.test.ts` sprawdza dodawanie braków,
  deduplikację, oznaczanie zakupów i czyszczenie kupionych pozycji.
- `backend/tests/unit/appErrors.test.ts` sprawdza odpowiedzi HTTP dla
  niepoprawnego JSON-a, braku autoryzacji, nieznanej ścieżki i błędu serwera.
- `frontend/src/utils/*.unit.test.ts` sprawdza formatowanie dat, wybór
  domyślnego posiłku, wyszukiwanie domownika oraz treści związane z głosowaniem.
- `backend/src/*.test.ts` zawiera testy API przepływów lodówki, propozycji
  i listy zakupów.

Raport pokrycia Vitest obejmuje pliki źródłowe backendu oraz funkcje pomocnicze
frontendu (`frontend/src/utils`). Testy API uruchamiane przez `node:test` nie są
wliczane do raportu Vitest.
