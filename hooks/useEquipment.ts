/**
 * useEquipment.ts
 * ─────────────────────────────────────────────────────────────
 * Hook che centralizza tutta la logica di equip/unequip estratta
 * da Eroe.tsx, rendendola riusabile in Battaglia.tsx e altri componenti.
 * ─────────────────────────────────────────────────────────────
 */

import { useCallback } from "react";
import { Alert } from "react-native";
import { ITEMS, SLOT_MAP } from "@/lib/data/items";
import type { Item, EquipSlots } from "@/lib/data/items";
import type { Personaggio } from "@/lib/firestore";

type AggiornaStat = (updates: Partial<Personaggio>) => Promise<void>;

export interface UseEquipmentResult {
  /** Equipaggia un item dall'inventario nello slot corretto. Gestisce armi 2H. */
  equipItem: (item: Item, invIdx: number) => Promise<void>;
  /** Rimuove un item equipaggiato e lo reinserisce nell'inventario. */
  desequipaItem: (slotKey: keyof EquipSlots) => Promise<void>;
  /** Vende un item dall'inventario con Alert di conferma. */
  vendiItem: (item: Item, invIdx: number, onDone?: () => void) => void;
  /** Vende un item equipaggiato con Alert di conferma. */
  vendiEquipItem: (slotKey: keyof EquipSlots, onDone?: () => void) => void;
  /** Restituisce true se l'item è migliore di quello attualmente equipaggiato nello stesso slot. */
  isMigliore: (item: Item) => boolean;
  /** Filtra l'inventario per categoria (es. "ARMA", "ELMO"). */
  getInventarioPerSlot: (categoryFilter: string) => Array<{ item: Item; invIdx: number }>;
  /** Restituisce solo i consumabili presenti nell'inventario. */
  getConsumabili: () => Array<{ item: Item; invIdx: number }>;
}

export function useEquipment(
  personaggio: Personaggio | null,
  aggiornaStat: AggiornaStat
): UseEquipmentResult {

  const equipItem = useCallback(async (item: Item, invIdx: number) => {
    if (!personaggio) return;
    if (
      item.slot_equip === "SLOT_CONSUMABILE" ||
      item.slot_equip === "Slot_Consumabile" ||
      item.slot_equip === "Slot_Magia" ||
      item.slot_equip === "SLOT_ZAINO"
    ) return;

    const slotKey = SLOT_MAP[item.slot_equip];
    if (!slotKey) {
      console.warn(`SLOT_MAP mancante per slot_equip: "${item.slot_equip}" (item: ${item.nome})`);
      return;
    }

    const p = personaggio;
    const newEquip: EquipSlots = { ...p.equip };
    let newInv = [...p.inventario];

    if (item.tipo_mano === "2H") {
      // Arma a due mani: libera anche lo slot scudo
      const oldSx = newEquip["Arma_Sx"];
      if (oldSx) {
        const idxSx = newInv.findIndex((s) => s.id_item === oldSx);
        if (idxSx >= 0) newInv[idxSx] = { ...newInv[idxSx], quantita: newInv[idxSx].quantita + 1 };
        else newInv.push({ id_item: oldSx, quantita: 1, assicurato: false });
      }
      newEquip["Arma_Sx"] = null;
      newEquip["Arma_Dx"] = item.id;
    } else {
      // Arma 1H o altro slot: rimpiazza l'item precedente
      const oldId = newEquip[slotKey];
      if (oldId) {
        const idxOld = newInv.findIndex((s) => s.id_item === oldId);
        if (idxOld >= 0) newInv[idxOld] = { ...newInv[idxOld], quantita: newInv[idxOld].quantita + 1 };
        else newInv.push({ id_item: oldId, quantita: 1, assicurato: false });
      }
      newEquip[slotKey] = item.id;
    }

    // Rimuovi (o decrementa) l'item dall'inventario
    const slot = newInv[invIdx];
    if (slot.quantita <= 1) newInv.splice(invIdx, 1);
    else newInv[invIdx] = { ...slot, quantita: slot.quantita - 1 };

    await aggiornaStat({ equip: newEquip, inventario: newInv });
  }, [personaggio, aggiornaStat]);

  const desequipaItem = useCallback(async (slotKey: keyof EquipSlots) => {
    if (!personaggio) return;
    const p = personaggio;
    const itemId = p.equip[slotKey];
    if (!itemId) return;

    const newEquip: EquipSlots = { ...p.equip, [slotKey]: null };
    const newInv = [...p.inventario];
    const idx = newInv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0) newInv[idx] = { ...newInv[idx], quantita: newInv[idx].quantita + 1 };
    else newInv.push({ id_item: itemId, quantita: 1, assicurato: false });

    await aggiornaStat({ equip: newEquip, inventario: newInv });
  }, [personaggio, aggiornaStat]);

  const vendiItem = useCallback((item: Item, invIdx: number, onDone?: () => void) => {
    if (!personaggio) return;
    const p = personaggio;
    Alert.alert("Vendi", `Ricevi ${item.prezzo_oro} Ag per ${item.nome}?`, [
      { text: "Annulla", style: "cancel" },
      {
        text: "Vendi",
        onPress: async () => {
          const newInv = [...p.inventario];
          const slot = newInv[invIdx];
          if (slot.quantita <= 1) newInv.splice(invIdx, 1);
          else newInv[invIdx] = { ...slot, quantita: slot.quantita - 1 };
          await aggiornaStat({ inventario: newInv, argento: p.argento + item.prezzo_oro });
          onDone?.();
        },
      },
    ]);
  }, [personaggio, aggiornaStat]);

  const vendiEquipItem = useCallback((slotKey: keyof EquipSlots, onDone?: () => void) => {
    if (!personaggio) return;
    const p = personaggio;
    const itemId = p.equip[slotKey];
    if (!itemId) return;
    const item = ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    Alert.alert("Vendi", `Ricevi ${item.prezzo_oro} Ag per ${item.nome}?`, [
      { text: "Annulla", style: "cancel" },
      {
        text: "Vendi",
        onPress: async () => {
          const newEquip: EquipSlots = { ...p.equip, [slotKey]: null };
          await aggiornaStat({ equip: newEquip, argento: p.argento + item.prezzo_oro });
          onDone?.();
        },
      },
    ]);
  }, [personaggio, aggiornaStat]);

  const isMigliore = useCallback((item: Item): boolean => {
    if (!personaggio) return false;
    const slotKey = SLOT_MAP[item.slot_equip];
    if (!slotKey) return false;
    const equipId = personaggio.equip[slotKey];
    if (!equipId) return true;
    const equipItem = ITEMS.find((i) => i.id === equipId);
    if (!equipItem) return true;
    const bonusNew =
      (item.bonus_for ?? 0) + (item.bonus_int ?? 0) + (item.bonus_vel ?? 0) +
      (item.bonus_res ?? 0) + (item.bonus_luk ?? 0);
    const bonusOld =
      (equipItem.bonus_for ?? 0) + (equipItem.bonus_int ?? 0) + (equipItem.bonus_vel ?? 0) +
      (equipItem.bonus_res ?? 0) + (equipItem.bonus_luk ?? 0);
    return bonusNew > bonusOld;
  }, [personaggio]);

  const getInventarioPerSlot = useCallback(
    (categoryFilter: string): Array<{ item: Item; invIdx: number }> => {
      if (!personaggio) return [];
      const cat = categoryFilter.toUpperCase().trim();
      return personaggio.inventario
        .map((slot, idx) => ({
          item: ITEMS.find((i) => i.id === slot.id_item) ?? null,
          invIdx: idx,
        }))
        .filter((x): x is { item: Item; invIdx: number } =>
          x.item !== null && x.item.categoria.toUpperCase().trim() === cat
        );
    },
    [personaggio]
  );

  const getConsumabili = useCallback((): Array<{ item: Item; invIdx: number }> => {
    if (!personaggio) return [];
    return personaggio.inventario
      .map((slot, idx) => ({
        item: ITEMS.find((i) => i.id === slot.id_item) ?? null,
        invIdx: idx,
      }))
      .filter((x): x is { item: Item; invIdx: number } =>
        x.item !== null && x.item.consumabile === true
      );
  }, [personaggio]);

  return {
    equipItem,
    desequipaItem,
    vendiItem,
    vendiEquipItem,
    isMigliore,
    getInventarioPerSlot,
    getConsumabili,
  };
}