/**
 * finanza.ts — Regole e calcoli per il sistema Finanza
 * Fondi di investimento e conto bancario in-game.
 */

// ── TASSI FISSI (garantiti) ────────────────────────────────────
export const TASSI_FISSI: Record<number, number> = {
  5:  2,   //  2% in 5 giorni
  15: 5,   //  5% in 15 giorni
  30: 11,  // 11% in 30 giorni
  60: 24,  // 24% in 60 giorni
};

// ── TASSI VARIABILI (range min-max, sorteggiati all'apertura) ─
export const TASSI_VAR_RANGE: Record<number, [number, number]> = {
  5:  [0,  5],   // 0–5%
  15: [0, 14],   // 0–14%
  30: [2, 28],   // 2–28%
  60: [5, 55],   // 5–55%
};

export const PERIODI = [5, 15, 30, 60] as const;
export type Periodo = typeof PERIODI[number];

/** Calcola il tasso variabile casuale per un periodo dato. */
export function sorteggiaTassoVariabile(periodo: Periodo): number {
  const [min, max] = TASSI_VAR_RANGE[periodo];
  return parseFloat((min + Math.random() * (max - min)).toFixed(2));
}

/** Calcola il rendimento lordo di un investimento. */
export function calcolaRendimento(importo: number, tasso_perc: number): number {
  return Math.floor(importo * (tasso_perc / 100));
}

/** Ritorna il timestamp di scadenza dato il started_at e i giorni. */
export function scadenzaInvestimento(started_at: number, giorni: number): number {
  return started_at + giorni * 24 * 60 * 60 * 1000;
}

/** True se l'investimento è scaduto (completabile). */
export function isScaduto(started_at: number, giorni: number): boolean {
  return Date.now() >= scadenzaInvestimento(started_at, giorni);
}

/** Ore/giorni rimasti formattati. */
export function tempoRimasto(started_at: number, giorni: number): string {
  const diff = scadenzaInvestimento(started_at, giorni) - Date.now();
  if (diff <= 0) return "Pronto al ritiro!";
  const oreRimaste = Math.ceil(diff / (1000 * 60 * 60));
  if (oreRimaste < 24) return `${oreRimaste}h`;
  const giorniRimasti = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return `${giorniRimasti}gg`;
}
