// ─────────────────────────────────────────────────────────────
// MONDO — un'unica mappa grande quanto Alyseum, creata a zone mentre si cammina
// Lo stesso punto è sempre uguale: natura, ostacoli e nemici nascono dalla posizione, non dal caso
// ─────────────────────────────────────────────────────────────

import { EVENTI_PIANURA } from "../data/scoperte";
import { ALYSEUM, TERRE_SELVAGGE, luoghiVisibili, regioneAlPunto, regionePerNome } from "../data/alyseum";
import { altezza, innevato, rupe } from "./altezze";
import { citta, nellAbitato, occupataInCitta } from "./citta";
import { apriDiario, segnaNelDiario } from "./diario";
import type { Tipo } from "./figure";
import { caso, macchie } from "./natura";
import { BASSO, BIOMI, INSEDIAMENTI, UNITA, insediamentoVicino, apriPonte, lontanoDallaStrada, nelSentiero, nellaPiazza, profondita, sfuma, stradaQui, type Insediamento } from "./rilievo";
import { quantoBosco, raccolteTra } from "./raccolta";
import { rinfrescaSotterraneo, sotterraneo, zonaSotto } from "./sotterraneo";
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
export type Natura = { alberi: number[]; rado: number; fitto: number; soglia: number; ostacoli: Voce[]; bassi: Voce[] };

const SOTTOBOSCO: Voce[] = [["tronco", [0, 1, 2], 0.012], ["masso", [0, 1, 2], 0.01], ["roccia", [0, 1, 3], 0.018], ["cespuglio", [0, 1, 2, 3, 4], 0.04], ["ceppo", [0], 0.006]];
const PRATO: Voce[] = [["erba", [0, 1, 2], 0.3], ["fiori", [0, 1, 2], 0.1], ["felce", [0, 1, 2], 0.05], ["sassi", [0, 1], 0.03], ["funghi", [0], 0.012]];

// Cosa cresce in ogni bioma: alberi radi e a boschetti, ostacoli e piante basse
export const NATURA: Natura[] = [
  { alberi: [0], rado: 0, fitto: 0, soglia: 1, ostacoli: [], bassi: [] },
  // 1 Deserto caldo: sabbia rossa, rocce, qualche cactus e pochissimo altro
  { alberi: [8], rado: 0.0012, fitto: 0, soglia: 1, ostacoli: [["cactus", [0, 1, 2], 0.01], ["roccia", [4, 5], 0.012], ["masso", [3], 0.006]], bassi: [["sassi", [2], 0.035], ["erba", [3, 4], 0.014]] },
  // 2 Deserto freddo: steppa pallida, sassi e arbusti secchi
  { alberi: [8], rado: 0.003, fitto: 0.02, soglia: 0.7, ostacoli: [["roccia", [0, 3], 0.018], ["masso", [2], 0.008], ["cespuglio", [5], 0.012]], bassi: [["erba", [3, 4], 0.13], ["sassi", [0], 0.05]] },
  // 3 Savana: acacie sparse ed erba gialla
  { alberi: [11, 12], rado: 0.01, fitto: 0.035, soglia: 0.66, ostacoli: [["roccia", [2], 0.01], ["cespuglio", [5, 3], 0.02]], bassi: [["erba", [3, 4, 5], 0.42], ["sassi", [1], 0.03]] },
  // 4 Piano erboso: prati aperti con boschetti
  { alberi: [0, 1, 2, 6, 0, 2, 7], rado: 0.01, fitto: 0.16, soglia: 0.66, ostacoli: SOTTOBOSCO, bassi: PRATO },
  // 5 Foresta tropicale: palme e chiome chiare
  { alberi: [9, 10, 6, 15, 2], rado: 0.05, fitto: 0.19, soglia: 0.55, ostacoli: [["cespuglio", [0, 3, 6], 0.05], ["roccia", [1, 2], 0.012], ["tronco", [1, 2], 0.01]], bassi: [["felce", [0, 2, 3], 0.15], ["erba", [0, 1], 0.26], ["fiori", [1], 0.07]] },
  // 6 Foreste umide: querce fitte
  { alberi: [0, 1, 2, 3, 0, 1], rado: 0.05, fitto: 0.22, soglia: 0.5, ostacoli: SOTTOBOSCO, bassi: PRATO },
  // 7 Foresta pluviale: giungla scura e intricata
  { alberi: [15, 16, 9, 15, 16], rado: 0.09, fitto: 0.24, soglia: 0.48, ostacoli: [["cespuglio", [6, 1, 6], 0.07], ["tronco", [1, 2], 0.014], ["roccia", [1], 0.01]], bassi: [["felce", [3, 1], 0.26], ["erba", [0, 1], 0.24], ["fiori", [2], 0.05], ["funghi", [0], 0.02]] },
  // 8 Foresta temperata: querce scure e abeti
  { alberi: [1, 3, 4, 5, 1], rado: 0.07, fitto: 0.23, soglia: 0.5, ostacoli: SOTTOBOSCO, bassi: [["felce", [0, 1], 0.17], ["erba", [0, 1], 0.24], ["funghi", [0], 0.03], ["sassi", [0], 0.03]] },
  // 9 Boschi fitti: taiga di abeti
  { alberi: [4, 5, 4, 5, 8], rado: 0.09, fitto: 0.25, soglia: 0.48, ostacoli: [["roccia", [0, 1, 3], 0.022], ["masso", [0, 2], 0.01], ["tronco", [0, 1], 0.012], ["ceppo", [0], 0.01]], bassi: [["erba", [0, 1], 0.16], ["felce", [1], 0.08], ["funghi", [0], 0.03], ["sassi", [0], 0.04]] },
  // 10 Tundra: brulla, sassi e rari abeti
  { alberi: [4, 5, 8], rado: 0.006, fitto: 0.045, soglia: 0.68, ostacoli: [["roccia", [0, 2, 3], 0.028], ["masso", [1, 2], 0.012], ["cespuglio", [5], 0.014]], bassi: [["erba", [3, 5], 0.24], ["sassi", [0, 1], 0.07], ["fiori", [0], 0.02]] },
  // 11 Ghiaccio: neve, abeti innevati e blocchi di ghiaccio
  { alberi: [13, 14, 13, 14, 8], rado: 0.014, fitto: 0.12, soglia: 0.62, ostacoli: [["roccia", [6, 0], 0.02], ["masso", [4], 0.008], ["cespuglio", [7], 0.012]], bassi: [["sassi", [3], 0.045], ["erba", [3], 0.025]] },
  // 12 Palude: canne, alberi morti e acquitrini
  { alberi: [8, 3, 8, 16], rado: 0.03, fitto: 0.1, soglia: 0.58, ostacoli: [["tronco", [1, 2], 0.022], ["cespuglio", [1, 6], 0.03]], bassi: [["canne", [0, 1], 0.24], ["erba", [5, 0], 0.26], ["felce", [1, 3], 0.1], ["funghi", [0], 0.03]] },
  // 13 Savana di Helion-Oasis: terra rossa e secca, appena più viva del deserto
  { alberi: [8, 12], rado: 0.0035, fitto: 0.008, soglia: 0.72, ostacoli: [["cactus", [0, 1, 2], 0.008], ["roccia", [4, 5], 0.014], ["cespuglio", [5], 0.01], ["masso", [3], 0.005]], bassi: [["erba", [3, 4], 0.085], ["sassi", [2], 0.04]] },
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
  const attorno = [C0 - RADURA - 1, R0 - RADURA - 1, C0 + ZONA + RADURA + 1, R0 + ZONA + RADURA + 1] as const, scoperte = [...scoperteTra(...attorno), ...raccolteTra(...attorno)];
  for (const s of scoperte) for (let r = Math.floor(s.y) - RADURA; r <= s.y + RADURA; r++) for (let c = Math.floor(s.x) - RADURA; c <= s.x + RADURA; c++) {
    if (c < C0 || r < R0 || c >= C0 + ZONA || r >= R0 + ZONA || Math.hypot(c + 0.5 - s.x, r + 0.5 - s.y) > RADURA) continue;
    if (!sgombro[(r - R0) * ZONA + c - C0]) sgombro[(r - R0) * ZONA + c - C0] = 1;
  }

  // Edifici che poggiano in questa zona
  const dentro = (c: number, r: number) => c >= C0 && c < C0 + ZONA && r >= R0 && r < R0 + ZONA;
  for (const e of abitati) for (const q of citta(e).edifici) if (dentro(Math.floor(q.c + q.largo / 2), q.r)) {
    oggetti.push({ tipo: q.tipo, variante: q.variante, x: Math.round((q.c + q.largo / 2) * CASELLA_PX), y: Math.round((q.r + (q.tipo === "mura" ? 1 : 0.9)) * CASELLA_PX) });
  }

  // Pareti di roccia: non ci si sale e non ci cresce niente
  for (let r = 0; r < ZONA; r++) for (let c = 0; c < ZONA; c++) if (!caselle[r * ZONA + c] && sgombro[r * ZONA + c] < 2 && rupe(C0 + c, R0 + r)) caselle[r * ZONA + c] = 1;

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

  // Seconda passata: alberi e ostacoli dove il terreno è libero
  for (let r = 0; r < ZONA; r++) for (let c = 0; c < ZONA; c++) {
    if (!libera(r, c)) continue;
    const x = C0 + c + 0.5, y = R0 + r + 0.5, n = NATURA[pescaBioma(x, y, a())], h = altezza(x, y), arido = pesi[1] + pesi[13], neve = h > 3 ? innevato(x, y, pesi) : 0;
    // In quota e vicino al deserto gli alberi si diradano; in quota aumentano le rocce
    const bosco = quantoBosco(x, y), spazioAlberi = Math.max(0.03, 1 - Math.max(0, h - 7) * 0.13) * Math.max(0.12, 1 - arido * 1.7);
    let q = a() - (bosco > n.soglia ? n.fitto * MENO_FITTI : n.rado * MENO_RADI) * spazioAlberi;
    if (q < 0) { caselle[r * ZONA + c] = 4; metti("albero", neve > 0.45 && !arido ? [13, 14, 13, 8] : n.alberi, r, c); continue; }
    if (h > 8 && a() < Math.min(0.035, (h - 7) * 0.004)) {
      // In quota massi caduti dalle creste, bianchi dove c'è neve
      const masso = a() < 0.4 && libera(r, c + 1);
      for (let k = 0; k < (masso ? 2 : 1); k++) caselle[r * ZONA + c + k] = masso ? 8 : 6;
      if (masso) metti("masso", arido > 0.5 ? [3] : neve > 0.5 ? [4] : [0, 2], r, c, 2); else metti("roccia", arido > 0.5 ? [4, 5] : neve > 0.5 ? [6, 0] : [0, 3], r, c);
      continue;
    }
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
    if (caselle[i] === 2) { if (a() < (bioma === 12 ? 0.2 : s === 3 ? 0.07 : 0)) metti("canne", [0, 1], r, c, 1, 30); continue; }
    if (s === 2) { if (a() < 0.05) metti("sassi", bioma === 1 || bioma === 13 ? [2] : [0, 1], r, c, 1, 40); continue; }
    // Sulla neve spuntano solo pochi sassi
    if (altezza(C0 + c, R0 + r) > 3 && innevato(C0 + c + 0.5, R0 + r + 0.5, pesi) > 0.4) { if (a() < 0.04) metti("sassi", [3], r, c, 1, 44); continue; }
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
    case "rifugio": {
      sfuma(s.x, s.y, pesi);
      return [["rifugio", innevato(s.x, s.y, pesi) > 0.4 ? 1 : 0, 0, 0, 0], ["arredo", 3, 2.7, 0.3, 4]];
    }
    case "evento": if (s.indice >= EVENTI_PIANURA) return [["frana", (s.indice - EVENTI_PIANURA) * 2 + fatta, 0, 0, 0]]; return [["evento", (s.indice % 4) * 2 + fatta, 0, 0, 0]];
    case "panorama": return [["cerchio", 0, 0, 0, 0]];
    case "cartello": return [["arredo", 4, 0, 0, 0], ["arredo", 3, 1.1, 0.1, 4]];
    case "carovana": return [["carro", s.seme % 2, 0, 0, 0], ["arredo", 1, 2.2, 0.1, 1]];
    case "galleria": return [["galleria", fatta, 0, 0, 0]];
    case "ponte": return fatta ? [["arredo", 3, 0, 0, 0]] : [["pontile", 0, 0, 0, 0]];
    case "attivita": return [["raccolta", s.luogo === "montagna" ? 1 : 0, 0, 0, 0]];
    default: return [];
  }
}

const zone = new Map<number, Zona>();

// Dimentica le zone attorno a un punto, in caselle: verranno rifatte com'è il mondo adesso
export function rifaiZone(x: number, y: number, raggio = 6) {
  for (let r = Math.floor((y - raggio) / ZONA); r <= Math.floor((y + raggio) / ZONA); r++) for (let c = Math.floor((x - raggio) / ZONA); c <= Math.floor((x + raggio) / ZONA); c++) zone.delete(r * 4096 + c);
}

// Dimentica tutte le zone: serve quando cambiano le case del pannello admin
export function dimenticaZone() { zone.clear(); }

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
  rinfrescaSotterraneo();
  if (s.uscita) rifaiZone(s.uscita.x, s.uscita.y);
}

// Restituisce una zona, creandola la prima volta; tiene in memoria solo le ultime usate. Dentro una galleria dà il sotterraneo
export function zona(zc: number, zr: number): Zona {
  const sotto = sotterraneo();
  if (sotto) return zonaSotto(sotto, zc, zr);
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
  if (sotterraneo()) return 0;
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
  if (sotterraneo()) return 1;
  if (stradaQui(x, y).d > -0.2) return SU_STRADA;
  return nelSentiero(insediamentoVicino(x, y), x, y) > 0 ? SU_SENTIERO : 1;
}

const FATICA = 0.42, PASSO_MINIMO = 0.62;       // quanto rallenta la salita e il minimo sotto cui non si scende

// Quanta velocità resta andando in una direzione (dx, dy): in salita si rallenta, in discesa e in piano no
export function passoInSalita(x: number, y: number, dx: number, dy: number): number {
  if (sotterraneo()) return 1;
  return Math.max(PASSO_MINIMO, 1 - Math.max(0, altezza(x + dx * 0.6, y + dy * 0.6) - altezza(x, y)) / 0.6 * FATICA);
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
