import { db } from "../firebase";
import { collection, getDocs, query } from "firebase/firestore";

// ─────────────────────────────────────────────────────────────
// TIPI
// ─────────────────────────────────────────────────────────────

export type Materiale = {
  item_id:  string;
  quantita: number;
};

export type Recipe = {
  id:                  string;
  item_risultato:      string;    // doc.id dell'item ottenuto (corrisponde a Items collection)
  nome_risultato:      string;    // nome display (denormalizzato per velocità)
  emoji_risultato:     string;
  quantita_risultato:  number;
  categoria:           "Arma" | "Armatura" | "Consumabile" | "Materiale";
  livello_min:         number;
  costo_forge_argento: number;   // costo in Ag per la forgiatura (oltre ai materiali)
  materiali:           Materiale[];
  descrizione:         string;
};

// ─────────────────────────────────────────────────────────────
// ARRAY GLOBALE
// ─────────────────────────────────────────────────────────────

export let RECIPES: Recipe[] = [];
let _recipesCaricate = false;

export const fetchRecipesFromFirestore = async (): Promise<Recipe[]> => {
  if (_recipesCaricate) return RECIPES;
  try {
    const snap = await getDocs(query(collection(db, "CraftingRecipes")));
    const fetched: Recipe[] = [];

    snap.forEach((doc) => {
      const d = doc.data();

      const materiali: Materiale[] = Array.isArray(d.materiali)
        ? d.materiali.map((m: any) => ({ item_id: m.item_id, quantita: Number(m.quantita ?? 1) }))
        : [];

      fetched.push({
        id:                  doc.id,
        item_risultato:      d.item_risultato      ?? doc.id,
        nome_risultato:      d.nome_risultato      ?? doc.id,
        emoji_risultato:     d.emoji_risultato     ?? "🔧",
        quantita_risultato:  Number(d.quantita_risultato ?? 1),
        categoria:           d.categoria           ?? "Materiale",
        livello_min:         Number(d.livello_min  ?? 1),
        costo_forge_argento: Number(d.costo_forge_argento ?? 0),
        materiali,
        descrizione:         d.descrizione         ?? "",
      });
    });

    RECIPES = fetched.sort((a, b) => a.livello_min - b.livello_min);
    _recipesCaricate = true;
    console.log(`🔥 Ricette caricate: ${RECIPES.length}`);
    return RECIPES;
  } catch (error) {
    console.error("Errore fetch CraftingRecipes:", error);
    return RECIPES;
  }
};

// ─────────────────────────────────────────────────────────────
// UTILITY
// ─────────────────────────────────────────────────────────────

export function getRecipeById(id: string): Recipe | undefined {
  return RECIPES.find(r => r.id === id);
}

/**
 * Controlla se il personaggio ha abbastanza materiali in inventario
 * per craftare una ricetta.
 * Ritorna lista di { item_id, richiesti, disponibili } per ogni materiale.
 */
export function checkMateriali(
  inventario: { id_item: string; quantita: number }[],
  recipe: Recipe
): { item_id: string; richiesti: number; disponibili: number; ok: boolean }[] {
  return recipe.materiali.map(m => {
    const slot = inventario.find(i => i.id_item === m.item_id);
    const disponibili = slot?.quantita ?? 0;
    return { item_id: m.item_id, richiesti: m.quantita, disponibili, ok: disponibili >= m.quantita };
  });
}

/**
 * Può craftare = tutti i materiali disponibili E argento sufficiente.
 */
export function puoCraftare(
  inventario: { id_item: string; quantita: number }[],
  recipe: Recipe,
  argento: number
): boolean {
  if (argento < recipe.costo_forge_argento) return false;
  return checkMateriali(inventario, recipe).every(m => m.ok);
}