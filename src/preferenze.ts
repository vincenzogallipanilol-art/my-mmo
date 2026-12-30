// ─────────────────────────────────────────────────────────────────────────────
// preferenze.ts — scelte del giocatore salvate sul telefono
// ─────────────────────────────────────────────────────────────────────────────

import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

const WEB = Platform.OS === "web" && typeof document !== "undefined";

// Crea una scelta salvata: si legge, si cambia e aggiorna da sola le schermate che la usano
export function creaPreferenza<T extends string>(chiave: string, valide: readonly T[], iniziale: T) {
  const ascoltatori = new Set<() => void>();
  let valore = iniziale;
  try {
    const salvato = WEB ? (localStorage.getItem(chiave) as T) : null;
    if (salvato && valide.includes(salvato)) valore = salvato;
  } catch {}

  // Restituisce la scelta attuale
  const leggi = () => valore;

  // Cambia la scelta, la salva e avvisa le schermate
  const scrivi = (nuovo: T) => {
    valore = nuovo;
    try {
      if (WEB) localStorage.setItem(chiave, nuovo);
    } catch {}
    ascoltatori.forEach((avvisa) => avvisa());
  };

  // Registra una schermata da avvisare quando la scelta cambia
  const ascolta = (avvisa: () => void) => {
    ascoltatori.add(avvisa);
    return () => { ascoltatori.delete(avvisa); };
  };

  // Versione per le schermate: si aggiorna da sola
  const usa = () => useSyncExternalStore(ascolta, leggi, () => iniziale);

  return { leggi, scrivi, usa };
}

export type PosizioneController = "auto" | "sinistra" | "centro" | "destra";

// Dove sta il controller di movimento; "auto" finché il giocatore non sceglie
export const posizioneController = creaPreferenza<PosizioneController>("controller", ["auto", "sinistra", "centro", "destra"], "auto");
