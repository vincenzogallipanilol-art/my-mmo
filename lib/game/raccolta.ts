// ─────────────────────────────────────────────────────────────
// RACCOLTA — i punti in cui si raccolgono materiali fuori città: legna ed erbe nei boschi, minerali ai piedi dei monti.
// Quelli dentro le gallerie li mette sotterraneo.ts. Ogni punto sta sempre nello stesso posto
// ─────────────────────────────────────────────────────────────

import { NOMI_RACCOLTA, type LuogoRaccolta } from "../data/attivita";
import { montagna, pendenza, rupe } from "./altezze";
import { caso, macchie } from "./natura";
import { BIOMI, MAP_COLS, MAP_ROWS, insediamentoVicino, lontanoDallaStrada, profondita, sfuma } from "./rilievo";
import { scoperteTra, type Scoperta } from "./scoperte";

const MAGLIA = 44;                // caselle tra un punto e l'altro
const PROVE = 14;                 // punti provati in ogni maglia
const TRA_SCOPERTE = 9;           // caselle minime tra un punto di raccolta e una scoperta
const DISCOSTO = 3;               // caselle minime dalla strada
const BOSCHI = new Set([4, 5, 6, 7, 8, 9, 10, 11, 12]); // biomi in cui crescono boschi
const FITTO = 0.62;               // da qui in su è un boschetto
const PIEDI_DEL_MONTE = 0.8, ALTO = 5; // altezza dei monti, in caselle, tra cui affiorano i minerali
const PENDIO = 0.7;               // pendenza oltre cui non si appoggia nulla

// Dice quanto è fitto il bosco in un punto, da 0 a 1: è la stessa trama con cui crescono gli alberi
export function quantoBosco(x: number, y: number): number {
  return macchie(x, y, 6, 12) * 0.7 + macchie(x, y, 19, 13) * 0.3;
}

const pesi = new Float32Array(BIOMI);

// Dice cosa si può raccogliere in un punto; null se non è adatto
function luogoDi(x: number, y: number): LuogoRaccolta | null {
  if (x < 20 || y < 20 || x > MAP_COLS - 20 || y > MAP_ROWS - 20 || insediamentoVicino(x, y) || lontanoDallaStrada(x, y) < DISCOSTO) return null;
  if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([i, j]) => profondita(x + i, y + j) > -0.12)) return null;
  const alto = montagna(x, y);
  if (alto > ALTO || Math.hypot(...pendenza(x, y)) > PENDIO) return null;
  for (let j = -1; j <= 2; j++) for (let i = -2; i <= 2; i++) if (rupe(Math.floor(x) + i, Math.floor(y) + j)) return null;
  if (alto > PIEDI_DEL_MONTE) return "montagna";
  sfuma(x, y, pesi);
  return quantoBosco(x, y) > FITTO && BOSCHI.has(pesi.indexOf(Math.max(...pesi))) ? "foresta" : null;
}

const punti = new Map<number, Scoperta | null>();

// Dà il punto di raccolta di una maglia, se c'è
function punto(i: number, j: number): Scoperta | null {
  const k = j * 4096 + i;
  let q = punti.get(k);
  if (q !== undefined) return q;
  q = null;
  const a = caso(j * 6151 + i * 43 + 401);
  for (let n = 0; n < PROVE && !q; n++) {
    const x = (i + 0.08 + a() * 0.84) * MAGLIA, y = (j + 0.08 + a() * 0.84) * MAGLIA, luogo = luogoDi(x, y);
    if (!luogo || scoperteTra(x - TRA_SCOPERTE, y - TRA_SCOPERTE, x + TRA_SCOPERTE, y + TRA_SCOPERTE).length) continue;
    const c = Math.floor(x), r = Math.floor(y);
    q = { id: `raccolta:${i},${j}`, tipo: "attivita", attivita: "raccolta", luogo, nome: NOMI_RACCOLTA[luogo], x: c + 1, y: r + 0.85, c, r, largo: 2, fondo: 1, valore: 1, seme: k, indice: 0 };
  }
  punti.set(k, q);
  return q;
}

// Elenca i punti di raccolta in un rettangolo, in caselle
export function raccolteTra(x0: number, y0: number, x1: number, y1: number): Scoperta[] {
  const dentro: Scoperta[] = [];
  for (let j = Math.max(0, Math.floor(y0 / MAGLIA)); j <= Math.floor(y1 / MAGLIA); j++) for (let i = Math.max(0, Math.floor(x0 / MAGLIA)); i <= Math.floor(x1 / MAGLIA); i++) {
    const s = punto(i, j);
    if (s && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) dentro.push(s);
  }
  return dentro;
}
