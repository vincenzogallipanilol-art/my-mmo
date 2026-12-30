import { useSyncExternalStore } from "react";

// ─────────────────────────────────────────────────────────────
// MODALITÀ FOTO — dice a tutto il gioco se è aperta, così barra in alto e tasti spariscono
// ─────────────────────────────────────────────────────────────

let aperta = false;
const ascoltatori = new Set<() => void>();

// Apre o chiude la modalità foto
export function impostaModoFoto(valore: boolean) {
  if (aperta === valore) return;
  aperta = valore;
  ascoltatori.forEach((f) => f());
}

// Registra chi vuole sapere quando cambia
function ascolta(f: () => void) {
  ascoltatori.add(f);
  return () => { ascoltatori.delete(f); };
}

// Dice se la modalità foto è aperta e aggiorna la schermata quando cambia
export function useModoFoto(): boolean {
  return useSyncExternalStore(ascolta, () => aperta, () => false);
}
