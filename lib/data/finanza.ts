/**
 * finanza.ts — Regole e calcoli dei fondi della Banca
 */
import { ARGENTO_PER_ORO, type Investimento } from "@/lib/personaggi";

// ── TASSI FISSI (garantiti) ────────────────────────────────────
export const TASSI_FISSI: Record<number, number> = {
  5:  2,   //  2% in 5 giorni
  15: 5,   //  5% in 15 giorni
  30: 11,  // 11% in 30 giorni
  60: 24,  // 24% in 60 giorni
};

// ── TASSI VARIABILI (minimo e massimo, sorteggiati all'apertura): in media rendono più dei fissi, ma si può perdere ─
export const TASSI_VAR_RANGE: Record<number, [number, number]> = {
  5:  [-3,  8],
  15: [-6,  18],
  30: [-10, 36],
  60: [-15, 70],
};

export const PERIODI = [5, 15, 30, 60] as const;
export type Periodo = typeof PERIODI[number];

/** Calcola il tasso variabile casuale per un periodo dato. */
export function sorteggiaTassoVariabile(periodo: Periodo): number {
  const [min, max] = TASSI_VAR_RANGE[periodo];
  return parseFloat((min + Math.random() * (max - min)).toFixed(2));
}

// Quanto si guadagna o si perde a un certo tasso. L'oro si conta in argento, così anche poche monete rendono qualcosa
export function calcolaRendimento(valuta: Investimento["valuta"], importo: number, tasso: number): number {
  return Math.trunc((importo * (valuta === "oro" ? ARGENTO_PER_ORO : 1) * tasso) / 100 + (tasso < 0 ? -1e-6 : 1e-6));
}

// Monete che tornano al giocatore: per l'oro la parte che non fa una moneta intera è pagata in argento
export function calcolaRitiro(valuta: Investimento["valuta"], importo: number, tasso: number): { oro: number; argento: number; diamanti: number } {
  const rendimento = calcolaRendimento(valuta, importo, tasso);
  if (valuta === "diamanti") return { oro: 0, argento: 0, diamanti: importo + rendimento };
  const totale = importo * ARGENTO_PER_ORO + rendimento;
  return { oro: Math.floor(totale / ARGENTO_PER_ORO), argento: totale % ARGENTO_PER_ORO, diamanti: 0 };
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
  if (diff <= 0) return "Pronto";
  const oreRimaste = Math.ceil(diff / (1000 * 60 * 60));
  if (oreRimaste < 24) return oreRimaste === 1 ? "1 ora" : `${oreRimaste} ore`;
  const giorniRimasti = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return `${giorniRimasti} giorni`;
}
