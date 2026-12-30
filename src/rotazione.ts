// ─────────────────────────────────────────────────────────────────────────────
// rotazione.ts — verticale o orizzontale, scelto dal giocatore nel menu di gioco
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useSyncExternalStore } from "react";
import { Platform } from "react-native";

const CHIAVE = "gioco-orizzontale";
const WEB = Platform.OS === "web" && typeof document !== "undefined";

let scelta = leggiScelta();
let aSchermoIntero = false; // vero se lo schermo intero l'ha aperto il gioco per poter ruotare
const ascoltatori = new Set<() => void>();

// Legge la scelta salvata sul telefono
function leggiScelta(): boolean {
  try {
    return WEB && localStorage.getItem(CHIAVE) === "si";
  } catch {
    return false;
  }
}

// Salva la scelta e aggiorna il menu
function salvaScelta(orizzontale: boolean) {
  scelta = orizzontale;
  try {
    localStorage.setItem(CHIAVE, orizzontale ? "si" : "no");
  } catch {}
  ascoltatori.forEach((avvisa) => avvisa());
}

// Avvisa un componente quando la scelta cambia
function ascolta(avvisa: () => void) {
  ascoltatori.add(avvisa);
  return () => { ascoltatori.delete(avvisa); };
}

// Dice al menu se il giocatore ha scelto l'orizzontale
export function useSceltaOrizzontale(): boolean {
  return useSyncExternalStore(ascolta, () => scelta, () => false);
}

// Gira lo schermo in orizzontale; se il browser lo permette solo a schermo intero, prima lo apre
async function giraOrizzontale(): Promise<boolean> {
  const orientamento = (globalThis.screen as any)?.orientation;
  if (!orientamento?.lock) return false;
  try {
    await orientamento.lock("landscape");
    return true;
  } catch {}
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
      aSchermoIntero = true;
    }
    await orientamento.lock("landscape");
    return true;
  } catch {
    await tornaVerticale();
    return false;
  }
}

// Riporta lo schermo in verticale e chiude lo schermo intero, se l'aveva aperto il gioco
async function tornaVerticale() {
  try {
    (globalThis.screen as any)?.orientation?.unlock?.();
  } catch {}
  if (aSchermoIntero && document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  aSchermoIntero = false;
}

// Passa da verticale a orizzontale e viceversa; risponde falso se il dispositivo non lo permette
export async function cambiaRotazione(): Promise<boolean> {
  if (!WEB) return false;
  if (scelta) {
    salvaScelta(false);
    await tornaVerticale();
    return true;
  }
  const riuscito = await giraOrizzontale();
  if (riuscito) salvaScelta(true);
  return riuscito;
}

// Rimette l'orizzontale scelto dal giocatore quando il gioco si riapre o esce dallo schermo intero:
// il telefono lo permette solo dopo un tocco, quindi avviene al primo tocco
export function useRipristinaRotazione() {
  useEffect(() => {
    if (!WEB) return;
    let occupato = false;
    // Al tocco gira lo schermo, se la scelta è orizzontale ma il gioco è ancora in verticale
    const alTocco = async () => {
      if (!scelta || occupato || window.innerWidth > window.innerHeight) return;
      occupato = true;
      await giraOrizzontale();
      if (!scelta) await tornaVerticale();
      occupato = false;
    };
    document.addEventListener("click", alTocco, true);
    return () => document.removeEventListener("click", alTocco, true);
  }, []);
}
