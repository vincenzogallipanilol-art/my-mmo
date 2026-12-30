// ─────────────────────────────────────────────────────────────────────────────
// schermo.ts — misure e orientamento dello schermo, uguali per tutta l'app
// ─────────────────────────────────────────────────────────────────────────────

import { Dimensions, PixelRatio, useWindowDimensions } from "react-native";
import "@/src/rotazione"; // prima di misurare, applica l'orizzontale scelto dal giocatore

const LARGHEZZA_DISEGNO = 375; // larghezza del telefono su cui sono pensate le schermate
const LARGHEZZA_MINIMA  = 500; // sotto questa larghezza il telefono è per forza in verticale, anche con la tastiera aperta
const LATO_MASSIMO      = 525; // oltre, su tablet e computer, testi e pulsanti non crescono più

// Dice se una finestra di queste misure è in orizzontale
function eOrizzontale(larghezza: number, altezza: number): boolean {
  return larghezza >= LARGHEZZA_MINIMA && larghezza > altezza;
}

// Lato corto dello schermo: è lo stesso in verticale e in orizzontale, così le misure valgono per entrambi
function latoCorto(): number {
  const { width, height } = Dimensions.get("window");
  if (!width) return LARGHEZZA_DISEGNO;
  const schermo = Dimensions.get("screen");
  const lato = eOrizzontale(width, height) ? Math.min(width, schermo.width, schermo.height) : width;
  return Math.min(lato, LATO_MASSIMO);
}

const BASE = latoCorto();

// Adatta una misura del disegno al dispositivo; il risultato non cambia ruotandolo
export function norm(misura: number): number {
  return Math.round(PixelRatio.roundToNearestPixel((misura * BASE) / LARGHEZZA_DISEGNO));
}

// Vero quando il gioco è in orizzontale: serve alle schermate per disporsi
export function useOrizzontale(): boolean {
  const { width, height } = useWindowDimensions();
  return eOrizzontale(width, height);
}
