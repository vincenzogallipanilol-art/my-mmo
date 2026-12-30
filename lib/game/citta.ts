// ─────────────────────────────────────────────────────────────
// CITTÀ — la pianta di villaggi, città e capitali: case attorno alla piazza, mura, castelli, templi e mercati
// Nasce dai dati veri di ogni insediamento ed è sempre uguale. Provvisoria, finché la mappa di Azgaar non è completa
// ─────────────────────────────────────────────────────────────

import { regioneAlPunto } from "../data/alyseum";
import type { Tipo } from "./figure";
import { caso, macchie } from "./natura";
import { BIOMI, UNITA, insediamentoVicino, nelSentiero, nellaPiazza, profondita, sfuma, stradaQui, type Insediamento } from "./rilievo";

// Cosa sta in piedi in città: c e r sono la casella in basso a sinistra, largo e fondo le caselle occupate
export type Edificio = { tipo: Tipo; variante: number; c: number; r: number; largo: number; fondo: number };
export type Citta = { edifici: Edificio[]; occupate: Map<number, number>; stile: number };

const RAGGI_CASE = [11, 16, 23];      // caselle dal centro fino alle ultime case: villaggio, città, capitale
const QUANTE_CASE = [10, 26, 54];
const LATO = 60;                      // lato della griglia su cui si progetta un insediamento
const MURA = 1, CITTADELLA = 2, TEMPIO = 8, MERCATO = 16;

// Popoli con uno stile proprio; gli altri costruiscono secondo il clima
const STILE_REGIONE: { [nome: string]: number } = { "Iron-Bastion": 1, Luminalis: 2, "Helion-Oasis": 3, "Karak-Zul": 4, Eclissia: 4 };
const STILE_BIOMA = [0, 3, 4, 5, 0, 5, 0, 5, 0, 4, 4, 4, 5, 3];

// Sceglie lo stile delle case: prima il popolo, poi il territorio
function stileDi(e: Insediamento): number {
  const regione = regioneAlPunto(e.x / UNITA, e.y / UNITA)?.nome, pesi = new Float32Array(BIOMI);
  if (regione && regione in STILE_REGIONE) return STILE_REGIONE[regione];
  sfuma(e.x, e.y, pesi);
  return STILE_BIOMA[pesi.indexOf(Math.max(...pesi))];
}

// Quanto un punto è dentro l'abitato: positivo tra le case, negativo fuori
export function nellAbitato(e: Insediamento | null, x: number, y: number): number {
  return e ? RAGGI_CASE[e.grandezza] + 1 - Math.hypot(x - e.x, y - e.y) + (macchie(x, y, 9, 221) - 0.5) * 5 : -99;
}

// Progetta un insediamento
function progetta(e: Insediamento): Citta {
  const a = caso(e.x * 31 + e.y * 17), stile = stileDi(e), R = RAGGI_CASE[e.grandezza], C0 = e.x - LATO / 2, R0 = e.y - LATO / 2;
  const edifici: Edificio[] = [], occupate = new Map<number, number>(), vie = new Uint8Array(LATO * LATO); // vie: 0 libera, 1 strada o piazza, 2 non costruibile
  for (let r = 0; r < LATO; r++) for (let c = 0; c < LATO; c++) {
    const x = C0 + c + 0.5, y = R0 + r + 0.5;
    if (Math.max(Math.abs(x - e.x), Math.abs(y - e.y)) > R + 4) { vie[r * LATO + c] = 2; continue; }
    if (nellaPiazza(e, x, y) > -1 || nelSentiero(e, x, y) > -0.4 || stradaQui(x, y).d > -0.4) vie[r * LATO + c] = 1;
    else if (profondita(x, y) > -0.12 || insediamentoVicino(x, y) !== e) vie[r * LATO + c] = 2;
  }

  // Dice se un rettangolo è tutto libero; "margine" sono le caselle vuote da lasciare attorno
  const libero = (c: number, r: number, largo: number, fondo: number, margine: number) => {
    for (let j = r - fondo + 1 - margine; j <= r + margine; j++) for (let i = c - margine; i < c + largo + margine; i++) {
      if (i < 0 || j < 0 || i >= LATO || j >= LATO || occupate.has(j * LATO + i)) return false;
      const dentro = i >= c && i < c + largo && j > r - fondo && j <= r;
      if (dentro && vie[j * LATO + i]) return false;
    }
    return true;
  };

  // Dice se in un rettangolo non c'è ancora nulla di costruito
  const sgombra = (c: number, r: number, largo: number, alto: number) => {
    for (let j = r; j < r + alto; j++) for (let i = c; i < c + largo; i++) if (occupate.get(j * LATO + i) === 1) return false;
    return true;
  };

  // Aggiunge un edificio e occupa le sue caselle; valore 1 muro pieno, 4 ostacolo sottile
  const metti = (tipo: Tipo, variante: number, c: number, r: number, largo: number, fondo: number, valore = 1) => {
    for (let j = r - fondo + 1; j <= r; j++) for (let i = c; i < c + largo; i++) occupate.set(j * LATO + i, valore);
    edifici.push({ tipo, variante, c: C0 + c, r: R0 + r, largo, fondo });
  };

  // Cerca il posto libero più vicino a un punto e ci mette un edificio importante
  const cerca = (tipo: Tipo, variante: number, x: number, y: number, largo: number, fondo: number) => {
    let meglio: [number, number] | null = null, d = R * 0.8;
    for (let r = 4; r < LATO - 4; r++) for (let c = 4; c < LATO - largo - 4; c++) {
      const q = Math.hypot(c + largo / 2 - x, r - y);
      if (q < d && libero(c, r, largo, fondo, 1)) { d = q; meglio = [c, r]; }
    }
    if (meglio) metti(tipo, variante, meglio[0], meglio[1], largo, fondo);
  };

  const M = LATO / 2, lato = a() < 0.5 ? -1 : 1, piazza = Math.ceil(e.raggio);

  const conMura = e.grandezza > 0 && (e.grandezza === 2 || stile === 1 || (e.tratti & MURA) > 0);
  // Mura attorno a capitali, fortezze e città che le hanno sulla mappa; si aprono dove passano le strade
  if (conMura) {
    const K = R + 2, nord = M - K, sud = M + K, ovest = M - K, est = M + K;
    // Una porta al centro di ogni lato, oltre a quelle delle strade
    for (let q = -1; q <= 1; q++) for (const k of [nord * LATO + M + q, sud * LATO + M + q, (M + q) * LATO + ovest, (M + q) * LATO + est]) if (vie[k] !== 2) vie[k] = 1;
    const muro = (c: number, r: number, diLato: boolean) => { if (!vie[r * LATO + c]) metti("mura", stile + (diLato ? 6 : 0), c, r, 1, 1); };
    // Una torre a ogni angolo e ai lati di ogni porta
    const torri = new Set<number>();
    const angolo = (c: number, r: number) => torri.add(r * LATO + c);
    for (const r of [nord, sud]) for (const c of [ovest, est]) angolo(c, r);
    const via = (c: number, r: number) => vie[r * LATO + c] === 1;
    for (let q = -K + 2; q < K - 1; q++) for (const f of [nord, sud]) {
      if (!via(M + q, f) && (via(M + q + 1, f) || via(M + q - 1, f))) angolo(M + q, f);
      if (!via(f, M + q) && (via(f, M + q + 1) || via(f, M + q - 1))) angolo(f, M + q);
    }
    for (const k of torri) { const c = k % LATO, r = Math.floor(k / LATO); if (vie[k] !== 2) metti("torre", stile, c, r, 1, 1); }
    for (let q = -K; q <= K; q++) {
      for (const r of [nord, sud]) if (!torri.has(r * LATO + M + q)) muro(M + q, r, false);
      for (const c of [ovest, est]) if (Math.abs(q) < K && !torri.has((M + q) * LATO + c)) muro(c, M + q, true);
    }
  }

  // Castello, tempio, pozzo e mercato
  if (e.grandezza === 2 || (e.tratti & CITTADELLA && e.grandezza)) cerca("castello", stile, M + lato * (piazza + 6), M - piazza - 3, 8, 3);
  if (e.grandezza === 2 || e.tratti & TEMPIO) cerca("tempio", stile, M - lato * (piazza + 5), M - piazza - 2, 5, 2);
  metti("pozzo", 0, M - 1, M - 2, 2, 1);
  if (e.grandezza || e.tratti & MERCATO) {
    const y = piazza - 1;
    for (const [i, c, r] of [[0, -piazza, -1], [1, piazza - 2, -1], ...(e.grandezza === 2 ? [[2, -piazza, y], [0, piazza - 2, y]] : [])]) metti("bancarella", i, M + c, M + r, 2, 1);
  }
  for (const c of [-piazza - 1, piazza]) for (const r of [-piazza - 1, piazza]) if (!occupate.has((M + r) * LATO + M + c)) metti("arredo", 3, M + c, M + r, 1, 1, 4);

  // Case: si riempie dal centro verso fuori, lasciando davanti e dietro lo spazio per passare
  const posti: { c: number; r: number; d: number }[] = [];
  for (let r = M - R; r <= M + R; r++) for (let c = M - R; c < M + R - 3; c++) {
    const x = c + 2 - M, y = r - 1 - M, d = conMura ? Math.max(Math.abs(x), Math.abs(y)) : Math.hypot(x, y);
    if (d < R - (conMura ? 1 : 0.5)) posti.push({ c, r, d: d + a() * 4 });
  }
  posti.sort((p, q) => p.d - q.d);
  let case_ = 0;
  for (const p of posti) {
    if (case_ >= QUANTE_CASE[e.grandezza]) break;
    const largo = a() < 0.25 + e.grandezza * 0.12 ? 5 : 4;
    if (!libero(p.c, p.r, largo, 2, 1) || !sgombra(p.c, p.r - 5, largo, 4) || !sgombra(p.c, p.r + 1, largo, 3)) continue;
    metti("casa", stile * 4 + (largo === 5 ? 2 : 0) + (a() < 0.7 ? 0 : 1), p.c, p.r, largo, 2);
    case_++;
    // Botti, casse o un covone accanto alla casa
    if (a() < 0.4 && libero(p.c + largo, p.r, 1, 1, 0)) metti("arredo", e.grandezza ? Math.floor(a() * 2) : Math.floor(a() * 3), p.c + largo, p.r, 1, 1);
  }

  // Lampioni e cartelli lungo le strade che escono
  for (let r = M - R; r <= M + R; r++) for (let c = M - R; c <= M + R; c++) {
    const x = C0 + c + 0.5, y = R0 + r + 0.5, d = Math.hypot(c - M, r - M);
    if (vie[r * LATO + c] || occupate.has(r * LATO + c) || (c + r * 2) % 7) continue;
    const bordo = Math.max(stradaQui(x, y).d, nelSentiero(e, x, y));
    if (bordo > -1.4 && libero(c, r, 1, 1, 0) && a() < 0.55) metti("arredo", d > R - 3 ? 4 : 3, c, r, 1, 1, 4);
  }
  return { edifici, occupate, stile };
}

const pronte = new Map<Insediamento, Citta>();

// Restituisce la pianta di un insediamento, progettata la prima volta
export function citta(e: Insediamento): Citta {
  let q = pronte.get(e);
  if (!q) { q = progetta(e); pronte.set(e, q); }
  return q;
}

// Legge cosa c'è in una casella dell'abitato: 0 libera, 1 ostacolo pieno, 4 ostacolo sottile
export function occupataInCitta(e: Insediamento, c: number, r: number): number {
  const i = c - e.x + LATO / 2, j = r - e.y + LATO / 2;
  return i < 0 || j < 0 || i >= LATO || j >= LATO ? 0 : citta(e).occupate.get(j * LATO + i) ?? 0;
}
