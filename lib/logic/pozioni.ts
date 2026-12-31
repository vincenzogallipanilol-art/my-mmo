// ─────────────────────────────────────────────────────────────
// POZIONI — cosa fa un consumabile, letto dalla sua descrizione, e gli effetti che restano attivi sul personaggio
// ─────────────────────────────────────────────────────────────

import type { Item } from "@/lib/data/items";
import type { Personaggio } from "@/lib/personaggi";

// Cosa fa un consumabile quando lo si usa
export type EffettoPozione = {
  hp: number; mana: number; vigore: number; // punti ripristinati
  tutto: boolean;                           // riporta HP e mana al massimo
  for: number; cos: number; minuti: number; // forza e costituzione in più, per quanti minuti
  exp: number;                              // EXP in più al prossimo scontro vinto
  invisibile: number;                       // secondi in cui i nemici non vedono l'eroe
};

// Effetti attivi, salvati nel personaggio; le scadenze sono in millisecondi
export type EffettiAttivi = {
  boni?: { oggetto: string; for: number; cos: number; fino: number }[];
  exp?: number;
  invisibile_fino?: number;
};

// Le tre famiglie che si possono bere in battaglia
export type TipoPozione = "hp" | "mana" | "forza";

// Legge il primo numero trovato dall'espressione; 0 se non c'è
function numero(testo: string, cerca: RegExp): number {
  return Number(testo.match(cerca)?.[1] ?? 0);
}

// Ricava l'effetto dalla descrizione dell'oggetto, per esempio "Ripristina 50 HP" o "Aumenta FOR di +5 per 10 minuti"
export function leggiEffetto(descrizione: string): EffettoPozione {
  const t = descrizione, aumento = t.match(/aumenta\s+(.+?)\s+di\s+\+?(\d+)/i), punti = Number(aumento?.[2] ?? 0);
  return {
    hp:     numero(t, /ripristina\s+(\d+)\s*HP/i),
    mana:   numero(t, /ripristina\s+(\d+)\s*(?:MP|mana)/i),
    vigore: numero(t, /ripristina\s+(\d+)\s*(?:VIG|vigore)/i),
    tutto:  /ripristina\s+HP\s+e\s+MP\s+al\s+massimo/i.test(t),
    for:    /\bFOR\b/.test(aumento?.[1] ?? "") ? punti : 0,
    cos:    /\bCOS\b/.test(aumento?.[1] ?? "") ? punti : 0,
    minuti: aumento ? numero(t, /per\s+(\d+)\s+minut/i) : 0,
    exp:    numero(t, /\+?(\d+)\s*EXP/i),
    invisibile: /invisibil/i.test(t) ? numero(t, /per\s+(\d+)\s+second/i) : 0,
  };
}

// Dice a quale famiglia appartiene una pozione; null se in battaglia non serve
export function tipoPozione(item: Item): TipoPozione | null {
  if (!item.consumabile) return null;
  const e = leggiEffetto(item.descrizione);
  if (e.tutto || e.hp) return "hp";
  if (e.mana) return "mana";
  return e.for || e.cos || e.exp ? "forza" : null;
}

// Somma forza e costituzione delle pozioni ancora attive
export function bonusPozioni(p: Personaggio, ora: number = Date.now()): { for: number; cos: number } {
  const attivi = (p.effetti?.boni ?? []).filter((b) => b.fino > ora);
  return { for: attivi.reduce((t, b) => t + b.for, 0), cos: attivi.reduce((t, b) => t + b.cos, 0) };
}

// Punti che una pozione dà nella sua famiglia: l'elisir che riempie tutto vale infinito
function valore(item: Item, tipo: TipoPozione): number {
  const e = leggiEffetto(item.descrizione);
  return e.tutto ? Infinity : tipo === "forza" ? e.for + e.cos : e[tipo];
}

// Pozioni di una famiglia, dalla più debole alla più forte
export function pozioniDiTipo(pozioni: Item[], tipo: TipoPozione): Item[] {
  return pozioni.filter((i) => tipoPozione(i) === tipo && valore(i, tipo) > 0).sort((a, b) => valore(a, tipo) - valore(b, tipo));
}

// Sceglie la pozione da bere: la più piccola che basta, altrimenti la più grande; l'elisir solo se non c'è altro
export function scegliPozione(pozioni: Item[], tipo: TipoPozione, mancano: number): Item | null {
  const elenco = pozioniDiTipo(pozioni, tipo), comuni = elenco.filter((i) => valore(i, tipo) < Infinity);
  return comuni.find((i) => valore(i, tipo) >= mancano) ?? comuni[comuni.length - 1] ?? elenco[0] ?? null;
}
