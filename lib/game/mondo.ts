// ─────────────────────────────────────────────────────────────
// MONDO — un'unica mappa grande quanto Alyseum, creata a zone mentre si cammina
// Lo stesso punto è sempre uguale: natura, ostacoli e nemici nascono dalla posizione, non dal caso
// ─────────────────────────────────────────────────────────────

import { ALYSEUM, TERRE_SELVAGGE, luoghiVisibili, regioneAlPunto, regionePerNome } from "../data/alyseum";
import { citta, nellAbitato, occupataInCitta } from "./citta";
import { apriDiario, segnaNelDiario } from "./diario";
import type { Tipo } from "./figure";
import { caso, macchie } from "./natura";
import { BASSO, BIOMI, INSEDIAMENTI, UNITA, insediamentoVicino, apriPonte, lontanoDallaStrada, nelSentiero, nellaPiazza, profondita, quota, sfuma, stradaQui, type Insediamento } from "./rilievo";
import { PESI_RARITA, giaFatta, ripristinaPonti, scoperteTra, type Scoperta } from "./scoperte";

export const TILE_SIZE = 32;
export const CASELLA_PX = 56;                 // pixel disegnati per casella: stessa grana dei personaggi
export const GRANA = CASELLA_PX / TILE_SIZE;  // pixel disegnati per ogni unità del mondo
export const ZONA = 16;                       // caselle per lato di una zona
const ZONE_IN_MEMORIA = 160;
const MARE = 0.7;                             // profondità che hanno solo il mare e i laghi, non i fiumi
const STRADA_SICURA = 11;                     // caselle da una strada entro cui non nascono nemici
const RADURA = 3;                             // caselle lasciate libere attorno a una scoperta
const NEMICI_PER_ZONA = 0.1;                  // probabilità che una zona abbia un nemico: 75% in meno di prima (0.4)

// Un elemento della mappa: tipo, variante e punto d'appoggio in pixel disegnati
export type Oggetto = { tipo: Tipo; variante: number; x: number; y: number };
export type Tana = { x: number; y: number; tipo: string; acqua: boolean }; // "tipo" è il vagabondo del posto; le altre creature le sceglie fauna.ts
// caselle: 0 libera, 1 ostacolo, 2 acqua bassa, 3 acqua profonda, 4 ostacolo sottile (alberi, pali), 6 basso e sottile (sassi, ceppi), 8 basso (tronchi, massi): sui bassi si sale
export type Zona = { caselle: Uint8Array; oggetti: Oggetto[]; tane: Tana[]; bioma: number };

type Voce = [Tipo, number[], number]; // tipo, varianti, probabilità per casella
export type Natura = { alberi: number[]; rado: number; fitto: number; soglia: number; ostacoli: Voce[]; bassi: Voce[]; monte: number };

const SOTTOBOSCO: Voce[] = [["tronco", [0, 1, 2], 0.012], ["masso", [0, 1, 2], 0.01], ["roccia", [0, 1, 3], 0.018], ["cespuglio", [0, 1, 2, 3, 4], 0.04], ["ceppo", [0], 0.006]];
const PRATO: Voce[] = [["erba", [0, 1, 2], 0.3], ["fiori", [0, 1, 2], 0.1], ["felce", [0, 1, 2], 0.05], ["sassi", [0, 1], 0.03], ["funghi", [0], 0.012]];

// Cosa cresce in ogni bioma: alberi radi e a boschetti, ostacoli e piante basse
export const NATURA: Natura[] = [
  { alberi: [0], rado: 0, fitto: 0, soglia: 1, ostacoli: [], bassi: [], monte: 0 },
  // 1 Deserto caldo: sabbia rossa, rocce, qualche cactus e pochissimo altro
  { alberi: [8], rado: 0.0012, fitto: 0, soglia: 1, ostacoli: [["cactus", [0, 1, 2], 0.01], ["roccia", [4, 5], 0.012], ["masso", [3], 0.006]], bassi: [["sassi", [2], 0.035], ["erba", [3, 4], 0.014]], monte: 2 },
  // 2 Deserto freddo: steppa pallida, sassi e arbusti secchi
  { alberi: [8], rado: 0.003, fitto: 0.02, soglia: 0.7, ostacoli: [["roccia", [0, 3], 0.018], ["masso", [2], 0.008], ["cespuglio", [5], 0.012]], bassi: [["erba", [3, 4], 0.13], ["sassi", [0], 0.05]], monte: 0 },
  // 3 Savana: acacie sparse ed erba gialla
  { alberi: [11, 12], rado: 0.01, fitto: 0.035, soglia: 0.66, ostacoli: [["roccia", [2], 0.01], ["cespuglio", [5, 3], 0.02]], bassi: [["erba", [3, 4, 5], 0.42], ["sassi", [1], 0.03]], monte: 4 },
  // 4 Piano erboso: prati aperti con boschetti
  { alberi: [0, 1, 2, 6, 0, 2, 7], rado: 0.01, fitto: 0.16, soglia: 0.66, ostacoli: SOTTOBOSCO, bassi: PRATO, monte: 0 },
  // 5 Foresta tropicale: palme e chiome chiare
  { alberi: [9, 10, 6, 15, 2], rado: 0.05, fitto: 0.19, soglia: 0.55, ostacoli: [["cespuglio", [0, 3, 6], 0.05], ["roccia", [1, 2], 0.012], ["tronco", [1, 2], 0.01]], bassi: [["felce", [0, 2, 3], 0.15], ["erba", [0, 1], 0.26], ["fiori", [1], 0.07]], monte: 0 },
  // 6 Foreste umide: querce fitte
  { alberi: [0, 1, 2, 3, 0, 1], rado: 0.05, fitto: 0.22, soglia: 0.5, ostacoli: SOTTOBOSCO, bassi: PRATO, monte: 0 },
  // 7 Foresta pluviale: giungla scura e intricata
  { alberi: [15, 16, 9, 15, 16], rado: 0.09, fitto: 0.24, soglia: 0.48, ostacoli: [["cespuglio", [6, 1, 6], 0.07], ["tronco", [1, 2], 0.014], ["roccia", [1], 0.01]], bassi: [["felce", [3, 1], 0.26], ["erba", [0, 1], 0.24], ["fiori", [2], 0.05], ["funghi", [0], 0.02]], monte: 0 },
  // 8 Foresta temperata: querce scure e abeti
  { alberi: [1, 3, 4, 5, 1], rado: 0.07, fitto: 0.23, soglia: 0.5, ostacoli: SOTTOBOSCO, bassi: [["felce", [0, 1], 0.17], ["erba", [0, 1], 0.24], ["funghi", [0], 0.03], ["sassi", [0], 0.03]], monte: 0 },
  // 9 Boschi fitti: taiga di abeti
  { alberi: [4, 5, 4, 5, 8], rado: 0.09, fitto: 0.25, soglia: 0.48, ostacoli: [["roccia", [0, 1, 3], 0.022], ["masso", [0, 2], 0.01], ["tronco", [0, 1], 0.012], ["ceppo", [0], 0.01]], bassi: [["erba", [0, 1], 0.16], ["felce", [1], 0.08], ["funghi", [0], 0.03], ["sassi", [0], 0.04]], monte: 1 },
  // 10 Tundra: brulla, sassi e rari abeti
  { alberi: [4, 5, 8], rado: 0.006, fitto: 0.045, soglia: 0.68, ostacoli: [["roccia", [0, 2, 3], 0.028], ["masso", [1, 2], 0.012], ["cespuglio", [5], 0.014]], bassi: [["erba", [3, 5], 0.24], ["sassi", [0, 1], 0.07], ["fiori", [0], 0.02]], monte: 1 },
  // 11 Ghiaccio: neve, abeti innevati e blocchi di ghiaccio
  { alberi: [13, 14, 13, 14, 8], rado: 0.014, fitto: 0.12, soglia: 0.62, ostacoli: [["roccia", [6, 0], 0.02], ["masso", [4], 0.008], ["cespuglio", [7], 0.012]], bassi: [["sassi", [3], 0.045], ["erba", [3], 0.025]], monte: 3 },
  // 12 Palude: canne, alberi morti e acquitrini
  { alberi: [8, 3, 8, 16], rado: 0.03, fitto: 0.1, soglia: 0.58, ostacoli: [["tronco", [1, 2], 0.022], ["cespuglio", [1, 6], 0.03]], bassi: [["canne", [0, 1], 0.24], ["erba", [5, 0], 0.26], ["felce", [1, 3], 0.1], ["funghi", [0], 0.03]], monte: 0 },
  // 13 Savana di Helion-Oasis: terra rossa e secca, appena più viva del deserto
  { alberi: [8, 12], rado: 0.0035, fitto: 0.008, soglia: 0.72, ostacoli: [["cactus", [0, 1, 2], 0.008], ["roccia", [4, 5], 0.014], ["cespuglio", [5], 0.01], ["masso", [3], 0.005]], bassi: [["erba", [3, 4], 0.085], ["sassi", [2], 0.04]], monte: 2 },
];

// Quanto si diradano alberi e ostacoli rispetto alla tabella, per camminare senza intoppi
const MENO_RADI = 0.5, MENO_FITTI = 0.55, MENO_OSTACOLI = 0.35;
const BASSI: { [t in Tipo]?: number } = { roccia: 6, ceppo: 6, tronco: 8, masso: 8, cactus: 4 }; // valore della casella; i cespugli si attraversano

const pesi = new Float32Array(BIOMI);

// Pesca un bioma secondo i pesi: vicino a un confine le piante dei due territori si mischiano
function pescaBioma(x: number, y: number, tiro: number): number {
  sfuma(x, y, pesi);
  for (let b = 1; b < BIOMI; b++) { tiro -= pesi[b]; if (tiro <= 0) return b; }
  return 4;
}

// ── Montagne ──────────────────────────────────────────────────

const MAGLIA_X = 12, MAGLIA_Y = 6;                 // caselle tra una montagna e l'altra: resta sempre un varco
const TAGLIE = [[8, 3], [8, 3], [6, 2], [4, 2]];   // caselle occupate alla base: due grandi, media, piccola
type Cima = { c: number; r: number; largo: number; fondo: number; variante: number };
const cime = new Map<number, Cima | null>();

// Dice quale montagna sorge in una maglia della griglia; null dove è pianura, c'è una strada, una città o acqua
function cimaIn(i: number, j: number): Cima | null {
  const k = j * 4096 + i;
  let q = cime.get(k);
  if (q !== undefined) return q;
  q = null;
  const a = caso(j * 7919 + i * 13 + 5), x = (i + 0.5 + (j % 2) / 2) * MAGLIA_X + (a() - 0.5) * 4, y = (j + 0.5) * MAGLIA_Y + (a() - 0.5) * 2, alta = quota(x, y);
  // Le vette seguono catene sinuose, con valli larghe in mezzo
  const catena = 1 - Math.abs(macchie(x, y, 46, 222) * 2 - 1) * 2.4, h = alta + catena * 0.24;
  if (alta > 0.32 && catena > 0.55 - alta * 0.9 && a() < 0.3 + h) {
    const taglia = h > 0.64 && a() < 0.8 ? Math.floor(a() * 2) : h > 0.54 && a() < 0.75 ? 2 : 3, [largo, fondo] = TAGLIE[taglia], c = Math.round(x - largo / 2), r = Math.round(y);
    let libera = true;
    for (let v = r - fondo - 1; v <= r + 2 && libera; v++) for (let u = c - 2; u <= c + largo + 1; u += 2) {
      const e = insediamentoVicino(u, v);
      if (stradaQui(u, v).d > -0.8 || profondita(u, v) > -0.1 || nellAbitato(e, u, v) > -5 || nelSentiero(e, u, v) > -0.8) { libera = false; break; }
    }
    // Le scoperte restano visibili e raggiungibili
    if (libera && scoperteTra(c - RADURA, r - fondo - RADURA, c + largo + RADURA, r + RADURA + 1).length) libera = false;
    if (libera) {
      sfuma(x, y, pesi);
      const neve = pesi[11] + (pesi[9] + pesi[10]) * 0.55 * h, rosso = pesi[1] + pesi[13], bruno = pesi[2] + pesi[3] + pesi[5] + pesi[12];
      q = { c, r, largo, fondo, variante: (rosso > 0.5 ? 8 : neve > 0.4 ? 4 : bruno > 0.5 ? 12 : 0) + taglia };
    }
  }
  if (cime.size > 4000) cime.clear();
  cime.set(k, q);
  return q;
}

// Crea una zona di 16x16 caselle con ostacoli, piante e tane dei nemici
function creaZona(zc: number, zr: number): Zona {
  const a = caso(zr * 4099 + zc + 17), caselle = new Uint8Array(ZONA * ZONA), oggetti: Oggetto[] = [], tane: Tana[] = [];
  const C0 = zc * ZONA, R0 = zr * ZONA;
  const libera = (r: number, c: number) => c < ZONA && caselle[r * ZONA + c] === 0 && sgombro[r * ZONA + c] === 0;
  const sgombro = new Uint8Array(ZONA * ZONA); // 1 margine di strade e rive, 2 strada, 3 abitato

  // Aggiunge un elemento appoggiato al fondo della casella; "largo" sono le caselle che occupa
  const metti = (tipo: Tipo, varianti: number[], r: number, c: number, largo = 1, mosso = 10) =>
    oggetti.push({ tipo, variante: varianti[Math.floor(a() * varianti.length)], x: Math.round((C0 + c + largo / 2) * CASELLA_PX + (a() - 0.5) * mosso), y: Math.round((R0 + r + 0.8) * CASELLA_PX + (a() - 0.5) * mosso) });

  // Prima passata: acqua, ponti, strade, abitati
  const abitati = new Set<Insediamento>();
  for (let r = 0; r < ZONA; r++) for (let c = 0; c < ZONA; c++) {
    const x = C0 + c + 0.5, y = R0 + r + 0.5, i = r * ZONA + c, p = profondita(x, y), strada = stradaQui(x, y).d;
    if (p > 0 && strada < 0.1) caselle[i] = p > BASSO ? 3 : 2; // sui ponti si cammina all'asciutto
    const e = insediamentoVicino(x, y), s = Math.max(strada, nelSentiero(e, x, y));
    sgombro[i] = nellaPiazza(e, x, y) > -0.8 || nellAbitato(e, x, y) > 0 ? 3 : s > 0 ? 2 : s > -1.6 || p > -0.1 || nellAbitato(e, x, y) > -6 ? 1 : 0;
    if (e) {
      abitati.add(e);
      const q = occupataInCitta(e, C0 + c, R0 + r);
      if (q) { caselle[i] = q; sgombro[i] = 3; }
    }
  }

  // Radura attorno alle scoperte: niente alberi né sassi, così si vedono e ci si arriva
  const scoperte = scoperteTra(C0 - RADURA - 1, R0 - RADURA - 1, C0 + ZONA + RADURA + 1, R0 + ZONA + RADURA + 1);
  for (const s of scoperte) for (let r = Math.floor(s.y) - RADURA; r <= s.y + RADURA; r++) for (let c = Math.floor(s.x) - RADURA; c <= s.x + RADURA; c++) {
    if (c < C0 || r < R0 || c >= C0 + ZONA || r >= R0 + ZONA || Math.hypot(c + 0.5 - s.x, r + 0.5 - s.y) > RADURA) continue;
    if (!sgombro[(r - R0) * ZONA + c - C0]) sgombro[(r - R0) * ZONA + c - C0] = 1;
  }

  // Edifici che poggiano in questa zona
  const dentro = (c: number, r: number) => c >= C0 && c < C0 + ZONA && r >= R0 && r < R0 + ZONA;
  for (const e of abitati) for (const q of citta(e).edifici) if (dentro(Math.floor(q.c + q.largo / 2), q.r)) {
    oggetti.push({ tipo: q.tipo, variante: q.variante, x: Math.round((q.c + q.largo / 2) * CASELLA_PX), y: Math.round((q.r + (q.tipo === "mura" ? 1 : 0.9)) * CASELLA_PX) });
  }

  // Montagne: occupano le caselle anche nelle zone accanto
  for (let j = Math.floor(R0 / MAGLIA_Y) - 1; j <= Math.floor((R0 + ZONA) / MAGLIA_Y) + 1; j++) for (let i = Math.floor(C0 / MAGLIA_X) - 1; i <= Math.floor((C0 + ZONA) / MAGLIA_X) + 1; i++) {
    const m = cimaIn(i, j);
    if (!m) continue;
    for (let r = m.r - m.fondo + 1; r <= m.r; r++) for (let c = m.c; c < m.c + m.largo; c++) if (dentro(c, r)) caselle[(r - R0) * ZONA + c - C0] = 1;
    if (dentro(Math.floor(m.c + m.largo / 2), m.r)) oggetti.push({ tipo: "cima", variante: m.variante, x: Math.round((m.c + m.largo / 2) * CASELLA_PX), y: Math.round((m.r + 1.1) * CASELLA_PX) });
  }

  // Scoperte: la figura cambia quando sono già state sfruttate
  for (const s of scoperte) {
    for (const [tipo, variante, dx, dy, valore] of figureDi(s)) {
      const x = s.x + dx, y = s.y + dy;
      if (!dentro(Math.floor(x), Math.floor(y))) continue;
      if (valore) caselle[(Math.floor(y) - R0) * ZONA + Math.floor(x) - C0] = valore;
      oggetti.push({ tipo, variante, x: Math.round(x * CASELLA_PX), y: Math.round(y * CASELLA_PX) });
    }
    if (s.valore) for (let r = s.r - s.fondo + 1; r <= s.r; r++) for (let c = s.c; c < s.c + s.largo; c++) if (dentro(c, r)) caselle[(r - R0) * ZONA + c - C0] = s.valore;
  }

  // Seconda passata: colline, alberi e ostacoli dove il terreno è libero
  const monteX = caso(zr * 911 + zc);
  for (let r = 0; r < ZONA; r++) for (let c = 0; c < ZONA; c++) {
    if (!libera(r, c)) continue;
    const x = C0 + c + 0.5, y = R0 + r + 0.5, n = NATURA[pescaBioma(x, y, a())], h = quota(x, y), arido = pesi[1] + pesi[13];
    // Colline rocciose: poche, dove il terreno comincia a salire
    if (h > 0.3 && r > 1 && c < ZONA - 3 && monteX() < (h - 0.26) * 0.02) {
      let spazio = true;
      for (let j = -1; j < 1; j++) for (let k = -1; k < 5; k++) if (c + k >= 0 && c + k < ZONA && !libera(r + j, c + k)) spazio = false;
      if (spazio) {
        for (let j = -1; j < 1; j++) for (let k = 0; k < 4; k++) caselle[(r + j) * ZONA + c + k] = 1;
        metti("monte", [n.monte], r, c, 4);
        continue;
      }
    }
    // In quota e vicino al deserto gli alberi si diradano; in quota aumentano le rocce
    const bosco = macchie(x, y, 6, 12) * 0.7 + macchie(x, y, 19, 13) * 0.3, spazioAlberi = Math.max(0, 1 - Math.max(0, h - 0.4) * 1.8) * Math.max(0.12, 1 - arido * 1.7);
    let q = a() - (bosco > n.soglia ? n.fitto * MENO_FITTI : n.rado * MENO_RADI) * spazioAlberi;
    if (q < 0) { caselle[r * ZONA + c] = 4; metti("albero", n.alberi, r, c); continue; }
    if (h > 0.45 && a() < (h - 0.4) * 0.05) { caselle[r * ZONA + c] = 6; metti("roccia", n.monte === 2 ? [4, 5] : [0, 3], r, c); continue; }
    for (const [tipo, varianti, prob] of n.ostacoli) {
      q -= prob * MENO_OSTACOLI;
      if (q >= 0) continue;
      const largo = tipo === "tronco" || tipo === "masso" ? 2 : 1;
      if (largo === 2 && !libera(r, c + 1)) break;
      if (tipo !== "cespuglio") for (let k = 0; k < largo; k++) caselle[r * ZONA + c + k] = BASSI[tipo] ?? 1;
      metti(tipo, varianti, r, c, largo);
      break;
    }
  }

  // Terza passata: piante basse e sassi, che non bloccano il passo
  for (let r = 0; r < ZONA; r++) for (let c = 0; c < ZONA; c++) {
    const i = r * ZONA + c, s = sgombro[i];
    if (caselle[i] % 2 || caselle[i] > 3) continue;
    // Tra le case resta solo qualche ciuffo
    if (s === 3 && (a() > 0.2 || nellaPiazza(insediamentoVicino(C0 + c + 0.5, R0 + r + 0.5), C0 + c + 0.5, R0 + r + 0.5) > -1)) continue;
    const bioma = pescaBioma(C0 + c + 0.5, R0 + r + 0.5, a());
    if (caselle[i] === 2) { if (bioma === 12 && a() < 0.2) metti("canne", [0, 1], r, c, 1, 30); continue; }
    if (s === 2) { if (a() < 0.05) metti("sassi", bioma === 1 || bioma === 13 ? [2] : [0, 1], r, c, 1, 40); continue; }
    for (const [tipo, varianti, prob] of NATURA[bioma].bassi) if (a() < prob * (0.45 + macchie(C0 + c, R0 + r, 5, 14) * 1.1)) metti(tipo, varianti, r, c, 1, 44);
  }

  // Qualche nemico lontano dalle piazze: draugr nelle terre fredde e nelle paludi, banditi altrove
  sfuma(C0 + ZONA / 2, R0 + ZONA / 2, pesi);
  const bioma = pesi.indexOf(Math.max(...pesi)), freddo = [2, 9, 10, 11, 12].includes(bioma);
  if (a() < NEMICI_PER_ZONA) for (let prova = 0; prova < 6; prova++) {
    const r = Math.floor(a() * ZONA), c = Math.floor(a() * ZONA);
    // Le strade sono sicure: nessuno nasce a portata di chi le percorre
    if (!libera(r, c) || insediamentoVicino(C0 + c, R0 + r) || lontanoDallaStrada(C0 + c, R0 + r) < STRADA_SICURA) continue;
    tane.push({ x: (C0 + c + 0.5) * TILE_SIZE, y: (R0 + r + 0.5) * TILE_SIZE, tipo: freddo ? "draugr" : "bandit", acqua: false });
    break;
  }
  // Nel mare vicino alle coste, tane per le creature d'acqua
  if (a() < NEMICI_PER_ZONA) for (let prova = 0; prova < 6; prova++) {
    const r = Math.floor(a() * ZONA), c = Math.floor(a() * ZONA);
    if (caselle[r * ZONA + c] !== 3 || profondita(C0 + c + 0.5, R0 + r + 0.5) < MARE) continue;
    tane.push({ x: (C0 + c + 0.5) * TILE_SIZE, y: (R0 + r + 0.5) * TILE_SIZE, tipo: "bandit", acqua: true });
    break;
  }

  // Dal più lontano al più vicino, così chi sta davanti copre chi sta dietro
  oggetti.sort((p, q) => p.y - q.y);
  return { caselle, oggetti, tane, bioma };
}

// Dice quali figure compongono una scoperta: tipo, variante, spostamento in caselle e ostacolo
function figureDi(s: Scoperta): [Tipo, number, number, number, number][] {
  const fatta = giaFatta(s) ? 1 : 0;
  switch (s.tipo) {
    case "rovina": {
      // La pietra è quella del territorio
      sfuma(s.x, s.y, pesi);
      return [["rovina", pesi[1] + pesi[13] > 0.5 ? 3 : pesi[2] + pesi[3] + pesi[5] > 0.5 ? 2 : [0, 1, 4, 5][s.seme % 4], 0, 0, 0]];
    }
    case "cassa": return [["cassa", fatta, 0, 0, 0]];
    case "tesoro": return fatta ? [] : [["tesoro", Math.min(PESI_RARITA.length - 1, s.indice), 0, 0, 0]];
    case "evento": return [["evento", (s.indice % 4) * 2 + fatta, 0, 0, 0]];
    case "panorama": return [["cerchio", 0, 0, 0, 0]];
    case "cartello": return [["arredo", 4, 0, 0, 0], ["arredo", 3, 1.1, 0.1, 4]];
    case "carovana": return [["carro", s.seme % 2, 0, 0, 0], ["arredo", 1, 2.2, 0.1, 1]];
    case "galleria": return [["galleria", fatta, 0, 0, 0]];
    case "ponte": return fatta ? [["arredo", 3, 0, 0, 0]] : [["pontile", 0, 0, 0, 0]];
    default: return [];
  }
}

const zone = new Map<number, Zona>();

// Dimentica le zone attorno a un punto, in caselle: verranno rifatte com'è il mondo adesso
export function rifaiZone(x: number, y: number, raggio = 6) {
  for (let r = Math.floor((y - raggio) / ZONA); r <= Math.floor((y + raggio) / ZONA); r++) for (let c = Math.floor((x - raggio) / ZONA); c <= Math.floor((x + raggio) / ZONA); c++) zone.delete(r * 4096 + c);
}

// Prepara il mondo di un personaggio: legge il suo diario e rimette al loro posto ponti, casse e gallerie
export function preparaMondo(idPersonaggio: string) {
  if (!apriDiario(idPersonaggio)) return;
  ripristinaPonti();
  zone.clear();
}

// Segna una scoperta come fatta e aggiorna il mondo attorno; un ponte riparato si può subito attraversare
export function completaScoperta(s: Scoperta) {
  segnaNelDiario(s.id);
  if (s.sponde) { apriPonte(...s.sponde); rifaiZone(s.x, s.y, 40); }
  rifaiZone(s.x, s.y);
  if (s.uscita) rifaiZone(s.uscita.x, s.uscita.y);
}

// Restituisce una zona, creandola la prima volta; tiene in memoria solo le ultime usate
export function zona(zc: number, zr: number): Zona {
  const k = zr * 4096 + zc;
  let z = zone.get(k);
  if (z) { zone.delete(k); zone.set(k, z); return z; }
  z = creaZona(zc, zr);
  zone.set(k, z);
  if (zone.size > ZONE_IN_MEMORIA) zone.delete(zone.keys().next().value!);
  return z;
}

// Dice se la zona è già pronta, senza crearla
export function zonaPronta(zc: number, zr: number): boolean {
  return zone.has(zr * 4096 + zc);
}

// Legge una casella: 0 libera, 1 ostacolo, 2 acqua bassa, 3 acqua profonda, 4 ostacolo sottile
export function casella(c: number, r: number): number {
  const zc = Math.floor(c / ZONA), zr = Math.floor(r / ZONA);
  return zona(zc, zr).caselle[(r - zr * ZONA) * ZONA + c - zc * ZONA];
}

// ── Acqua bassa ───────────────────────────────────────────────

const PIENA = 0.15;                             // profondità a cui l'acqua bassa arriva al ginocchio
const FRENO = 0.45;                             // quanta velocità toglie l'acqua bassa

// Quanto si è immersi in un punto (in caselle): 0 all'asciutto e sui ponti, 1 fino al ginocchio
export function immersione(x: number, y: number): number {
  const p = profondita(x, y);
  return p <= 0 || stradaQui(x, y).d > 0 ? 0 : Math.min(1, p / PIENA);
}

// Quanta velocità resta in un punto (in caselle): 1 all'asciutto e sui ponti, poco più di metà nell'acqua
export function passoInAcqua(x: number, y: number): number {
  return 1 - FRENO * Math.min(1, immersione(x, y) * 2);
}

const SU_STRADA = 1.22, SU_SENTIERO = 1.1;       // quanto si va più veloci su una strada e sui sentieri attorno ai borghi

// Quanto aiuta il terreno in un punto (in caselle): sulle strade e sui sentieri si cammina più in fretta
export function passoInStrada(x: number, y: number): number {
  if (stradaQui(x, y).d > -0.2) return SU_STRADA;
  return nelSentiero(insediamentoVicino(x, y), x, y) > 0 ? SU_SENTIERO : 1;
}

// ── Luoghi ────────────────────────────────────────────────────

const RAGGIO_SPECIALE = 7;                      // unità Azgaar attorno a dungeon, monti e foreste

// Dice in che luogo del gioco si trova un punto (in caselle); null in mare
export function luogoAlPunto(x: number, y: number): string | null {
  const ax = x / UNITA, ay = y / UNITA;
  const speciale = luoghiVisibili().find((l) => Math.hypot(l.x - ax, l.y - ay) < RAGGIO_SPECIALE);
  if (speciale) return speciale.id;
  const regione = regioneAlPunto(ax, ay);
  return regione ? regione.id ?? TERRE_SELVAGGE : null;
}

// Dà la piazza di partenza di un luogo, in caselle: quella principale più vicina al suo centro
export function piazzaDelLuogo(id: string): { x: number; y: number } {
  const l = ALYSEUM.luoghi.find((q) => q.id === id) ?? ALYSEUM.regioni.find((q) => (q.id ?? TERRE_SELVAGGE) === id) ?? regionePerNome("Mythalia")!;
  const x = l.x * UNITA, y = l.y * UNITA, grande = Math.max(...INSEDIAMENTI.map((e) => e.raggio));
  const e = INSEDIAMENTI.filter((q) => q.raggio === grande).reduce((p, q) => (Math.hypot(q.x - x, q.y - y) < Math.hypot(p.x - x, p.y - y) ? q : p));
  return { x: e.x, y: e.y };
}
