// ─────────────────────────────────────────────────────────────
// PASSI — i passi di montagna: dove una strada si infila tra due pareti. Ognuno ha il suo nome e il suo rifugio
// L'elenco è già calcolato in lib/data/passi.json con scripts/trova-passi.cjs: va rifatto se cambiano strade o altezze
// ─────────────────────────────────────────────────────────────

import dati from "../data/passi.json";

export type Passo = { nome: string; regione: string; x: number; y: number; alto: number; rifugio: { x: number; y: number } | null }; // posizioni e altezza in caselle

const ENTRATA = 11;          // caselle dal centro entro cui si è nel passo

export const PASSI: Passo[] = dati;

// Dà il passo in cui si trova un punto, in caselle; null se non è in un passo
export function passoQui(x: number, y: number): Passo | null {
  return PASSI.find((p) => Math.hypot(p.x - x, p.y - y) < ENTRATA) ?? null;
}
