// ─────────────────────────────────────────────────────────────
// RILIEVO — legge la mappa di Alyseum e dice com'è fatto il mondo in ogni punto:
// terra o acqua, bioma, quota, fiumi, strade, sentieri e piazze. Le misure sono in caselle
// I dati (lib/data/rilievo.json) nascono dalla mappa Azgaar con prepara_rilievo.py
// ─────────────────────────────────────────────────────────────

import { regioneAlPunto } from "../data/alyseum";
import dati from "../data/rilievo.json";
import { macchie } from "./natura";

export const UNITA = 8;                 // caselle per ogni unità della mappa Azgaar
export const MAP_COLS = 1920 * UNITA;
export const MAP_ROWS = 957 * UNITA;
export const BASSO = 0.22;              // oltre questa profondità l'acqua non si attraversa a piedi
export const BIOMI = 14;                // 0 è il mare
const CELLA = UNITA * 2;                // caselle per cella della griglia dei biomi
const COLONNE = 960, RIGHE = 479, COLONNE_Q = 480, RIGHE_Q = 240;

// Ricostruisce una griglia compressa: simbolo seguito dal numero di celle uguali
function espandi(testo: string, quante: number): Uint8Array {
  const griglia = new Uint8Array(quante), corse = /([a-z])(\d*)/g;
  let i = 0;
  for (let m = corse.exec(testo); m; m = corse.exec(testo)) {
    const n = m[2] ? Number(m[2]) : 1;
    griglia.fill(m[1].charCodeAt(0) - 97, i, i + n);
    i += n;
  }
  return griglia;
}

const biomi = espandi(dati.biomi, COLONNE * RIGHE);
const quote = espandi(dati.quote, COLONNE_Q * RIGHE_Q);

// Legge il bioma di una cella; fuori dalla mappa è mare
function cella(c: number, r: number): number {
  return c < 0 || r < 0 || c >= COLONNE || r >= RIGHE ? 0 : biomi[r * COLONNE + c];
}

// Quanto un punto è terraferma: 1 all'interno, 0 in mare aperto, 0,5 sulla riva
function terraferma(x: number, y: number): number {
  // Le coste vengono mosse dal rumore, così non si vede la griglia
  const px = x + (macchie(x, y, 19, 201) - 0.5) * 22 + (macchie(x, y, 5, 202) - 0.5) * 5;
  const py = y + (macchie(x, y, 19, 203) - 0.5) * 22 + (macchie(x, y, 5, 204) - 0.5) * 5;
  const fx = px / CELLA - 0.5, fy = py / CELLA - 0.5, c = Math.floor(fx), r = Math.floor(fy);
  let u = fx - c, v = fy - r;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const t = (i: number, j: number) => (cella(c + i, r + j) ? 1 : 0);
  return (t(0, 0) * (1 - u) + t(1, 0) * u) * (1 - v) + (t(0, 1) * (1 - u) + t(1, 1) * u) * v;
}

// Quota del terreno: 0 pianura, 1 cima
export function quota(x: number, y: number): number {
  const fx = Math.max(0, x / (CELLA * 2)), fy = Math.max(0, y / (CELLA * 2)), c = Math.min(COLONNE_Q - 2, Math.floor(fx)), r = Math.min(RIGHE_Q - 2, Math.floor(fy));
  const u = Math.min(1, fx - c), v = Math.min(1, fy - r), q = (i: number, j: number) => quote[(r + j) * COLONNE_Q + c + i] / 15;
  return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v;
}

// Pesi con cui si sommano le celle attorno: larghi, perché un territorio sfuma nell'altro in decine di caselle
const RAGGIO = 2;

// Scrive in "pesi" quanto conta ogni bioma in un punto; la somma fa 1
export function sfuma(x: number, y: number, pesi: Float32Array) {
  pesi.fill(0);
  const fx = (x + (macchie(x, y, 28, 205) - 0.5) * 34) / CELLA - 0.5, fy = (y + (macchie(x, y, 28, 206) - 0.5) * 34) / CELLA - 0.5;
  const c = Math.round(fx), r = Math.round(fy);
  let somma = 0;
  for (let j = -RAGGIO; j <= RAGGIO; j++) for (let i = -RAGGIO; i <= RAGGIO; i++) {
    const b = cella(c + i, r + j);
    if (!b) continue;
    const dx = c + i - fx, dy = r + j - fy, p = Math.max(0, 1 - (dx * dx + dy * dy) / 7.3);
    pesi[b] += p * p; somma += p * p;
  }
  if (somma > 0) for (let b = 1; b < BIOMI; b++) pesi[b] /= somma; else pesi[4] = 1;
}

// ── Elementi lineari e puntiformi, divisi in riquadri per trovarli subito ──

const LATO = 128; // caselle per riquadro
type Tratto = { x0: number; y0: number; x1: number; y1: number; l: number };
// grandezza: 0 villaggio, 1 città, 2 capitale; tratti: somma di 1 mura, 2 cittadella, 4 porto, 8 tempio, 16 mercato
export type Insediamento = { x: number; y: number; raggio: number; nome: string; grandezza: number; tratti: number };

// Mette un elemento in tutti i riquadri toccati dal suo ingombro
function archivia<T>(archivio: Map<number, T[]>, e: T, x0: number, y0: number, x1: number, y1: number) {
  for (let r = Math.floor(y0 / LATO); r <= Math.floor(y1 / LATO); r++) for (let c = Math.floor(x0 / LATO); c <= Math.floor(x1 / LATO); c++) {
    const k = r * 1000 + c, v = archivio.get(k);
    if (v) v.push(e); else archivio.set(k, [e]);
  }
}

// Divide una linea in tratti e li archivia
function linee(elenco: { l: number; p: number[] }[]): Map<number, Tratto[]> {
  const archivio = new Map<number, Tratto[]>();
  for (const { l, p } of elenco) for (let i = 0; i + 3 < p.length; i += 2) {
    const t = { x0: p[i] * UNITA, y0: p[i + 1] * UNITA, x1: p[i + 2] * UNITA, y1: p[i + 3] * UNITA, l };
    archivia(archivio, t, Math.min(t.x0, t.x1) - 24, Math.min(t.y0, t.y1) - 24, Math.max(t.x0, t.x1) + 24, Math.max(t.y0, t.y1) + 24);
  }
  return archivio;
}

const FIUMI = linee(dati.fiumi);
const SECCHE = linee(dati.secche.map((p) => ({ l: 7, p })));

const STRADE = linee(dati.strade);

// Tracciati di fiumi e strade com'erano sulla mappa, in caselle: servono a scegliere ponti da riparare e bivi
export const TRACCIATI = {
  fiumi: dati.fiumi.map(({ l, p }) => ({ l, p: p.map((v) => v * UNITA) })),
  strade: dati.strade.map(({ l, p }) => ({ l, p: p.map((v) => v * UNITA) })),
};

const VICINO = 44;              // caselle entro cui si sente un insediamento: comprende le sue case
const RAGGI = [2.6, 3.5, 4.6]; // metà lato della piazza: villaggio, città, capitale
const PIAZZE = new Map<number, Insediamento[]>();
export const INSEDIAMENTI: Insediamento[] = [];
for (let i = 0; i < dati.insediamenti.length; i += 3) {
  const e = { x: Math.round(dati.insediamenti[i] * UNITA), y: Math.round(dati.insediamenti[i + 1] * UNITA), raggio: RAGGI[dati.insediamenti[i + 2]], nome: dati.nomi[i / 3], grandezza: dati.insediamenti[i + 2], tratti: dati.tratti[i / 3] };
  INSEDIAMENTI.push(e);
  archivia(PIAZZE, e, e.x - VICINO, e.y - VICINO, e.x + VICINO, e.y + VICINO);
}

// Trova gli elementi del riquadro in cui cade un punto
function vicini<T>(archivio: Map<number, T[]>, x: number, y: number): T[] | undefined {
  return archivio.get(Math.floor(y / LATO) * 1000 + Math.floor(x / LATO));
}

// Porta un punto del mondo sul tracciato originale: strade e fiumi nel mondo serpeggiano attorno alle linee della mappa
export function sulTracciato(x: number, y: number): { x: number; y: number } {
  return { x: x + (macchie(x, y, 12, 207) - 0.5) * 10, y: y + (macchie(x, y, 12, 208) - 0.5) * 10 };
}

// Trova dove finisce nel mondo un punto del tracciato originale
export function dalTracciato(x: number, y: number): { x: number; y: number } {
  let q = { x, y };
  for (let i = 0; i < 8; i++) { const p = sulTracciato(q.x, q.y); q = { x: q.x + (x - p.x) * 0.7, y: q.y + (y - p.y) * 0.7 }; }
  return q;
}

// Quanto un punto è dentro una linea, da 1 al centro a valori negativi fuori
function dentroLinea(archivio: Map<number, Tratto[]>, x: number, y: number): { q: number; l: number; t: Tratto | null } {
  const tratti = vicini(archivio, x, y);
  let q = -9, l = 0, tratto: Tratto | null = null;
  if (!tratti) return { q, l, t: tratto };
  const { x: px, y: py } = sulTracciato(x, y);
  for (const t of tratti) {
    const dx = t.x1 - t.x0, dy = t.y1 - t.y0, k = Math.max(0, Math.min(1, ((px - t.x0) * dx + (py - t.y0) * dy) / (dx * dx + dy * dy || 1)));
    const v = 1 - Math.hypot(px - t.x0 - dx * k, py - t.y0 - dy * k) / t.l;
    if (v > q) { q = v; l = t.l; tratto = t; }
  }
  return { q, l, t: tratto };
}

// ── Città d'acqua: i Batraci vivono su palafitte in una laguna, i Simsui tra canali ad anello ──
const LAGUNA = 1, ANELLI = 2, CITTA_ACQUA: { [regione: string]: number } = { "Riva June": LAGUNA, Sirusei: ANELLI };
const FINE_CASE = [11, 16, 23];           // caselle dal centro fino alle ultime case: villaggio, città, capitale
const PRIMO_ANELLO = 4.2, TRA_ANELLI = 9, LARGO_CANALE = 2.2; // canali dei Simsui, in caselle
const FILE = 7, PRIMA_FILA = 8, LARGA_FILA = 0.95;            // passerelle dei Batraci: distanza tra una e l'altra, prima dal centro, mezza larghezza
const acque = new Map<Insediamento, number>();

// Dice se un insediamento è costruito sull'acqua: 0 no, 1 laguna, 2 canali
export function acquaDi(e: Insediamento | null): number {
  if (!e) return 0;
  let q = acque.get(e);
  if (q === undefined) {
    q = CITTA_ACQUA[regioneAlPunto(e.x / UNITA, e.y / UNITA)?.nome ?? ""] ?? 0;
    if (q === ANELLI && !e.grandezza) q = 0; // nei villaggi non c'è posto per i canali
    acque.set(e, q);
  }
  return q;
}

// Distanza dal centro di un insediamento: a quadrato dove ci sono le mura, a cerchio nei villaggi
function dalCentro(e: Insediamento, x: number, y: number): number {
  return e.grandezza ? Math.max(Math.abs(x - e.x), Math.abs(y - e.y)) : Math.hypot(x - e.x, y - e.y);
}

// Profondità dell'acqua di una città costruita sull'acqua, senza contare ponti e passerelle; zero o meno dove non ce n'è
export function canale(e: Insediamento | null, x: number, y: number): number {
  const tipo = acquaDi(e);
  if (!tipo || !e) return -1;
  const d = dalCentro(e, x, y), dentro = Math.min(FINE_CASE[e.grandezza] + 0.4 - d, -nellaPiazza(e, x, y) - 0.7);
  if (tipo === LAGUNA) return Math.min(0.15, dentro * 0.2);
  const q = d - e.raggio - PRIMO_ANELLO;
  return q < 0 || dentro < 0 ? -1 : Math.min(0.16, (LARGO_CANALE / 2 - Math.abs((q % TRA_ANELLI) - LARGO_CANALE / 2)) * 0.3);
}

// Quanto un punto è su una passerella di legno della laguna: positivo sopra, negativo fuori
function passerella(e: Insediamento, x: number, y: number): number {
  if (acquaDi(e) !== LAGUNA) return -9;
  const t = Math.abs(y - e.y - 0.5), n = Math.max(0, Math.round((t - PRIMA_FILA) / FILE)), fine = FINE_CASE[e.grandezza] + 0.4 - dalCentro(e, x, y);
  return Math.min(LARGA_FILA - Math.abs(t - PRIMA_FILA - n * FILE), fine);
}

// Profondità dell'acqua: sotto zero è asciutto, fino a BASSO si cammina con i piedi nell'acqua
export function profondita(x: number, y: number): number {
  const e = insediamentoVicino(x, y), p = profonditaNaturale(x, y), c = canale(e, x, y);
  if (c <= 0) return p;
  // Su ponti, passerelle e piazze si resta all'asciutto
  const via = Math.max(nelSentiero(e, x, y), stradaQui(x, y).d);
  return Math.max(p, via > 0 ? -0.04 : Math.min(c, -via * 0.4));
}

// Profondità dell'acqua di mare, fiumi e secche, senza i canali scavati nelle città
export function profonditaNaturale(x: number, y: number): number {
  let p = (0.5 - terraferma(x, y)) * 2;
  const secca = dentroLinea(SECCHE, x, y);
  if (secca.q > -1) p = Math.min(p, 0.1 - secca.q * 0.3 + Math.max(0, -secca.q) * 1.2);
  const fiume = dentroLinea(FIUMI, x, y);
  if (fiume.q > -1.5) {
    // I fiumi grandi sono profondi al centro, tranne nei guadi
    const guado = fiume.l < 3 || macchie(x, y, 22, 209) > 0.46;
    p = Math.max(p, Math.min(guado ? 0.17 : 0.6, fiume.q * (fiume.q > 0 ? 0.8 : 0.35)));
  }
  // Le piazze restano sempre all'asciutto: coste e fiumi si fermano al loro bordo
  const e = insediamentoVicino(x, y);
  if (e) p = Math.min(p, -0.25 + Math.max(0, -nellaPiazza(e, x, y) - 0.6) * 0.3);
  return p;
}

// Trova l'insediamento più vicino a un punto, se le sue case o i suoi sentieri possono arrivarci
export function insediamentoVicino(x: number, y: number): Insediamento | null {
  let migliore: Insediamento | null = null, d = VICINO;
  for (const e of vicini(PIAZZE, x, y) ?? []) {
    const q = Math.max(Math.abs(e.x - x), Math.abs(e.y - y));
    if (q < d) { d = q; migliore = e; }
  }
  return migliore;
}

// Quanto un punto è dentro la piazza: positivo dentro, negativo fuori
export function nellaPiazza(e: Insediamento | null, x: number, y: number): number {
  return e ? e.raggio - Math.max(Math.abs(x - e.x), Math.abs(y - e.y)) : -9;
}

// Quanto un punto è dentro i sentieri che partono da una piazza: positivo dentro, negativo fuori
export function nelSentiero(e: Insediamento | null, x: number, y: number): number {
  if (!e) return -9;
  const dx = x - e.x, dy = y - e.y, seme = (e.x * 7 + e.y * 13) % 6, lungo = e.raggio * 2.6;
  // I sentieri si stringono fino a sparire nella natura
  const largo = (d: number) => e.raggio * 0.28 - Math.max(0, d - lungo) * 0.16;
  const orizzontale = largo(Math.abs(dx)) - Math.abs(dy - Math.sin(dx * 0.42 + seme) * Math.min(2.2, Math.max(0, Math.abs(dx) - e.raggio) * 0.5));
  const verticale = largo(Math.abs(dy)) - Math.abs(dx - Math.sin(dy * 0.38 + seme) * Math.min(2.4, Math.max(0, Math.abs(dy) - e.raggio) * 0.5));
  return Math.max(orizzontale, verticale, passerella(e, x, y));
}

// Strada in un punto: d è positivo sulla carreggiata (in caselle dal bordo), l la sua mezza larghezza, dx e dy il verso
export function stradaQui(x: number, y: number): { d: number; l: number; dx: number; dy: number } {
  const { q, l, t } = dentroLinea(STRADE, x, y);
  if (!t) return { d: -9, l: 0, dx: 1, dy: 0 };
  const lungo = Math.hypot(t.x1 - t.x0, t.y1 - t.y0) || 1;
  return { d: q * l, l, dx: (t.x1 - t.x0) / lungo, dy: (t.y1 - t.y0) / lungo };
}

// Distanza dal bordo della strada più vicina, in caselle: 0 sulla carreggiata, infinita se non ce n'è una nei dintorni
export function lontanoDallaStrada(x: number, y: number): number {
  const { d, l } = stradaQui(x, y);
  return l ? Math.max(0, -d) : Infinity;
}

// Distanza dalla riva del fiume più vicino, in caselle: 0 nell'acqua, infinita se non ce n'è uno nei dintorni
export function lontanoDalFiume(x: number, y: number): number {
  const { q, l } = dentroLinea(FIUMI, x, y);
  return l ? Math.max(0, -q * l) : Infinity;
}

// Quanto un punto è dentro una strada: positivo sulla carreggiata, negativo fuori
export function nellaStrada(x: number, y: number): number {
  return stradaQui(x, y).d;
}

// ── Ponti riparati dal giocatore: diventano strade a tutti gli effetti ──

const LARGO_PONTE = 1.5;                 // mezza larghezza di un ponte riparato, in caselle
const riparati: Tratto[] = [];
export const statoPonti = { versione: 0, x: 0, y: 0 }; // cambia a ogni ponte aggiunto o tolto: chi ha disegnato il suolo sa che deve rifarlo

// Aggiunge un ponte tra due punti del mondo, in caselle
export function apriPonte(a: { x: number; y: number }, b: { x: number; y: number }) {
  const p = sulTracciato(a.x, a.y), q = sulTracciato(b.x, b.y), t: Tratto = { x0: p.x, y0: p.y, x1: q.x, y1: q.y, l: LARGO_PONTE };
  riparati.push(t);
  statoPonti.x = (a.x + b.x) / 2; statoPonti.y = (a.y + b.y) / 2;
  archivia(STRADE, t, Math.min(t.x0, t.x1) - 24, Math.min(t.y0, t.y1) - 24, Math.max(t.x0, t.x1) + 24, Math.max(t.y0, t.y1) + 24);
  statoPonti.versione++;
}

// Toglie i ponti riparati: serve quando si cambia personaggio
export function chiudiPonti() {
  if (!riparati.length) return;
  for (const [k, v] of STRADE) if (v.some((t) => riparati.includes(t))) STRADE.set(k, v.filter((t) => !riparati.includes(t)));
  riparati.length = 0;
  statoPonti.versione++;
}
