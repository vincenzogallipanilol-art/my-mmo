// ─────────────────────────────────────────────────────────────
// BOTTINO — cosa si trova in casse, tesori, rovine ed eventi: dipende dal livello e dalla scala di rarità.
// Le regole dei drop camminando restano in drop.ts e non cambiano
// ─────────────────────────────────────────────────────────────

import { itemTrovabili } from "@/components/Condivisi/Formulario";
import type { Drop } from "./drop";
import { PESI_RARITA, RARITA } from "../game/scoperte";

export type Ricchezza = "piccolo" | "medio" | "grande";
// Per ogni ricchezza: argento minimo e massimo, exp, probabilità di oro e di un oggetto, quanto sale la rarità
const TABELLA: Record<Ricchezza, { argento: [number, number]; exp: number; oro: number; oggetto: number; spinta: number }> = {
  piccolo: { argento: [6, 16], exp: 6, oro: 0.05, oggetto: 0.08, spinta: 0 },
  medio:   { argento: [14, 34], exp: 12, oro: 0.15, oggetto: 0.35, spinta: 0 },
  grande:  { argento: [30, 65], exp: 20, oro: 0.3, oggetto: 0.8, spinta: 1 },
};
const PER_LIVELLO = 0.05; // quanto crescono argento ed exp a ogni livello

// Pesca una rarità dalla scala; "spinta" la fa partire più in alto
export function pescaRarita(spinta = 0): number {
  const pesi = PESI_RARITA.slice(spinta);
  let tiro = Math.random() * pesi.reduce((s, p) => s + p, 0);
  const i = pesi.findIndex((p) => (tiro -= p) < 0);
  return spinta + Math.max(0, i);
}

// Trova un oggetto adatto al livello con quella rarità, o la più vicina verso il basso; null se non c'è nulla
export function oggettoDiRarita(livello: number, rarita: number): string | null {
  const tutti = itemTrovabili(livello);
  for (let r = rarita; r >= 0; r--) {
    const adatti = tutti.filter((i) => i.rarita === RARITA[r]);
    if (adatti.length) return adatti[Math.floor(Math.random() * adatti.length)].id;
  }
  return tutti.length ? tutti[Math.floor(Math.random() * tutti.length)].id : null;
}

// Riempie una ricompensa
export function riempi(quanto: Ricchezza, livello: number): Drop {
  const t = TABELLA[quanto], k = 1 + (livello - 1) * PER_LIVELLO, id = Math.random() < t.oggetto ? oggettoDiRarita(livello, pescaRarita(t.spinta)) : null;
  return {
    argento: Math.round((t.argento[0] + Math.random() * (t.argento[1] - t.argento[0])) * k), exp: Math.round(t.exp * k),
    oro: Math.random() < t.oro ? 1 : 0, oggetti: id ? [id] : [],
  };
}

// Ricompensa di un tesoro a terra: l'oggetto ha la rarità del suo bagliore
export function tesoro(livello: number, rarita: number): Drop {
  const id = oggettoDiRarita(livello, rarita);
  return { argento: id ? 0 : 20, exp: 4 + rarita * 3, oro: 0, oggetti: id ? [id] : [] };
}
