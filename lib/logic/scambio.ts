import type { Personaggio } from "../personaggi";
import type { NpcRecord } from "../data/Npc";
import { ITEMS, ricavoVendita, type Item } from "../data/items";
import { aggiungiItem, rimuoviItem } from "@/components/Condivisi/Formulario";

// ─────────────────────────────────────────────────────────────
// SCAMBIO — comprare e vendere parlando con un NPC: cosa tratta si sceglie nella sua scheda, nel pannello admin
// ─────────────────────────────────────────────────────────────

const chiave = (categoria: string) => categoria.toUpperCase().trim();

// Prezzo di un oggetto in argento, lo stesso della Bottega
export function prezzoArgento(item: Item): number {
  return item.prezzo_argento > 0 ? item.prezzo_argento : item.prezzo_oro * 10;
}

// Dice se con un NPC si possono fare affari
export function commercia(npc: NpcRecord): boolean {
  return !!(npc.vende?.length || npc.compra?.length);
}

// Dà gli oggetti che un NPC vende; quelli senza prezzo restano fuori, altrimenti sarebbero gratis
export function merceDi(npc: NpcRecord): Item[] {
  return (npc.vende ?? []).flatMap((id) => ITEMS.find((i) => i.id === id) ?? []).filter((i) => prezzoArgento(i) > 0);
}

// Dà ciò che il giocatore ha nello zaino e che un NPC è disposto a comprare
export function vendibiliA(npc: NpcRecord, p: Personaggio): { item: Item; quantita: number }[] {
  const compra = new Set((npc.compra ?? []).map(chiave));
  return (p.inventario ?? []).flatMap((q) => {
    const item = ITEMS.find((i) => i.id === q.id_item);
    return item && q.quantita > 0 && compra.has(chiave(item.categoria)) ? [{ item, quantita: q.quantita }] : [];
  });
}

// Calcola cosa cambia nel personaggio comprando un oggetto; null se l'argento non basta
export function acquista(p: Personaggio, item: Item): Partial<Personaggio> | null {
  const prezzo = prezzoArgento(item);
  return (p.argento ?? 0) < prezzo ? null : { argento: (p.argento ?? 0) - prezzo, inventario: aggiungiItem(p.inventario ?? [], item.id) };
}

// Calcola cosa cambia nel personaggio vendendo un oggetto; null se non ce l'ha più
export function cedi(p: Personaggio, item: Item): Partial<Personaggio> | null {
  const i = (p.inventario ?? []).findIndex((q) => q.id_item === item.id && q.quantita > 0), ricavo = ricavoVendita(item);
  return i < 0 ? null : { oro: (p.oro ?? 0) + ricavo.oro, argento: (p.argento ?? 0) + ricavo.argento, inventario: rimuoviItem(p.inventario, i) };
}
