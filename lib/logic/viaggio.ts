import type { Luogo } from "@/lib/data/Mappa";
import { minLivello } from "@/lib/data/Mappa";
import { ALYSEUM } from "@/lib/data/alyseum";

// ─────────────────────────────────────────────────────────────
// VIAGGIO — costo, durata e requisiti di uno spostamento sulla mappa
// Le distanze sono in unità della mappa di Alyseum
// ─────────────────────────────────────────────────────────────

const ORO_BASE = 1;             // oro di partenza di ogni viaggio rapido
const UNITA_PER_ORO = 50;       // ogni quante unità si aggiunge 1 oro
const CAROVANA_BASE = 6;        // argento per salire su una carovana
const UNITA_PER_ARGENTO = 4;    // ogni quante unità di strada la carovana chiede 1 argento in più
const SECONDI_PER_UNITA = 1.73; // a piedi: 8 caselle per unità, alla velocità piena dell'eroe

export type Viaggio = { distanza: number; costo: number; minutiAPiedi: number }; // costo in oro
export type Fascia = { id: string; nome: string; vale: (livello: number, mio: number) => boolean };

// Fasce del filtro per livello consigliato
export const FASCE: Fascia[] = [
  { id: "tutti", nome: "Tutti", vale: () => true },
  { id: "mio", nome: "Adatti a te", vale: (l, mio) => l <= mio },
  { id: "basso", nome: "1-10", vale: (l) => l <= 10 },
  { id: "medio", nome: "11-25", vale: (l) => l > 10 && l <= 25 },
  { id: "alto", nome: "Oltre 25", vale: (l) => l > 25 },
];

// Trova il punto in cui si trova il personaggio; se non ha ancora camminato nel mondo, il centro del suo luogo
export function doveSiTrova(p: { posizione?: { x: number; y: number }; loc_attuale?: string } | null | undefined): { x: number; y: number } | null {
  return p?.posizione ?? ALYSEUM.regioni.find((r) => r.id === p?.loc_attuale) ?? ALYSEUM.luoghi.find((l) => l.id === p?.loc_attuale) ?? null;
}

// Prezzo in argento di una carovana: cresce con la strada da fare
export function prezzoCarovana(distanza: number): number {
  return CAROVANA_BASE + Math.round(distanza / UNITA_PER_ARGENTO);
}

// Calcola costo e durata del viaggio rapido tra due punti della mappa
export function calcolaViaggio(da: { x: number; y: number }, a: { x: number; y: number }): Viaggio {
  const distanza = Math.hypot(a.x - da.x, a.y - da.y);
  return { distanza, costo: ORO_BASE + Math.round(distanza / UNITA_PER_ORO), minutiAPiedi: Math.max(1, Math.round((distanza * SECONDI_PER_UNITA) / 60)) };
}

// Dice se un luogo entra nella fascia scelta; quelli senza dati di livello compaiono solo in "Tutti"
export function nellaFascia(luogo: Luogo | undefined, fascia: Fascia, mioLivello: number): boolean {
  return fascia.id === "tutti" || (!!luogo && fascia.vale(minLivello(luogo), mioLivello));
}

// Toglie accenti, trattini e maiuscole, per cercare "karak zul" e trovare "Karak-Zul"
export function semplifica(testo: string): string {
  return testo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[-\s']+/g, " ").trim();
}
