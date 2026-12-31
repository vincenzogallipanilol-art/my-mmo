// ─────────────────────────────────────────────────────────────
// CITTÀ — la pianta di villaggi, città e capitali: case attorno alla piazza, mura, castelli, templi e mercati
// Nasce dai dati veri di ogni insediamento ed è sempre uguale. Provvisoria, finché la mappa di Azgaar non è completa
// ─────────────────────────────────────────────────────────────

import { CASE, TIPI_CASA, type Casa } from "../data/Case";
import { SEDI_PER_GRANDEZZA, type SedeCitta } from "../data/attivita";
import { MESTIERI_INSEGNE } from "./edifici";
import type { Tipo } from "./figure";
import { caso, macchie } from "./natura";
import { BASSO, acquaDi, insediamentoVicino, nelSentiero, nellaPiazza, profondita, profonditaNaturale, stradaQui, type Insediamento } from "./rilievo";
import { stileDi } from "./stili";

// Cosa sta in piedi in città: c e r sono la casella in basso a sinistra, largo e fondo le caselle occupate
export type Edificio = { tipo: Tipo; variante: number; c: number; r: number; largo: number; fondo: number; casa?: string; nome?: string }; // casa e nome: solo per gli edifici del pannello admin
export type Posto = { x: number; y: number };
// Un edificio in cui si va a fare qualcosa; "porta" è il punto davanti all'ingresso
export type Sede = { attivita: SedeCitta; c: number; r: number; largo: number; fondo: number; porta: Posto };
// porte: dove montano di guardia i soldati; banchi: dove stanno i mercanti
export type Citta = { edifici: Edificio[]; occupate: Map<number, number>; stile: number; porte: Posto[]; banchi: Posto[]; sedi: Sede[]; vie: Uint8Array };

const RAGGI_CASE = [11, 16, 23];      // caselle dal centro fino alle ultime case: villaggio, città, capitale
const QUANTE_CASE = [10, 26, 54];
const BOTTEGHE = [1, 4, 8];           // case con l'insegna
const LATO = 60;                      // lato della griglia su cui si progetta un insediamento
const MISURE_SEDI: Record<SedeCitta, [number, number]> = { fucina: [7, 2], banca: [5, 2], gilda: [6, 2], arena: [9, 4], bacheca: [2, 1] }; // caselle occupate: larghezza e profondità
const DAVANTI_ALLA_SEDE = 3;          // caselle sgombre davanti a ogni ingresso
const MURA = 1, CITTADELLA = 2, TEMPIO = 8, MERCATO = 16;

// Quanto un punto è dentro l'abitato: positivo tra le case, negativo fuori
export function nellAbitato(e: Insediamento | null, x: number, y: number): number {
  return e ? RAGGI_CASE[e.grandezza] + 1 - Math.hypot(x - e.x, y - e.y) + (macchie(x, y, 9, 221) - 0.5) * 5 : -99;
}

// Progetta un insediamento
function progetta(e: Insediamento): Citta {
  const a = caso(e.x * 31 + e.y * 17), stile = stileDi(e), R = RAGGI_CASE[e.grandezza], C0 = e.x - LATO / 2, R0 = e.y - LATO / 2;
  const porte: Posto[] = [], banchi: Posto[] = [], sedi: Sede[] = [], laguna = acquaDi(e) === 1; // nella laguna si costruisce sull'acqua, a filo delle passerelle
  const edifici: Edificio[] = [], occupate = new Map<number, number>(), vie = new Uint8Array(LATO * LATO); // vie: 0 libera, 1 strada o piazza, 2 non costruibile
  for (let r = 0; r < LATO; r++) for (let c = 0; c < LATO; c++) {
    const x = C0 + c + 0.5, y = R0 + r + 0.5;
    if (Math.max(Math.abs(x - e.x), Math.abs(y - e.y)) > R + 4) { vie[r * LATO + c] = 2; continue; }
    if (nellaPiazza(e, x, y) > -1 || nelSentiero(e, x, y) > (laguna ? 0 : -0.4) || stradaQui(x, y).d > -0.4) vie[r * LATO + c] = 1;
    else if ((laguna ? profonditaNaturale : profondita)(x, y) > -0.12 || insediamentoVicino(x, y) !== e) vie[r * LATO + c] = 2;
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
    const muro = (c: number, r: number, diLato: boolean) => { if (!vie[r * LATO + c]) metti("mura", stile * 2 + (diLato ? 1 : 0), c, r, 1, 1); };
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
    // Guardie appena dentro ogni porta
    for (const [c, r, i, j] of [[M, nord, 0, 2], [M, sud, 0, -2], [ovest, M, 2, 0], [est, M, -2, 0]]) for (const l of [-1, 1]) porte.push({ x: C0 + c + i + (i ? 0 : l * 2) + 0.5, y: R0 + r + j + (j ? 0 : l * 2) + 0.5 });
    for (let q = -K; q <= K; q++) {
      for (const r of [nord, sud]) if (!torri.has(r * LATO + M + q)) muro(M + q, r, false);
      for (const c of [ovest, est]) if (Math.abs(q) < K && !torri.has((M + q) * LATO + c)) muro(c, M + q, true);
    }
  }

  // Castello, tempio, pozzo e mercato
  if (e.grandezza === 2 || (e.tratti & CITTADELLA && e.grandezza)) cerca("castello", stile, M + lato * (piazza + 6), M - piazza - 3, 8, 3);
  if (e.grandezza === 2 || e.tratti & TEMPIO) cerca("tempio", stile, M - lato * (piazza + 5), M - piazza - 2, 5, 2);
  metti(e.grandezza === 2 ? "monumento" : "pozzo", stile, M - 1, M - 2, 2, 1);
  if (e.grandezza || e.tratti & MERCATO) {
    const y = piazza - 1;
    for (const [i, c, r] of [[0, -piazza, -1], [1, piazza - 2, -1], ...(e.grandezza === 2 ? [[2, -piazza, y], [0, piazza - 2, y]] : [])]) { metti("bancarella", stile * 3 + i, M + c, M + r, 2, 1); banchi.push({ x: C0 + M + c + 1, y: R0 + M + r + 1.6 }); }
  }
  for (const c of [-piazza - 1, piazza]) for (const r of [-piazza - 1, piazza]) if (!occupate.has((M + r) * LATO + M + c)) metti("lampione", stile, M + c, M + r, 1, 1, 4);
  // Gonfaloni della regione ai lati degli ingressi della piazza
  if (e.grandezza) for (const c of [-3, 2]) for (const r of [-piazza - 1, piazza]) if (!occupate.has((M + r) * LATO + M + c)) metti("gonfalone", stile, M + c, M + r, 1, 1, 4);

  // Mette una sede e ricorda dov'è il suo ingresso
  const apri = (attivita: SedeCitta, c: number, r: number) => {
    const [largo, fondo] = MISURE_SEDI[attivita];
    metti(attivita, stile, c, r, largo, fondo);
    sedi.push({ attivita, c: C0 + c, r: R0 + r, largo, fondo, porta: { x: C0 + c + largo / 2, y: R0 + r + 1.5 } });
  };

  // Trova alla sede il posto libero più vicino a un punto, con l'ingresso sgombro e raggiungibile
  const cercaSede = (attivita: SedeCitta, x: number, y: number) => {
    const [largo, fondo] = MISURE_SEDI[attivita], centro = largo >> 1;
    let meglio: [number, number] | null = null, d = R * 1.6;
    for (let r = 6; r < LATO - 6; r++) for (let c = 4; c < LATO - largo - 4; c++) {
      const q = Math.hypot(c + largo / 2 - x, (r - y) * 1.1);
      if (q >= d || !libero(c, r, largo, fondo, 1) || !sgombra(c, r + 1, largo, DAVANTI_ALLA_SEDE) || !sgombra(c, r - fondo - 3, largo, 4)) continue;
      // Nella laguna l'ingresso deve dare su una passerella, altrove su terra asciutta
      if ([0, 1].some((k) => (laguna ? k === 0 && vie[(r + 1) * LATO + c + centro] !== 1 : vie[(r + 1 + k) * LATO + c + centro] === 2))) continue;
      if (conMura && Math.max(Math.abs(c - M), Math.abs(c + largo - M), Math.abs(r - M), Math.abs(r - fondo - M)) > R) continue; // dentro le mura
      d = q; meglio = [c, r];
    }
    if (meglio) apri(attivita, ...meglio);
  };

  // Trova un angolo libero della piazza per la bacheca, fuori dalle vie che la attraversano
  const cercaBacheca = () => {
    // Dove le strade riempiono la piazza ci si accontenta di un posto più stretto
    for (const [discosto, bordo] of [[2.5, -0.6], [1.5, -1.6], [1.5, -3]]) {
      let meglio: [number, number] | null = null, d = Infinity;
      for (let r = M - piazza - 2; r <= M + piazza + 2; r++) for (let c = M - piazza - 3; c <= M + piazza + 2; c++) {
        const q = Math.hypot(c + 1 - (M - lato * piazza * 0.75), r - (M + piazza * 0.55));
        if (q >= d || Math.abs(c + 1 - M) < discosto || nellaPiazza(e, C0 + c + 1, R0 + r + 0.5) < bordo || vie[r * LATO + c] === 2 || vie[r * LATO + c + 1] === 2) continue;
        let vuoto = true;
        for (let j = r - 1; j <= r + 2; j++) for (let i = c - 1; i <= c + 2; i++) if (occupate.has(j * LATO + i)) vuoto = false;
        if (vuoto) { d = q; meglio = [c, r]; }
      }
      if (meglio) return apri("bacheca", ...meglio);
    }
  };

  // Edifici delle attività: i più grandi per primi, così trovano posto
  const presenti = new Set(SEDI_PER_GRANDEZZA[e.grandezza]);
  if (presenti.has("arena")) cercaSede("arena", M + lato * (piazza + 7), M + piazza + 7);
  if (presenti.has("gilda")) cercaSede("gilda", M - lato * (piazza + 5), M + piazza + 5);
  if (presenti.has("banca")) cercaSede("banca", M - lato * (piazza + 5), M + 1);
  if (presenti.has("fucina")) cercaSede("fucina", M + lato * (piazza + 5), M + 2);
  cercaBacheca();

  // Case: si riempie dal centro verso fuori, lasciando davanti e dietro lo spazio per passare
  const posti: { c: number; r: number; d: number }[] = [];
  for (let r = M - R; r <= M + R; r++) for (let c = M - R; c < M + R - 3; c++) {
    const x = c + 2 - M, y = r - 1 - M, d = conMura ? Math.max(Math.abs(x), Math.abs(y)) : Math.hypot(x, y);
    if (laguna && (vie[(r + 1) * LATO + c + 1] !== 1 || vie[(r + 1) * LATO + c + 2] !== 1)) continue;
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
    // Le case più vicine alla piazza sono botteghe con l'insegna; accanto alle altre botti, casse o un covone
    if (case_ <= BOTTEGHE[e.grandezza] && libero(p.c + largo, p.r, 1, 1, 0)) metti("insegna", stile * MESTIERI_INSEGNE + (case_ - 1) % MESTIERI_INSEGNE, p.c + largo, p.r, 1, 1, 4);
    else if (a() < 0.4 && libero(p.c + largo, p.r, 1, 1, 0)) metti("arredo", e.grandezza ? Math.floor(a() * 2) : Math.floor(a() * 3), p.c + largo, p.r, 1, 1);
  }

  // Lampioni e cartelli lungo le strade che escono
  for (let r = M - R; r <= M + R; r++) for (let c = M - R; c <= M + R; c++) {
    const x = C0 + c + 0.5, y = R0 + r + 0.5, d = Math.hypot(c - M, r - M);
    if (vie[r * LATO + c] || occupate.has(r * LATO + c) || (c + r * 2) % 7) continue;
    const bordo = Math.max(stradaQui(x, y).d, nelSentiero(e, x, y));
    if (bordo > -1.4 && libero(c, r, 1, 1, 0) && a() < (laguna ? 0.16 : 0.55)) d > R - 3 ? metti("arredo", 4, c, r, 1, 1, 4) : metti("lampione", stile, c, r, 1, 1, 4);
  }
  const pianta: Citta = { edifici, occupate, stile, porte, banchi, sedi, vie };
  for (const k of CASE) if (insediamentoVicino(k.c + larga(k) / 2, k.r) === e) posa(e, pianta, k);
  return pianta;
}

// ── Edifici del pannello admin ────────────────────────────────

const CEDONO = new Set<Tipo>(["casa", "insegna", "arredo", "lampione"]); // ciò che si toglie per fare posto a una casa del pannello

// Quante caselle è larga una casa del pannello
export function larga(k: Pick<Casa, "grande">): number {
  return k.grande ? 5 : 4;
}

// Casella della postazione di lavoro davanti a una casa: dal lato opposto alla porta
export function casellaPostazione(k: Casa): number {
  return k.c + (!k.grande && k.tinta ? 0 : larga(k) - 1);
}

// Dice se due rettangoli di caselle si toccano; q ha in più "margine" caselle attorno
function siToccano(c: number, r: number, largo: number, fondo: number, q: Edificio, margine = 0): boolean {
  return c < q.c + q.largo + margine && q.c - margine < c + largo && r - fondo < q.r + margine && q.r - q.fondo - margine < r;
}

// Dice perché una casa non può stare in un punto; null se il posto va bene. Le case generate non contano, perché cedono il posto
export function impedimento(e: Insediamento, pianta: Citta, k: Casa): string | null {
  const largo = larga(k), C0 = e.x - LATO / 2, R0 = e.y - LATO / 2;
  // Due file di muri e una davanti per passare
  for (let r = k.r - 1; r <= k.r + 1; r++) for (let c = k.c; c < k.c + largo; c++) {
    const i = c - C0, j = r - R0;
    if (i < 1 || j < 1 || i >= LATO - 1 || j >= LATO - 1) return "Troppo lontano dal centro abitato.";
    const via = pianta.vie[j * LATO + i];
    if (r <= k.r && via === 1) return "Qui passa una strada o c'è la piazza.";
    if (via === 2 && (r <= k.r || profondita(c + 0.5, r + 0.5) > 0)) return "Qui il terreno non regge un edificio.";
  }
  const urto = pianta.edifici.find((q) => q.casa !== k.id && (q.casa || !CEDONO.has(q.tipo)) && siToccano(k.c, k.r + 1, largo, 3, q, q.tipo === "casa" ? 1 : 0));
  // Davanti alle sedi (fucina, banca, bacheca...) restano libere due file, per non murarne l'ingresso
  if (!urto && pianta.sedi.some((q) => k.c < q.c + q.largo && q.c < k.c + largo && k.r + 1 > q.r - q.fondo && k.r - 1 <= q.r + 2)) return "Qui si chiude l'ingresso di un edificio della città.";
  if (!urto) return null;
  return urto.casa ? `Troppo vicino a ${urto.nome || "un'altra casa"}.` : "Qui c'è già un edificio importante della città.";
}

const praticabili = new WeakMap<Citta, Uint8Array>();

// Dice se dalla piazza si arriva a piedi davanti a una casa: serve al pannello, per non metterla oltre un fiume o in un angolo chiuso
export function raggiungibile(e: Insediamento, pianta: Citta, k: Casa): boolean {
  let arrivi = praticabili.get(pianta);
  if (!arrivi) {
    praticabili.set(pianta, (arrivi = new Uint8Array(LATO * LATO)));
    // Parte da tutta la piazza e si allarga alle caselle vicine
    const coda: number[] = [], M = LATO / 2;
    // Aggiunge una casella se ci si può camminare
    const prova = (c: number, r: number) => {
      const i = r * LATO + c;
      if (c < 0 || r < 0 || c >= LATO || r >= LATO || arrivi![i] || (pianta.occupate.get(i) ?? 0) % 2 || (pianta.vie[i] !== 1 && profondita(e.x - M + c + 0.5, e.y - M + r + 0.5) > BASSO)) return;
      arrivi![i] = 1;
      coda.push(i);
    };
    for (let r = M - 3; r <= M + 3; r++) for (let c = M - 3; c <= M + 3; c++) prova(c, r);
    for (let n = 0; n < coda.length; n++) { const c = coda[n] % LATO, r = Math.floor(coda[n] / LATO); prova(c + 1, r); prova(c - 1, r); prova(c, r + 1); prova(c, r - 1); }
  }
  // La casa può coprire la sua stessa uscita: si guarda la fila sotto quella davanti alla porta
  const r = k.r + 2 - e.y + LATO / 2;
  for (let c = k.c; c < k.c + larga(k); c++) if (arrivi[r * LATO + c - e.x + LATO / 2]) return true;
  return false;
}

// Aggiunge alla pianta una casa del pannello, togliendo le case generate che le stanno sotto
function posa(e: Insediamento, pianta: Citta, k: Casa) {
  if (impedimento(e, pianta, k)) return;
  const { edifici, occupate } = pianta, C0 = e.x - LATO / 2, R0 = e.y - LATO / 2, largo = larga(k), via = new Set<Edificio>();
  // Con una casa se ne vanno anche l'insegna o le botti al suo fianco
  for (const q of edifici) if (!q.casa && CEDONO.has(q.tipo) && siToccano(k.c, k.r + 1, largo + 1, 3, q, q.tipo === "casa" ? 1 : 0)) {
    via.add(q);
    if (q.tipo === "casa") for (const v of edifici) if ((v.tipo === "insegna" || v.tipo === "arredo") && v.r === q.r && v.c === q.c + q.largo) via.add(v);
  }
  // Libera o occupa le caselle di un edificio
  const segna = (q: Edificio, valore: number) => {
    for (let r = q.r - q.fondo + 1; r <= q.r; r++) for (let c = q.c; c < q.c + q.largo; c++) { const i = (r - R0) * LATO + c - C0; if (valore) occupate.set(i, valore); else occupate.delete(i); }
  };
  via.forEach((q) => segna(q, 0));
  pianta.edifici = edifici.filter((q) => !via.has(q));
  // Mette un pezzo della casa
  const metti = (q: Edificio, valore: number) => { pianta.edifici.push(q); segna(q, valore); };
  const { insegna, postazione } = TIPI_CASA[k.tipo], stile = k.stile ?? pianta.stile, mio = { casa: k.id, nome: k.nome };
  metti({ tipo: "casa", variante: stile * 4 + (k.grande ? 2 : 0) + k.tinta, c: k.c, r: k.r, largo, fondo: 2, ...mio }, 1);
  const i = k.c + largo - C0, j = k.r - R0;
  if (insegna !== null && !pianta.vie[j * LATO + i] && !occupate.has(j * LATO + i)) metti({ tipo: "insegna", variante: stile * MESTIERI_INSEGNE + insegna, c: k.c + largo, r: k.r, largo: 1, fondo: 1, ...mio }, 4);
  if (postazione !== null) metti({ tipo: "postazione", variante: postazione, c: casellaPostazione(k), r: k.r + 1, largo: 1, fondo: 1, ...mio }, 1);
}

const pronte = new Map<Insediamento, Citta>();
let caseViste = CASE;

// Restituisce la pianta di un insediamento, progettata la prima volta
export function citta(e: Insediamento): Citta {
  if (caseViste !== CASE) { caseViste = CASE; pronte.clear(); } // le case del pannello sono cambiate
  let q = pronte.get(e);
  if (!q) { q = progetta(e); pronte.set(e, q); }
  return q;
}

// Legge cosa c'è in una casella dell'abitato: 0 libera, 1 ostacolo pieno, 4 ostacolo sottile
export function occupataInCitta(e: Insediamento, c: number, r: number): number {
  const i = c - e.x + LATO / 2, j = r - e.y + LATO / 2;
  return i < 0 || j < 0 || i >= LATO || j >= LATO ? 0 : citta(e).occupate.get(j * LATO + i) ?? 0;
}
