import { SPECIE } from "@/lib/data/aspetto";
import { popoloDi } from "@/lib/data/popoli";
import { inStagione, segnoDi } from "@/lib/data/zodiaco";

// ─────────────────────────────────────────────────────────────
// BONUS DEL SEGNO — EXP in più nella propria stagione e accanto a chi porta il segno complementare
// ─────────────────────────────────────────────────────────────

export const BONUS_STAGIONE = 10;    // per cento di EXP in più nella stagione del proprio segno
export const BONUS_AFFINITA = 5;     // per cento di EXP in più con un segno complementare accanto
export const CASELLE_AFFINITA = 80;  // distanza massima, in caselle, per contare come compagni

let compagno = false; // true se un giocatore con il segno complementare è accanto: lo aggiorna l'elenco dei vicini

// Dice se due razze hanno segni complementari
export function complementari(razzaA: string, razzaB: string): boolean {
  const a = segnoDi(popoloDi(SPECIE[razzaA])?.segno), b = popoloDi(SPECIE[razzaB])?.segno;
  return !!a && a.opposto === b;
}

// Registra se c'è un compagno complementare accanto
export function segnaCompagno(vicino: boolean) { compagno = vicino; }

// Bonus di EXP attivi adesso per una razza, in percentuale
export function bonusSegno(idRazza: string): { stagione: number; affinita: number; totale: number } {
  const s = segnoDi(popoloDi(SPECIE[idRazza])?.segno), stagione = s && inStagione(s) ? BONUS_STAGIONE : 0, affinita = compagno ? BONUS_AFFINITA : 0;
  return { stagione, affinita, totale: stagione + affinita };
}

// Aggiunge il bonus all'EXP trovata; la parte decimale diventa un punto intero con la stessa probabilità
export function expConBonus(exp: number, idRazza: string): number {
  if (!exp) return exp;
  const piena = exp * (1 + bonusSegno(idRazza).totale / 100);
  return Math.floor(piena) + (Math.random() < piena % 1 ? 1 : 0);
}
