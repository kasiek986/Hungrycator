import { useEffect, useState } from "react";
import { api } from "../api";
import type { ShoppingListItem } from "../types";
import { Icon } from "../components/Icon";

interface ShoppingListScreenProps {
  memberId: string;
}

export function ShoppingListScreen({ memberId }: ShoppingListScreenProps) {
  const [items, setItems] = useState<ShoppingListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .getShoppingList(memberId)
      .then((list) => {
        if (!cancelled) {
          setItems(list);
          setError(null);
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Nie udało się wczytać listy zakupów.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [memberId]);

  const setBought = async (item: ShoppingListItem) => {
    setBusyId(item.id);
    setError(null);
    try {
      const updated = await api.setShoppingItemBought(
        memberId,
        item.id,
        !item.isBought,
      );
      setItems(
        (current) =>
          current
            ?.map((existing) =>
              existing.id === updated.id ? updated : existing,
            )
            .sort(
              (a, b) =>
                Number(a.isBought) - Number(b.isBought) ||
                a.name.localeCompare(b.name, "pl-PL"),
            ) ?? null,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Nie udało się zaktualizować produktu.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const clearBought = async () => {
    if (!window.confirm("Usunąć z listy wszystkie kupione produkty?")) {
      return;
    }
    setIsResetting(true);
    setError(null);
    try {
      await api.clearBoughtShoppingItems(memberId);
      setItems((current) => current?.filter((item) => !item.isBought) ?? null);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Nie udało się wyczyścić kupionych produktów.",
      );
    } finally {
      setIsResetting(false);
    }
  };

  const pending = items?.filter((item) => !item.isBought) ?? [];
  const bought = items?.filter((item) => item.isBought) ?? [];

  const renderItem = (item: ShoppingListItem) => {
    const amount = [item.quantity, item.unit].filter(Boolean).join(" ");
    return (
      <li
        key={item.id}
        className={`shopping-item${item.isBought ? " shopping-item--bought" : ""}`}
      >
        <button
          type="button"
          className="shopping-item__toggle"
          aria-label={
            item.isBought
              ? `Oznacz ${item.name} jako do kupienia`
              : `Oznacz ${item.name} jako kupiony`
          }
          aria-pressed={item.isBought}
          disabled={busyId === item.id}
          onClick={() => void setBought(item)}
        >
          <Icon name="check" size={16} />
        </button>
        <span className="shopping-item__text">
          <span className="shopping-item__name">{item.name}</span>
          {amount && <span className="shopping-item__amount">{amount}</span>}
        </span>
      </li>
    );
  };

  return (
    <main className="screen" aria-labelledby="shopping-title">
      <header className="screen__header">
        <div>
          <p className="overline">Wspólna lista</p>
          <h1 id="shopping-title" className="screen__title">
            Lista zakupów
          </h1>
        </div>
      </header>

      {error && (
        <p className="banner banner--error" role="alert">
          {error}
        </p>
      )}

      {items === null ? (
        <div className="card skeleton" aria-busy="true">
          Wczytuję listę zakupów…
        </div>
      ) : (
        <>
          <section aria-labelledby="shopping-pending-title">
            <h2 id="shopping-pending-title" className="section-title">
              Do kupienia
              <span className="pill pill--green">{pending.length}</span>
            </h2>
            {pending.length > 0 ? (
              <ul className="card shopping-list">{pending.map(renderItem)}</ul>
            ) : (
              <div className="card empty">
                <p className="muted">
                  Lista jest pusta. Brakujące składniki dodasz z karty posiłku.
                </p>
              </div>
            )}
          </section>

          {bought.length > 0 && (
            <section aria-labelledby="shopping-bought-title">
              <h2 id="shopping-bought-title" className="section-title">
                Kupione
                <span className="pill">{bought.length}</span>
                <button
                  type="button"
                  className="shopping-list__clear"
                  disabled={isResetting}
                  onClick={() => void clearBought()}
                >
                  {isResetting ? "Czyszczę…" : "Wyczyść"}
                </button>
              </h2>
              <ul className="card shopping-list">{bought.map(renderItem)}</ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}
