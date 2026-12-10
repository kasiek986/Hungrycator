import { randomUUID } from "node:crypto";
import { inTransaction, type Database } from "../db/database.js";
import { ApiError } from "../errors.js";
import { normalize } from "../text.js";
import type { FridgeStore } from "./fridgeStore.js";

export interface ShoppingListItem {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  isBought: boolean;
  sourceRecipeId: string | null;
}

type ShoppingListRow = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  is_bought: number;
  source_recipe_id: string | null;
};

type RecipeIngredientRow = {
  name: string;
  quantity: number | null;
  unit: string | null;
};

function toItem(row: ShoppingListRow): ShoppingListItem {
  return {
    id: row.id,
    name: row.name,
    quantity: row.quantity,
    unit: row.unit,
    isBought: row.is_bought === 1,
    sourceRecipeId: row.source_recipe_id,
  };
}

const SELECT_ITEMS = `
  SELECT id, name, quantity, unit, is_bought, source_recipe_id
  FROM shopping_list_items`;

export class ShoppingListStore {
  private readonly db: Database;
  private readonly householdId: string;
  private readonly fridge: FridgeStore;
  private readonly now: () => Date;

  constructor(
    db: Database,
    householdId: string,
    fridge: FridgeStore,
    now: () => Date = () => new Date(),
  ) {
    this.db = db;
    this.householdId = householdId;
    this.fridge = fridge;
    this.now = now;
  }

  list(): ShoppingListItem[] {
    const rows = this.db
      .prepare(
        `${SELECT_ITEMS} WHERE household_id = ? ORDER BY is_bought, created_at, rowid`,
      )
      .all(this.householdId) as unknown as ShoppingListRow[];
    return rows.map(toItem);
  }

  addMissingFromRecipe(recipeId: string, memberId: string): ShoppingListItem[] {
    const recipe = this.db
      .prepare(
        `SELECT id FROM recipes
         WHERE id = ? AND (household_id IS NULL OR household_id = ?)`,
      )
      .get(recipeId, this.householdId);
    if (!recipe) {
      throw new ApiError(404, "Nie znaleziono przepisu.");
    }

    const ingredients = this.db
      .prepare(
        "SELECT name, quantity, unit FROM recipe_ingredients WHERE recipe_id = ? ORDER BY position",
      )
      .all(recipeId) as unknown as RecipeIngredientRow[];
    const activeNames = new Set(
      this.list()
        .filter((item) => !item.isBought)
        .map((item) => normalize(item.name)),
    );
    const missing = ingredients.filter((ingredient) => {
      const name = normalize(ingredient.name);
      if (this.fridge.has(ingredient.name) || activeNames.has(name)) {
        return false;
      }
      activeNames.add(name);
      return true;
    });

    const timestamp = this.now().toISOString();
    const added = missing.map((ingredient): ShoppingListItem => ({
      id: randomUUID(),
      name: ingredient.name,
      quantity: ingredient.quantity,
      unit: ingredient.unit,
      isBought: false,
      sourceRecipeId: recipeId,
    }));
    inTransaction(this.db, () => {
      const insert = this.db.prepare(
        `INSERT INTO shopping_list_items
           (id, household_id, name, quantity, unit, is_bought, source_recipe_id, added_by, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      );
      for (const item of added) {
        insert.run(
          item.id,
          this.householdId,
          item.name,
          item.quantity,
          item.unit,
          recipeId,
          memberId,
          timestamp,
        );
      }
    });
    return added;
  }

  setBought(
    itemId: string,
    memberId: string,
    isBought: boolean,
  ): ShoppingListItem {
    const result = this.db
      .prepare(
        `UPDATE shopping_list_items
         SET is_bought = ?, bought_by = ?, bought_at = ?
         WHERE id = ? AND household_id = ?`,
      )
      .run(
        isBought ? 1 : 0,
        isBought ? memberId : null,
        isBought ? this.now().toISOString() : null,
        itemId,
        this.householdId,
      );
    if (result.changes === 0) {
      throw new ApiError(404, "Nie znaleziono produktu na liście zakupów.");
    }
    const row = this.db
      .prepare(`${SELECT_ITEMS} WHERE id = ? AND household_id = ?`)
      .get(itemId, this.householdId) as ShoppingListRow | undefined;
    if (!row) {
      throw new Error(
        "Nie udało się odczytać zaktualizowanej pozycji zakupów.",
      );
    }
    return toItem(row);
  }

  clearBought(): void {
    this.db
      .prepare(
        "DELETE FROM shopping_list_items WHERE household_id = ? AND is_bought = 1",
      )
      .run(this.householdId);
  }
}
