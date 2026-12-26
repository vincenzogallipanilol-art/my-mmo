/**
 * useInventory.ts
 * ─────────────────────────────────────────────────────────────
 * Hook che gestisce i filtri dell'inventario.
 * Espone l'inventario filtrato per categoria, la lista delle categorie
 * presenti e il conteggio per categoria.
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useMemo } from "react";
import { ITEMS } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";
import type { Personaggio } from "@/lib/personaggi";

/** "TUTTI" mostra tutto. Qualsiasi altra stringa filtra per categoria esatta. */
export type FiltroInventario = string;

export interface ItemInventarioConDati {
  item: Item;
  invIdx: number;
  quantita: number;
  assicurato: boolean;
}

export interface UseInventoryResult {
  /** Inventario filtrato in base al filtro corrente */
  inventarioFiltrato: ItemInventarioConDati[];
  /** Inventario completo senza filtro */
  tuttoInventario: ItemInventarioConDati[];
  /** Filtro corrente ("TUTTI" o categoria specifica) */
  filtro: FiltroInventario;
  /** Imposta il filtro corrente */
  setFiltro: (f: FiltroInventario) => void;
  /** Lista delle categorie presenti nell'inventario, con "TUTTI" in testa */
  categorie: string[];
  /** Numero di item per ogni categoria (chiave = categoria o "TUTTI") */
  conteggioPerCategoria: Record<string, number>;
}

export function useInventory(personaggio: Personaggio | null): UseInventoryResult {
  const [filtro, setFiltro] = useState<FiltroInventario>("TUTTI");

  // Costruisce la lista completa degli item con metadati
  const tuttoInventario = useMemo((): ItemInventarioConDati[] => {
    if (!personaggio) return [];
    return personaggio.inventario
      .map((slot, idx) => {
        const item = ITEMS.find((i) => i.id === slot.id_item);
        if (!item) return null;
        return {
          item,
          invIdx: idx,
          quantita: slot.quantita,
          assicurato: slot.assicurato,
        };
      })
      .filter((x): x is ItemInventarioConDati => x !== null);
  }, [personaggio]);

  // Applica il filtro per categoria
  const inventarioFiltrato = useMemo((): ItemInventarioConDati[] => {
    if (filtro === "TUTTI") return tuttoInventario;
    return tuttoInventario.filter(
      ({ item }) => item.categoria.toUpperCase() === filtro.toUpperCase()
    );
  }, [tuttoInventario, filtro]);

  // Categorie uniche presenti nell'inventario
  const categorie = useMemo((): string[] => {
    const cats = new Set<string>();
    tuttoInventario.forEach(({ item }) => cats.add(item.categoria.toUpperCase()));
    return ["TUTTI", ...Array.from(cats).sort()];
  }, [tuttoInventario]);

  // Conteggio item per categoria (utile per badge numerici nei filtri)
  const conteggioPerCategoria = useMemo((): Record<string, number> => {
    const map: Record<string, number> = { TUTTI: tuttoInventario.length };
    tuttoInventario.forEach(({ item }) => {
      const cat = item.categoria.toUpperCase();
      map[cat] = (map[cat] ?? 0) + 1;
    });
    return map;
  }, [tuttoInventario]);

  return {
    inventarioFiltrato,
    tuttoInventario,
    filtro,
    setFiltro,
    categorie,
    conteggioPerCategoria,
  };
}