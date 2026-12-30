import type { Personaggio } from "../personaggi";
import { ospiteDi } from "../data/accoglienza";

// ─────────────────────────────────────────────────────────────
// TUTORIAL — i primi cinque minuti, nella regione in cui nasce la razza.
// Il punto raggiunto sta nel campo "tutorial" del personaggio; chi è stato creato prima non ce l'ha e non lo vede
// ─────────────────────────────────────────────────────────────

export const FINITO = 4;                          // valore del campo quando il tutorial è chiuso o saltato
export const PASSI_DA_FARE = 8;                   // passi del primo esercizio
export const PRIMO_NEMICO = "Pipistrello Gigante"; // battibile al livello 1 da tutte le razze
const PRIMA_QUEST = "qst_p01";

export type Tappa = { numero: number; titolo: string; testo: string };

// Dice se il personaggio sta ancora facendo il tutorial
export function inTutorial(p: Personaggio): boolean {
  return p.tutorial !== undefined && p.tutorial < FINITO;
}

// Trova a che punto è il tutorial guardando cosa ha già fatto il personaggio; "passi" sono quelli fatti dall'apertura
export function puntoTutorial(p: Personaggio, passi: number): number {
  let n = p.tutorial ?? FINITO;
  const ospite = ospiteDi(p.id_razza);
  if (n === 0 && passi >= PASSI_DA_FARE) n = 1;
  if (n === 1 && p.npc_parlati?.includes(ospite.npc)) n = 2;
  if (n === 2 && p.quest_completate?.includes(PRIMA_QUEST)) n = 3;
  if (n === 3 && (p.npc_uccisi ?? 0) > 0) n = FINITO;
  return n;
}

// Titolo e istruzioni della tappa attuale
export function tappaTutorial(p: Personaggio, passi: number): Tappa {
  const { nome, citta } = ospiteDi(p.id_razza), accettata = p.quest_attive?.includes(PRIMA_QUEST);
  const tappe: Omit<Tappa, "numero">[] = [
    { titolo: "Muoviti", testo: `Trascina il dito sul mondo, o usa WASD: ${Math.min(passi, PASSI_DA_FARE)}/${PASSI_DA_FARE} passi` },
    { titolo: `Parla con ${nome}`, testo: `Segui la freccia dorata per ${citta} e tocca il pulsante accanto a ${nome}` },
    { titolo: "La prima missione", testo: accettata ? `Riscuoti il premio da ${nome}` : `Torna da ${nome} e accetta la missione` },
    { titolo: "Il primo combattimento", testo: `Raggiungi il ${PRIMO_NEMICO} e scegli Combatti. È veloce ma debole: quando attacca conviene Para` },
  ];
  const numero = Math.min(p.tutorial ?? 0, tappe.length - 1);
  return { numero: numero + 1, ...tappe[numero] };
}
