// ─────────────────────────────────────────────────────────────
// RITRATTO — disegna in pixel art il personaggio a partire dalle scelte del menu
// Ogni parte (gambe, busto, testa, capelli, segni, accessorio) è uno strato separato
// ─────────────────────────────────────────────────────────────

import {
  Tela, Punto, OpzioniForma, nuovaTela, rampa, mescolaHex, pixel, ellisse, arto, poligono, ciocca, timbro, contorno, inPng, rumore, LARGHEZZA, ALTEZZA,
} from "./pixel";
import { Aspetto, Specie, EMBLEMI, aspettoCompleto, bestiale, coloreDi, fisicoBase } from "../data/aspetto";

export type Lato = -1 | 1;
export type Scena = {
  t: Tela; s: Specie; a: Aspetto; donna: boolean; vento: number;
  cx: number; piedi: number; anca: number; spalla: number; ty: number; // altezze di piedi, anche, spalle e centro testa
  ls: number; la: number; vita: number; rx: number; ry: number; gr: number; // larghezze di spalle, anche, vita, testa e arti
  pelle: number; pelle2: number; chioma: number; stoffa: number; dett: number; ferro: number; cuoio: number; bianco: number;
  zone: Record<string, Punto[]>; polsi: Punto[]; orecchini: Punto[];   // punti dove applicare segni e gioielli
};

export const LATI: Lato[] = [-1, 1];
// Disegni dei gioielli del segno: # metallo, o metallo in ombra, P pietra, L riflesso della pietra
export const GIOIELLI: Record<string, string[]> = {
  pendente: [".#.", "#L#", "PPP", "oPo"], pendente_grande: ["..#..", ".#P#.", "#PLP#", ".#Po.", "..o.."],
  spilla: [".##.", "#LP#", "#PPo", ".oo."], spilla_grande: [".###.", "#PPP#", "#PLP#", "#PPPo", ".ooo."],
  fibbia: ["######", "#LPPP#", "#PPPPo", "oooooo"], fibbia_grande: ["#######", "#PLPPP#", "#PPPPPo", "ooooooo"],
  anello: ["###", "#Lo"], anello_grande: ["####", "#LPo", "#PPo"], orecchino: ["#o", "LP", "PP"], orecchino_grande: [".#o", "#LP", "#PP", ".oo"],
  gemma: [".#.", "#L#", ".o."], gemma_grande: ["###", "#L#", "#P#", ".o."],
};

// Proporzioni di ogni specie: gambe, busto, spalle, anche, raggi della testa, spessore arti
const MISURE: Record<Specie, number[]> = {
  umano: [25, 23, 11, 8, 14, 13, 4.2], orco: [23, 26, 15, 11, 13.5, 13, 5.8], elfo: [28, 24, 10, 7.5, 13, 13, 3.8],
  nano: [14, 22, 14, 11, 15, 13.5, 5.2], aarakocra: [24, 22, 11, 8, 13.5, 13, 4], simsui: [23, 21, 10, 7.5, 14.5, 12.5, 4],
  batrace: [21, 20, 11, 9, 16, 12, 4.2], yuanti: [26, 24, 10.5, 7.5, 13, 13, 3.9], goblin: [14, 17, 9, 7, 15, 12.5, 3.7],
  fennir: [22, 21, 10, 7.5, 14, 12, 3.8], egitauro: [25, 23, 13, 9.5, 13.5, 13, 5], ipopul: [26, 23, 11, 8, 13.5, 13, 4.2],
};

// Legge un cursore come numero tra 0 e 1
export function quanto(z: { a: Aspetto }, chiave: string, predefinito = 50): number {
  const v = z.a[chiave];
  return (typeof v === "number" ? v : predefinito) / 100;
}

// Prepara i toni del colore scelto per una voce
export function tono(z: { t: Tela; s: Specie; a: Aspetto }, chiave: string, riserva = "#888888"): number {
  return rampa(z.t, coloreDi(z.s, z.a, chiave) ?? riserva, chiave);
}

// Prepara misure e colori della figura: altezza, muscoli e grasso cambiano le proporzioni
export function preparaScena(s: Specie, a: Aspetto, vento: number): Scena {
  const t = nuovaTela(), base = { t, s, a };
  const [gamba, busto, ls, la, rx, ry, gr] = MISURE[s];
  const donna = a.sesso === "femmina", h = quanto(base, "altezza") * 2 - 1;
  const [m0, g0] = fisicoBase(s), m = quanto(base, "muscoli") - m0, g = quanto(base, "grasso") - g0;
  const corta = gamba < 20 ? 2.5 : 4, piedi = 102, anca = Math.round(piedi - gamba - h * corta), spalla = Math.round(anca - busto - h * 1.6 + 4);
  return {
    ...base, donna, vento, cx: 40, piedi, anca, spalla, ty: spalla - ry + 3,
    ls: ls + m * 4 + g * 3 - (donna ? 1.5 : 0), la: la + m * 0.8 + g * 5 + (donna ? 0.4 : 0),
    vita: la - (donna ? 1.2 : 0.2) - m * 0.8 + g * (g > 0 ? 9.5 : 7), rx: rx + g * 2.4, ry, gr: gr + m * 2 + g * 1.7 - (donna ? 0.4 : 0),
    pelle: tono(base, "pelle"), pelle2: tono(base, "pelle2"), chioma: tono(base, "tinta"),
    stoffa: tono(base, "busto_colore"), dett: tono(base, "busto_dettagli"),
    ferro: rampa(t, "#6F7680"), cuoio: rampa(t, "#6E4526"), bianco: rampa(t, "#E9E2D2"),
    zone: {}, polsi: [], orecchini: [],
  };
}

// ── Strumenti comuni ──────────────────────────────────────────

// Disegna una linea di pixel con un colore preciso
export function linea(z: Scena, a: Punto, b: Punto, colore: number, spesso = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
  for (let i = 0; i <= n; i++) for (let d = 0; d < spesso; d++) pixel(z.t, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n + d, colore);
}

// Restituisce il tono (1-5) se il pixel appartiene al colore indicato, altrimenti 0
function tonoIn(z: Scena, x: number, y: number, colore: number): number {
  if (x < 0 || y < 0 || x >= z.t.w || y >= z.t.h) return 0;
  const p = z.t.px[Math.round(y) * z.t.w + Math.round(x)] - colore;
  return p > 0 && p < 6 ? p : 0;
}

// Colora un pixel solo se è pelle scoperta: i vestiti coprono da soli cicatrici e tatuaggi
function sullaPelle(z: Scena, x: number, y: number, colore: number, ombra = true) {
  const p = tonoIn(z, x, y, z.pelle) || (bestiale(z.s) ? tonoIn(z, x, y, z.pelle2) : 0);
  if (p) pixel(z.t, x, y, colore + (ombra ? p : 0));
}

// Ricolora i pixel di un colore quando la regola lo chiede, mantenendo luci e ombre
function ricolora(z: Scena, da: number, a: number, regola: (x: number, y: number) => boolean) {
  for (let y = 0; y < z.t.h; y++) for (let x = 0; x < z.t.w; x++) {
    const p = z.t.px[y * z.t.w + x] - da;
    if (p >= 0 && p < 6 && regola(x, y)) pixel(z.t, x, y, a + p);
  }
}

// Disegna una ciocca mossa dal vento: più è lunga, più la punta si sposta
function ciuffo(z: Scena, a: Punto, c: Punto, b: Punto, w: number, col: number, o: OpzioniForma & { punta?: number } = {}) {
  const v = z.vento * Math.min(2.2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 10);
  ciocca(z.t, a, [c[0] + v * 0.4, c[1]], [b[0] + v, b[1]], w, col, o);
}

// Disegna una treccia che scende da un punto
function treccia(z: Scena, x: number, y: number, nodi: number, verso: number, col: number, r = 3.4) {
  for (let i = 0; i < nodi; i++) ellisse(z.t, x + verso * i * 0.4 + z.vento * i * 0.22, y + i * (r + 0.5), r - i * 0.12, r * 0.85, col);
  const fx = x + verso * nodi * 0.4 + z.vento * nodi * 0.22, fy = y + nodi * (r + 0.5) - 1;
  poligono(z.t, [[fx - r + 0.5, fy], [fx + r - 0.5, fy], [fx + r - 0.5, fy + 2.4], [fx - r + 0.5, fy + 2.4]], z.cuoio);
  ciocca(z.t, [fx, fy + 2], [fx, fy + 4], [fx, fy + 7], r * 0.7, col);
}

// Sparge scaglie con riflessi di un secondo colore sopra la pelle di una zona
function scaglie(z: Scena, x0: number, y0: number, x1: number, y1: number, quante: number) {
  const riflesso = tono(z, "squame_colore2");
  for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) {
    const p = tonoIn(z, x, y, z.pelle);
    if (!p || rumore(x >> 1, y >> 1) > quante) continue;
    pixel(z.t, x, y, (rumore(x >> 1, (y >> 1) + 50) > 0.8 ? riflesso : z.pelle2) + Math.max(1, p - ((x + y) % 2)));
  }
}

// ── Strati dietro il corpo ────────────────────────────────────

// Disegna coda, arco, faretra, incudine e mantelli: tutto ciò che sta dietro la figura
function disegnaDietro(z: Scena) {
  const { t, cx, anca, spalla, piedi, a } = z, v = z.vento * 1.5;
  if (z.s === "simsui" || z.s === "fennir") {
    const f = a.coda === "sottile" ? 0.6 : 1, raccolta = a.coda === "raccolta", largo = z.la - 7;
    for (const l of a.coda === "doppia" ? LATI : ([1] as Lato[])) {
      const alto = raccolta ? anca - 2 : spalla + 2, x = cx + l * largo;
      arto(t, [x + l * 6, anca + 2], 4 * f, [x + l * 18, anca + 6], 7 * f, z.pelle, { trama: 0.3 });
      arto(t, [x + l * 18, anca + 5], 7.5 * f, [x + l * (raccolta ? 22 : 25) + v, alto + 6], 6.5 * f, z.pelle, { trama: 0.3 });
      ciocca(t, [x + l * (raccolta ? 22 : 25) + v, alto + 9], [x + l * 31 + v, alto], [x + l * 25 + v * 1.6, alto - 10], 7 * f, z.pelle2, { trama: 0.3 });
    }
  }
  if (z.s === "ipopul") {
    const legno = tono(z, "arco"), sx = Math.round(z.ls - 11);
    for (let y = 14; y <= 98; y++) {
      const k = (y - 56) / 42, x = cx + sx + 28 - 11 * k * k;
      for (let d = 0; d < 3; d++) pixel(t, x + d, y, legno + (d === 0 ? 4 : d === 1 ? 3 : 1));
      if (Math.abs(y - 56) < 4) for (let d = -1; d < 4; d++) pixel(t, x + d, y, z.cuoio + (d < 1 ? 3 : 2));
      pixel(t, cx + sx + 17, y, z.bianco + 3);
    }
    for (const [i, x] of [-19, -16, -13].entries()) {
      arto(t, [cx + x, spalla - 11 - i], 0.6, [cx + x + 5, spalla + 4], 0.6, z.cuoio, { bordo: false });
      ellisse(t, cx + x, spalla - 11 - i, 1.6, 3, i === 1 ? z.dett : z.bianco);
    }
    arto(t, [cx - 14, spalla - 1], 4.5, [cx - 5, spalla + 18], 3.5, z.cuoio);
  }
  if (z.s === "nano") {
    poligono(t, [[8, piedi - 4], [20, piedi - 4], [22, piedi + 1], [6, piedi + 1]], z.ferro);
    poligono(t, [[11, piedi - 9], [17, piedi - 9], [17, piedi - 3], [11, piedi - 3]], z.ferro);
    poligono(t, [[2, piedi - 15], [22, piedi - 15], [22, piedi - 10], [18, piedi - 8], [10, piedi - 8], [6, piedi - 11]], z.ferro);
  }
}

// ── Gambe e piedi ─────────────────────────────────────────────

// Disegna le gambe con pantaloni, calzature e i piedi adatti alla specie
function disegnaGambe(z: Scena) {
  const { t, cx, anca, piedi, gr, a } = z, g = tono(z, "gambe_colore"), sc = tono(z, "piedi_colore", "#6E4526");
  const modello = a.gambe, calzatura = a.piedi, volpe = z.s === "simsui" || z.s === "fennir";
  z.zone.gambe = [];
  for (const l of LATI) {
    const x = cx + l * (z.la * 0.52), xp = cx + l * (z.la * 0.62 + 0.8), gin = (anca + piedi) / 2;
    z.zone.gambe.push([xp, gin + 4]);
    if (z.s === "egitauro") {
      arto(t, [x, anca + 1], gr + 1.8, [xp + l * 2, gin], gr + 0.4, z.pelle2, { trama: 0.4 });
      arto(t, [xp + l * 2, gin], gr, [xp + l * 0.5, piedi - 5], gr - 1.4, z.pelle2, { trama: 0.4 });
      poligono(t, [[xp - 4.2, piedi - 5], [xp + 4.2, piedi - 5], [xp + 5.4, piedi], [xp - 5.4, piedi]], rampa(t, "#3B3036"));
      for (let y = piedi - 4; y < piedi; y++) pixel(t, xp, y, 1);
      if (modello === "brache_corte") arto(t, [x, anca + 1], gr + 2.2, [xp + l * 1.4, gin - 3], gr + 1.8, g);
      continue;
    }
    if (z.s === "aarakocra") {
      const zampa = rampa(t, "#D09A3C");
      arto(t, [xp, gin + 2], 2.3, [xp, piedi - 2], 2, zampa);
      for (const d of [-5, 0, 5]) ciocca(t, [xp, piedi - 3], [xp + d * 0.7, piedi - 3], [xp + d, piedi], 2.2, zampa);
      arto(t, [x, anca + 1], gr + 2, [xp, gin + 1], gr - 0.2, z.pelle, { trama: 0.4 });
      if (modello === "brache_corte") arto(t, [x, anca + 1], gr + 2.3, [xp, gin - 3], gr + 1, g);
      continue;
    }
    if (z.s === "batrace") {
      arto(t, [x, anca + 1], gr + 1, [xp + l * 4, gin], gr + 0.4, z.pelle);
      arto(t, [xp + l * 4, gin], gr - 0.4, [xp + l, piedi - 3], gr - 1.4, z.pelle);
      poligono(t, [[xp + l, piedi - 5], [xp + l * 9, piedi - 1], [xp + l * 9, piedi], [xp - l * 4, piedi], [xp - l * 4, piedi - 2]], z.pelle);
      for (const d of [0, 4]) pixel(t, xp + l * d, piedi - 1, z.pelle);
      if (modello === "brache_corte") arto(t, [x, anca], gr + 1.6, [xp + l * 2.5, gin - 2], gr + 1.4, g);
      if (modello === "pantaloni_larghi") arto(t, [x, anca], gr + 1.8, [xp + l * 3.5, gin + 3], gr + 2, g);
      continue;
    }
    // Gamba nuda, poi calzature e pantaloni sopra
    arto(t, [x, anca + 1], gr + 0.2, [xp, gin], gr - 0.4, z.pelle, { trama: volpe ? 0.2 : 0 });
    arto(t, [xp, gin], gr - 0.3, [xp, piedi - 4], gr - 0.9, z.pelle, { trama: volpe ? 0.2 : 0 });
    ellisse(t, xp + l, piedi - 2.5, gr + 1.2, 3.2, volpe ? z.pelle2 : z.pelle);
    for (const d of [-2, 1]) pixel(t, xp + l + d, piedi - 1, volpe ? z.pelle2 : z.pelle);
    const basse = z.anca > 84, alto = basse ? 5 : 10;
    if (calzatura === "fasce") {
      arto(t, [xp, piedi - alto], gr - 0.2, [xp, piedi - 4], gr - 0.3, sc);
      for (let y = piedi - alto - 2; y < piedi - 3; y += 2) linea(z, [xp - gr + 1, y], [xp + gr - 2, y + 1], sc + 2);
    } else if (calzatura === "sandali") {
      linea(z, [xp + l - gr - 1, piedi], [xp + l + gr + 1, piedi], sc + 3); linea(z, [xp - gr + 1, piedi - 5], [xp + gr - 1, piedi - 5], sc + 3);
      linea(z, [xp - 1, piedi - 4], [xp + l * 2, piedi - 1], sc + 3); linea(z, [xp - gr + 1, piedi - 8], [xp + gr - 1, piedi - 8], sc + 2);
    } else if (calzatura === "scarpe") {
      ellisse(t, xp + l * 1.2, piedi - 2.4, gr + 1.6, 3.4, sc); linea(z, [xp + l - 1, piedi - 4], [xp + l + 1, piedi - 4], sc + 5);
    }
    if (modello === "pantaloni") arto(t, [x, anca + 1], gr + 0.6, [xp, piedi - 6], gr, g);
    if (modello === "pantaloni_larghi") { arto(t, [x, anca + 1], gr + 1, [xp + l, piedi - 8], gr + 1.8, g); linea(z, [xp + l - gr, piedi - 6], [xp + l + gr, piedi - 6], g + 1); }
    if (modello === "brache_corte") arto(t, [x, anca + 1], gr + 0.8, [xp, gin - 1], gr + 0.7, g);
    if (calzatura === "stivali") {
      arto(t, [xp, piedi - alto], gr + 0.5, [xp, piedi - 4], gr, sc); ellisse(t, xp + l * 1.2, piedi - 2.6, gr + 1.8, 3.6, sc);
      poligono(t, [[xp - gr - 1.2, piedi - alto - 2], [xp + gr + 1.2, piedi - alto - 2], [xp + gr + 1.2, piedi - alto + 1], [xp - gr - 1.2, piedi - alto + 1]], sc);
    }
  }
}

// Disegna gonna e gonnellino, che stanno sopra le gambe e sotto il busto
function disegnaGonna(z: Scena) {
  const { t, cx, anca, piedi, la, vita } = z, m = z.a.gambe, g = tono(z, "gambe_colore"), w = Math.max(la, vita) + 1;
  if (m !== "gonna" && m !== "gonnellino") return;
  const fondo = m === "gonna" ? piedi - 10 : anca + (piedi - anca) * 0.45, largo = m === "gonna" ? w + 4 : w + 2;
  poligono(t, [[cx - w, anca - 3], [cx + w, anca - 3], [cx + largo, fondo], [cx - largo, fondo]], g);
  for (const d of [-0.5, 0, 0.5]) linea(z, [cx + d * w, anca + 3], [cx + d * largo * 1.2, fondo - 2], g + 2);
}

// ── Busto e vestiti ───────────────────────────────────────────

// Restituisce il contorno del busto: spalle, vita (o pancia) e fianchi
function sagomaBusto(z: Scena, extra = 0, fondo = 3): Punto[] {
  const { cx, spalla, anca, ls, la, vita } = z, v = vita + extra, yv = (spalla + anca * 2) / 3, f = Math.max(la + 1, vita - 1) + extra;
  return [[cx - ls + 3 - extra, spalla - 1], [cx + ls - 3 + extra, spalla - 1], [cx + ls + extra, spalla + 4], [cx + v, yv], [cx + f, anca + fondo], [cx - f, anca + fondo], [cx - v, yv], [cx - ls - extra, spalla + 4]];
}

// Disegna la cintura con una fibbia semplice
function cintura(z: Scena, y: number, colore: number) {
  const { t, cx } = z, w = Math.max(z.la, z.vita) + 1.6;
  poligono(t, [[cx - w, y - 2], [cx + w, y - 2], [cx + w, y + 2], [cx - w, y + 2]], colore);
  poligono(t, [[cx - 2.4, y - 2], [cx + 2.4, y - 2], [cx + 2.4, y + 2], [cx - 2.4, y + 2]], z.ferro);
}

// Disegna il torso nudo con pettorali e addominali, che si notano di più con i muscoli
function disegnaTorso(z: Scena) {
  const { cx, spalla, anca } = z, m = quanto(z, "muscoli"), g = quanto(z, "grasso"), peli = z.s === "aarakocra" || z.s === "simsui" || z.s === "fennir";
  poligono(z.t, sagomaBusto(z), z.pelle, { trama: peli ? 0.3 : 0 });
  z.zone.petto = [[cx - 2, spalla + (z.s === "egitauro" ? 12 : 9)]]; // al centro, dove i vestiti aperti lasciano la pelle
  if (z.s === "batrace") ellisse(z.t, cx, spalla + 9, z.la - 0.5, 10, z.pelle2);
  if (z.s === "aarakocra") poligono(z.t, [[cx - 6, spalla], [cx + 6, spalla], [cx + 5, anca], [cx - 5, anca]], z.pelle2, { trama: 0.35 });
  if (peli || z.s === "batrace") return;
  if (z.donna) { // Fascia di stoffa
    poligono(z.t, [[cx - z.ls + 1, spalla + 5], [cx + z.ls - 1, spalla + 5], [cx + z.vita, spalla + 12], [cx - z.vita, spalla + 12]], z.dett);
  } else { linea(z, [cx - 6, spalla + 8], [cx - 1, spalla + 9], z.pelle + 2); linea(z, [cx + 1, spalla + 9], [cx + 6, spalla + 8], z.pelle + 2); }
  if (m > 0.5 && g < 0.6) { linea(z, [cx, spalla + 10], [cx, anca - 4], z.pelle + 2); for (const y of [13, 16]) linea(z, [cx - 3, spalla + y], [cx + 3, spalla + y], z.pelle + (m > 0.75 ? 1 : 2)); }
  if (g > 0.5) linea(z, [cx - z.vita + 4, anca - 5], [cx + z.vita - 4, anca - 5], z.pelle + 2);
  pixel(z.t, cx, anca - 6, z.pelle + 1);
}

// Disegna il capo del busto scelto
function disegnaBusto(z: Scena) {
  const { t, cx, spalla, anca, ls, la, piedi, stoffa: st, dett } = z, yc = anca - 1, m = z.a.busto, w = Math.max(la, z.vita);
  disegnaTorso(z);
  if (m === "tradizionale") { bustoTradizionale(z); return; }
  if (m === "tunica") {
    poligono(t, sagomaBusto(z, 0.4, 9), st);
    poligono(t, [[cx - 4, spalla - 1], [cx + 4, spalla - 1], [cx, spalla + 6]], z.pelle);
    linea(z, [cx - w, anca + 7], [cx + w, anca + 7], dett + 3);
  } else if (m === "camicia") {
    poligono(t, sagomaBusto(z, 0.2, 5), st);
    linea(z, [cx, spalla + 1], [cx, yc - 3], st + 1);
    for (let y = spalla + 3; y < yc - 3; y += 4) pixel(t, cx + 1, y, dett + 4);
    for (const l of LATI) poligono(t, [[cx + l * 0.5, spalla + 1], [cx + l * 6, spalla - 2], [cx + l * 6, spalla + 3]], st);
  } else if (m === "casacca") {
    poligono(t, sagomaBusto(z, 0.8, 7), st);
    linea(z, [cx - 5, spalla], [cx + 4, yc - 3], dett + 3, 2); linea(z, [cx + 5, spalla], [cx, spalla + 7], dett + 4, 2);
  } else if (m === "gilet") {
    for (const l of LATI) poligono(t, [[cx + l * ls, spalla], [cx + l * 5, spalla - 1], [cx + l * 4, yc], [cx + l * (w + 1.4), yc], [cx + l * (z.vita + 0.6), (spalla + anca * 2) / 3]], st);
    for (const l of LATI) linea(z, [cx + l * 5, spalla], [cx + l * 4, yc], dett + 3);
  } else if (m === "farsetto") {
    poligono(t, sagomaBusto(z, 0, 5), st);
    for (let y = spalla + 2; y < yc - 3; y += 3) { linea(z, [cx - 2, y], [cx + 2, y + 1], dett + 4); pixel(t, cx - 2, y + 1, dett + 1); }
  } else if (m === "veste_lunga") bustoVeste(z);
  cintura(z, yc, dett);
  if (m === "veste_lunga") linea(z, [cx + 2, yc + 3], [cx + 3, Math.min(piedi - 14, yc + 12)], dett + 3, 2);
}

// Disegna la veste lunga fino alle caviglie
function bustoVeste(z: Scena) {
  const { t, cx, anca, piedi, stoffa: st, dett } = z, w = Math.max(z.la, z.vita) + 1, y = anca - 1;
  poligono(t, sagomaBusto(z), st);
  poligono(t, [[cx - w, y], [cx + w, y], [cx + w + 3, piedi - 8], [cx + 2, piedi - 7], [cx, y + 6], [cx - 2, piedi - 7], [cx - w - 3, piedi - 8]], st);
  for (const l of LATI) { linea(z, [cx + l, y + 5], [cx + l * 3, piedi - 9], dett + 3); linea(z, [cx + l * 3, piedi - 9], [cx + l * (w + 2), piedi - 10], dett + 3); }
}

// Disegna il vestito tradizionale della specie, nella versione semplice e consumata
function bustoTradizionale(z: Scena) {
  const { t, cx, spalla, anca, ls, la, vita: v, stoffa: st, dett } = z, yc = anca - 1, w = Math.max(la, v);
  switch (z.s) {
    case "umano":
      poligono(t, sagomaBusto(z, 0, 6), st);
      poligono(t, [[cx - ls + 2, spalla], [cx + ls - 2, spalla], [cx + ls - 2, spalla + 8], [cx + 4, spalla + 14], [cx - 4, spalla + 14], [cx - ls + 2, spalla + 8]], z.ferro);
      linea(z, [cx - ls + 3, spalla + 8], [cx - 3, spalla + 13], dett + 4); linea(z, [cx + ls - 4, spalla + 8], [cx + 3, spalla + 13], dett + 3);
      break;
    case "orco":
      poligono(t, [[cx - ls + 2, spalla], [cx + ls - 2, spalla], [cx + ls - 1, spalla + 10], [cx + v - 1, spalla + 16], [cx - v + 1, spalla + 16], [cx - ls + 1, spalla + 10]], z.ferro, { scuro: 0.12 });
      linea(z, [cx - ls + 3, spalla + 10], [cx + ls - 4, spalla + 10], z.ferro + 1);
      for (const x of [-9, -4, 3, 8]) pixel(t, cx + x, spalla + 13, z.ferro + 5);
      poligono(t, [[cx - 6, yc + 1], [cx + 6, yc + 1], [cx + 5, yc + 13], [cx, yc + 16], [cx - 5, yc + 13]], st, { trama: 0.35 });
      break;
    case "elfo": case "yuanti":
      bustoVeste(z);
      if (z.s === "elfo") for (const l of LATI) linea(z, [cx + l * (ls - 4), spalla], [cx + l, spalla + 14], dett + (l < 0 ? 4 : 3));
      else { poligono(t, [[cx - 5, spalla - 1], [cx + 5, spalla - 1], [cx, spalla + 10]], z.pelle); for (const l of LATI) linea(z, [cx + l * 5, spalla - 1], [cx, spalla + 10], dett + 3); }
      break;
    case "nano":
      poligono(t, sagomaBusto(z, 0, 4), z.ferro);
      for (let y = spalla + 1; y < anca; y += 2) for (let x = Math.round(cx - ls + 2) + (y % 4 ? 1 : 0); x < cx + ls - 1; x += 2) if (tonoIn(z, x, y, z.ferro)) pixel(t, x, y, z.ferro + 1);
      poligono(t, [[cx - 7, spalla + 2], [cx + 7, spalla + 2], [cx + w - 2, yc + 11], [cx - w + 2, yc + 11]], st);
      for (const l of LATI) linea(z, [cx + l * 7, spalla + 2], [cx + l * 9, spalla - 2], dett + 3, 2);
      break;
    case "batrace":
      // Gilè chiuso sul ventre, con scollo a punta, orlo e bordi del colore dei dettagli
      poligono(t, sagomaBusto(z, 0.6, 6), st);
      poligono(t, [[cx - 5, spalla - 1], [cx + 5, spalla - 1], [cx + 1.5, spalla + 11], [cx - 1.5, spalla + 11]], z.pelle2);
      for (const l of LATI) linea(z, [cx + l * 5, spalla], [cx + l, spalla + 11], dett + 4, 2);
      linea(z, [cx - w, anca + 4], [cx + w, anca + 4], dett + 4);
      break;
    case "aarakocra":
      for (const l of LATI) poligono(t, [[cx + l * (ls - 1), spalla], [cx + l * 5.5, spalla], [cx + l * 5.5, yc], [cx + l * (w + 1.2), yc]], st);
      for (const l of LATI) linea(z, [cx + l * 6, spalla], [cx + l * 6, yc], dett + 3);
      break;
    case "simsui": case "fennir":
      poligono(t, sagomaBusto(z, 0.6, 9), st);
      linea(z, [cx - 5, spalla], [cx + 4, yc - 2], dett + 3, 2); linea(z, [cx + 5, spalla], [cx, spalla + 8], dett + 4, 2);
      linea(z, [cx - w, anca + 7], [cx + w, anca + 7], dett + 3);
      poligono(t, [[cx + 2, yc + 1], [cx + 7, yc + 1], [cx + 8, yc + 12], [cx + 4, yc + 11]], dett);
      break;
    case "goblin":
      poligono(t, sagomaBusto(z, 0, 4), z.bianco, { scuro: 0.1 });
      poligono(t, [[cx - v + 0.5, spalla + 5], [cx + v - 0.5, spalla + 5], [cx + w + 1.4, anca + 5], [cx - w - 1.4, anca + 5]], st);
      for (const l of LATI) { linea(z, [cx + l * 5, spalla - 1], [cx + l * 5, spalla + 6], st + 2); linea(z, [cx + l * 6, spalla - 1], [cx + l * 6, spalla + 6], st + 3); }
      break;
    case "egitauro":
      if (z.donna) poligono(t, sagomaBusto(z), st);
      for (let i = 0; i < 9; i++) ciocca(t, [cx - ls + 1 + i * ((ls * 2 - 2) / 8), spalla - 2], [cx - ls + i * (ls / 4), spalla + 2], [cx - ls + i * (ls / 4), spalla + 6 + (i % 2) * 2], 3, z.pelle2, { trama: 0.2 });
      break;
    case "ipopul":
      poligono(t, sagomaBusto(z, 0, 8), st);
      poligono(t, [[cx - 4, spalla - 1], [cx + 4, spalla - 1], [cx, spalla + 7]], z.pelle);
      break;
  }
  if (z.s === "ipopul") for (const [i, k] of [4, 3, 1].entries()) linea(z, [cx - ls + 4, spalla + i], [cx + w - 1, yc - 3 + i], dett + k);
  cintura(z, yc, dett);
  if (z.s === "goblin") ingranaggio(z, cx - w - 1, yc + 3, 3.4);
}

// Disegna un piccolo ingranaggio
function ingranaggio(z: Scena, x: number, y: number, r: number) {
  for (let i = 0; i < 8; i++) { const g = (i * Math.PI) / 4; pixel(z.t, x + Math.cos(g) * (r + 0.6), y + Math.sin(g) * (r + 0.6), z.ferro + 2); }
  ellisse(z.t, x, y, r, r, z.ferro);
  pixel(z.t, x, y, 1);
}

// ── Braccia e mani ────────────────────────────────────────────

// Sceglie la lunghezza delle maniche in base al capo indossato
export function manica(z: Scena): "nessuna" | "corta" | "lunga" | "ampia" {
  const m = z.a.busto;
  if (m === "tunica") return "corta";
  if (m === "camicia" || m === "casacca") return "lunga";
  if (m === "veste_lunga") return "ampia";
  if (m === "tradizionale") {
    if (z.s === "elfo" || z.s === "simsui") return "ampia";
    if (z.s === "umano" || z.s === "goblin" || z.s === "ipopul" || z.s === "yuanti" || z.s === "fennir" || z.s === "nano" || z.s === "batrace") return "corta";
  }
  return "nessuna";
}

// Disegna braccia, maniche, guanti e l'attrezzo tipico della specie
function disegnaBraccia(z: Scena) {
  const { t, cx, spalla, anca, ls, gr } = z, fuori = Math.max(ls + 3, z.vita + gr - 1), mn = manica(z), trad = z.a.busto === "tradizionale", mani = tono(z, "mani_colore", "#6E4526");
  const tela = trad && z.s === "nano" ? z.ferro : trad && (z.s === "umano" || z.s === "goblin" || z.s === "ipopul") ? z.bianco : z.stoffa;
  z.zone.braccia = [];
  for (const l of LATI) {
    const a: Punto = [cx + l * (ls - 0.5), spalla + 3.5], g: Punto = [cx + l * fuori, (spalla + anca) / 2 + 2], m: Punto = [cx + l * (fuori - 0.8), anca + 3];
    z.polsi.push(m);
    if (z.s === "aarakocra") {
      // Braccia da uccello: penne lunghe lungo l'avambraccio
      for (let i = 4; i >= 0; i--) {
        const k = i / 4, x = a[0] + (m[0] - a[0]) * k + l * 2, y = a[1] + (m[1] - a[1]) * k;
        ciuffo(z, [x, y], [x + l * 5, y + 8], [x + l * (3 + i * 0.4), y + 17 - i], 3.2, i % 2 ? z.pelle : z.chioma, { scuro: 0.1 });
      }
      arto(t, a, gr + 1.2, g, gr + 0.4, z.pelle, { trama: 0.4 }); arto(t, g, gr, m, gr - 1, z.pelle, { trama: 0.4 });
      if (mn !== "nessuna") arto(t, a, gr + 1.5, mn === "corta" ? [(a[0] + g[0]) / 2, (a[1] + g[1]) / 2] : g, gr + 1, z.stoffa);
      if (z.a.mani !== "nessuno") arto(t, [m[0], m[1] - 6], gr, [m[0], m[1] - 2], gr - 0.6, mani);
      for (const d of [-2, 0, 2]) ciocca(t, m, [m[0] + d, m[1] + 3], [m[0] + d * 1.4, m[1] + 6], 1.7, rampa(t, "#D09A3C"));
      z.zone.braccia.push([(g[0] + m[0]) / 2, (g[1] + m[1]) / 2]);
      continue;
    }
    const pelo = z.s === "simsui" || z.s === "fennir" ? 0.25 : 0;
    arto(t, g, gr - 0.2, m, gr - 0.7, z.pelle, { trama: pelo });
    arto(t, a, gr + 0.7, g, gr, z.pelle, { trama: pelo });
    if (quanto(z, "muscoli") > 0.55 && !pelo) { linea(z, [a[0] - 1, a[1] + 5], [a[0] + 2, a[1] + 6], z.pelle + 2); pixel(t, a[0] - 1, a[1] + 1, z.pelle + 5); }
    if (z.s === "yuanti") scaglie(z, Math.min(g[0], m[0], a[0]) - 7, a[1], Math.max(g[0], m[0], a[0]) + 7, m[1] + 2, 0.35 + quanto(z, "squame") * 0.65);
    if (mn === "corta") arto(t, a, gr + 1, [a[0] + (g[0] - a[0]) * 0.6, a[1] + (g[1] - a[1]) * 0.6], gr + 0.8, tela);
    if (mn === "lunga" || mn === "ampia") arto(t, a, gr + 1, g, gr + 0.5, tela);
    if (mn === "lunga") { arto(t, g, gr + 0.4, [m[0], m[1] - 3], gr - 0.2, tela); linea(z, [m[0] - gr + 1, m[1] - 1], [m[0] + gr - 1, m[1] - 1], z.dett + 3); }
    if (mn === "ampia") poligono(t, [[g[0] - gr, g[1] - 3], [g[0] + gr, g[1] - 3], [g[0] + gr + 1 + l, m[1] - 3], [g[0] - gr - 1 + l, m[1] - 3]], tela);
    if (trad && z.s === "orco") arto(t, [g[0], g[1] + 3], gr + 0.3, [m[0], m[1] - 4], gr, z.ferro);
    ellisse(t, m[0], m[1] + 1, gr - 0.1, gr + 0.2, z.pelle);
    if (z.s === "batrace") for (const d of [-3, 0, 3]) arto(t, [m[0], m[1] + 2], 1.2, [m[0] + d, m[1] + 7], 1.4, z.pelle);
    z.zone.braccia.push(mn === "corta" ? [g[0], g[1] + 4] : [(a[0] + g[0]) / 2, (a[1] + g[1]) / 2 + 2]);
    // Mani: polsini, fasce o mezzi guanti
    if (z.a.mani === "polsini") arto(t, [g[0], g[1] + 4], gr + 0.4, [m[0], m[1] - 4], gr, mani);
    if (z.a.mani === "fasce") { arto(t, [g[0], g[1] + 5], gr, [m[0], m[1]], gr - 0.2, mani); for (let y = Math.round(g[1]) + 3; y < m[1]; y += 2) linea(z, [m[0] - gr + 2, y], [m[0] + gr - 2, y + 1], mani + 2); }
    if (z.a.mani === "mezzi_guanti") { arto(t, [m[0], m[1] - 3], gr, [m[0], m[1] + 1], gr, mani); ellisse(t, m[0], m[1] + 3.5, gr - 1, 1.8, z.pelle, { bordo: false }); }
    // Spallacci dell'abito tradizionale
    if (trad && z.s === "umano") ellisse(t, a[0] + l, a[1] - 1, gr + 1.8, gr + 0.8, z.ferro);
    if (trad && z.s === "orco") {
      ellisse(t, a[0] + l, a[1] - 1, gr + 2, gr + 0.6, z.ferro);
      for (const d of [-2, 3]) ciocca(t, [a[0] + l * d, a[1] - 5], [a[0] + l * (d + 1), a[1] - 8], [a[0] + l * (d + 3), a[1] - 11], 2, z.bianco);
    }
    disegnaAttrezzo(z, l, m);
  }
}

// Disegna l'attrezzo in mano: martello dei Nani, chiave dei Goblinidi, pennello dei Simsui
function disegnaAttrezzo(z: Scena, l: Lato, m: Punto) {
  const { t, gr } = z;
  if (z.s === "nano" && l === 1) {
    arto(t, [m[0] + 5, m[1] - 24], 1.7, [m[0] + 1, m[1] + 7], 1.7, z.cuoio);
    poligono(t, [[m[0] - 3, m[1] - 33], [m[0] + 13, m[1] - 33], [m[0] + 13, m[1] - 23], [m[0] - 3, m[1] - 23]], z.ferro);
  } else if (z.s === "goblin" && l === 1) {
    arto(t, [m[0] + 1, m[1] - 8], 1.6, [m[0] + 1, m[1] + 5], 1.6, z.ferro);
    ellisse(t, m[0] + 1, m[1] - 11, 4, 4, z.ferro, {}, (x, y) => !(Math.abs(x - m[0] - 1) < 1.5 && y < m[1] - 10));
  } else if (z.s === "simsui" && l === -1) {
    arto(t, [m[0] - 1, m[1] - 9], 0.8, [m[0], m[1] + 6], 0.8, z.cuoio);
    ciocca(t, [m[0] - 1, m[1] - 8], [m[0] - 3, m[1] - 12], [m[0] - 1, m[1] - 16], 2, z.dett);
  } else return;
  ellisse(t, m[0], m[1] + 1, gr, gr, z.pelle);
}

// ── Testa ─────────────────────────────────────────────────────

// Disegna un orecchio secondo la specie e segna dove va l'orecchino
function disegnaOrecchio(z: Scena, l: Lato) {
  const { t, cx, ty, rx, ry } = z, x = cx + l * (rx - 1), rosa = rampa(t, "#C98A86");
  const dim = quanto(z, "orecchie_dim"), alte = quanto(z, "orecchie_alte") * 2 - 1;
  let buco: Punto = [x + l * 1.5, ty + 7];
  if (z.s === "elfo") {
    const lung = 7 + dim * 12;
    ciocca(t, [x, ty + 4], [x + l * lung * 0.45, ty + 1 - alte * 2], [x + l * lung, ty - 5 - alte * 8], 3.6, z.pelle);
    buco = [x + l * 2, ty + 8];
  } else if (z.s === "goblin") {
    const lung = 9 + dim * 14, su = ty - 5 - alte * 7;
    ciocca(t, [x, ty + 2], [x + l * lung * 0.5, ty + 1], [x + l * lung, su], 5.5, z.pelle);
    ciocca(t, [x + l * 2, ty + 2], [x + l * lung * 0.5, ty + 1], [x + l * lung * 0.78, (ty + su) / 2 + 1], 2.4, rosa, { bordo: false });
    buco = [x + l * lung * 0.4, ty + 6];
  } else if (z.s === "simsui" || z.s === "fennir") {
    const g = 0.7 + dim * 1.05, w = 6.2 * (0.7 + g * 0.3), bx = cx + l * (rx * 0.6);
    ciocca(t, [bx, ty - ry * 0.45], [bx + l * 2 * g, ty - ry - 5 * g], [bx + l * 5 * g, ty - ry - 9 * g], w, z.pelle, { punta: 1.5, trama: 0.2 });
    ciocca(t, [bx + l, ty - ry * 0.5], [bx + l * 2 * g, ty - ry - 3 * g], [bx + l * 4.4 * g, ty - ry - 6.5 * g], w * 0.53, z.s === "fennir" ? rosa : z.pelle2, { punta: 1.5, bordo: false });
    buco = [bx + l * (w + 0.5), ty - ry - 1];
  } else if (z.s === "egitauro") {
    ciocca(t, [x, ty + 2], [x + l * 5, ty + 2], [x + l * 9, ty + 6], 3.4, z.pelle); buco = [x + l * 5, ty + 6];
  } else if (z.s === "orco") {
    ciocca(t, [x, ty + 3], [x + l * 4, ty + 1], [x + l * (4 + dim * 8), ty - 3 - alte * 4], 3.4, z.pelle);
  } else if (z.s !== "batrace" && z.s !== "aarakocra") ellisse(t, x + l * 0.5, ty + 3, 3, 4, z.pelle);
  z.orecchini[l < 0 ? 0 : 1] = buco;
}

// Prepara il colore di un occhio, schiarito se è velato
export function iride(z: Scena, l: Lato): number {
  const primo = coloreDi(z.s, z.a, "occhi") ?? "#8A5630", c = l < 0 ? primo : coloreDi(z.s, z.a, "occhio_destro") ?? primo;
  return rampa(z.t, mescolaHex(c, "#C9CFD6", quanto(z, "opacita", 0) * 0.85), "iride" + l);
}

// Disegna un occhio con forma, dimensione e distanza scelte; "chiuso" lascia solo la palpebra abbassata
function disegnaOcchio(z: Scena, l: Lato, chiuso = false) {
  const { t, cx, ty, bianco } = z, f = z.a.occhi_forma, dim = quanto(z, "occhi_dim"), i = iride(z, l), velo = quanto(z, "opacita", 0) > 0.6;
  let w = dim < 0.25 ? 3 : dim > 0.8 ? 5 : 4, h = 3 + Math.round(dim * 3.4);
  if (f === "allungati") { w += 1; h -= 1; } else if (f === "stretti") h = Math.max(2, h - 2); else if (f === "tondi") { w = Math.max(4, w); h = Math.max(4, h); }
  const dentro = Math.round(cx + l * (2.6 + quanto(z, "occhi_dist") * 2.6)), y0 = Math.round(ty + 7 - h);
  if (chiuso) { for (let k = 0; k <= w; k++) pixel(t, dentro + l * k, y0 + h - (k === 0 || k === w ? 2 : 1), 1); return; }
  const serpe = z.s === "yuanti", larga = Math.min(3, w - 1);
  for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) {
    const x = dentro + l * k, inIride = k < larga, tondo = f === "tondi" && (j === 0 || j === h - 1) && (k === 0 || k === w - 1);
    if (tondo) continue;
    let c = inIride || serpe ? i + (j === 0 ? 1 : j < h * 0.55 ? 2 : j === h - 1 ? 4 : 3) : bianco + (j === 0 ? 3 : 4);
    if (k === (larga >> 1) && (serpe || (j > 0 && j < h - 1))) c = velo ? i + 3 : 1;
    pixel(t, x, y0 + j, c);
  }
  // Riflesso di luce, sempre in alto a sinistra
  if (!velo && h > 2) pixel(t, Math.min(dentro, dentro + l * (larga - 1)), y0 + (h > 3 ? 1 : 0), bianco + 5);
  // Palpebra e ciglia
  if (f === "socchiusi") for (let j = 0; j < Math.ceil(h * 0.4); j++) for (let k = 0; k < w; k++) pixel(t, dentro + l * k, y0 + j, z.pelle + 2);
  const yl = f === "socchiusi" ? y0 + Math.ceil(h * 0.4) - 1 : y0 - 1;
  for (let k = f === "tondi" ? 1 : 0; k < w; k++) pixel(t, dentro + l * k, yl, 1);
  pixel(t, dentro + l * w, yl + 1, 1);
  if (f === "allungati") pixel(t, dentro + l * (w + 1), yl, 1);
  if (z.donna) { pixel(t, dentro + l * w, yl, 1); pixel(t, dentro + l * (w + 1), yl - (f === "allungati" ? 1 : 0), 1); }
  for (let k = 1; k < w - 1; k++) if (tonoIn(z, dentro + l * k, y0 + h, z.pelle)) pixel(t, dentro + l * k, y0 + h, z.pelle + 2);
}

// Disegna un sopracciglio con forma, foltezza, lunghezza e colore propri
function disegnaSopracciglio(z: Scena, l: Lato) {
  const f = z.a.sopracciglia, n = 3 + Math.round(quanto(z, "soprac_lunghe") * 5), spesso = 1 + Math.round(quanto(z, "soprac_folte") * 2);
  if (f === "nessuna") return;
  const colore = coloreDi(z.s, z.a, "soprac_colore"), c = colore ? rampa(z.t, colore, "soprac") : z.chioma;
  const y = Math.round(z.ty + 2 - Math.round(quanto(z, "occhi_dim") * 3.4)), x0 = z.cx + l * (3 + Math.round(quanto(z, "occhi_dist") * 2));
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), dy = f === "arcuate" ? (k < 0.2 || k > 0.8 ? 0 : -1) : f === "arrabbiate" ? 1 - Math.round(k * 2) : f === "tristi" ? -1 + Math.round(k * 2) : 0;
    for (let d = 0; d < (k > 0.8 ? 1 : spesso); d++) pixel(z.t, x0 + l * i, y + dy - d, c + (d ? 2 : 1));
  }
}

// Disegna il naso scelto
function disegnaNaso(z: Scena) {
  const { t, cx, ty, pelle: p } = z, d = quanto(z, "naso_dim"), f = z.a.naso, w = 1 + Math.round(d * 2), h = 2 + Math.round(d * 3), y = ty + 7;
  if (z.s === "goblin" || f === "a_punta") {
    const lungo = z.s === "goblin" && f === "a_punta" ? 5 + d * 8 : 3 + d * 4;
    ciocca(t, [cx, y - 3], [cx, y], [cx - (z.s === "goblin" ? 2 : 1), y - 3 + lungo], 1.4 + d * 2.2, p); return;
  }
  if (f === "piccolo") { for (let i = 0; i < w; i++) pixel(t, cx + i, y - 1, p + 1); pixel(t, cx - 1, y - 2, p + 4); return; }
  for (let i = 0; i < h; i++) pixel(t, cx + 1 + (f === "aquilino" && i === 1 ? 1 : 0), y - i, p + 2);
  for (let i = 0; i < h - 1; i++) pixel(t, cx, y - i, p + 4);
  const lato = f === "largo" ? w + 1 : 1;
  for (let i = -lato; i <= lato; i++) pixel(t, cx + i, y, p + (Math.abs(i) === lato ? 1 : 2));
  if (f === "largo") { pixel(t, cx - 1, y, p + 4); pixel(t, cx, y, p + 4); pixel(t, cx - lato + 1, y + 1, p + 1); pixel(t, cx + lato - 1, y + 1, p + 1); }
  if (f === "aquilino") pixel(t, cx, y + 1, p + 1);
}

// Disegna la bocca scelta, con zanne o lingua quando la specie le ha
function disegnaBocca(z: Scena) {
  const { t, cx, ty, pelle: p } = z, f = z.a.labbra, w = 1 + Math.round(quanto(z, "labbra_dim") * 4), y = ty + 10;
  const c = coloreDi(z.s, z.a, "labbra_colore"), lab = c ? rampa(t, c, "labbra") + 3 : z.donna ? rampa(t, mescolaHex(coloreDi(z.s, z.a, "pelle") ?? "#E8B08A", "#A8343A", 0.5), "labbra") + 3 : p + 1;
  for (let i = -w; i <= w; i++) {
    const bordo = Math.abs(i) === w, dy = bordo ? (f === "sorriso" ? -1 : f === "broncio" ? 1 : 0) : 0;
    pixel(t, cx + i, y + dy, bordo ? p + 1 : lab);
    if (f === "carnose" && !bordo) { pixel(t, cx + i, y + 1, c || z.donna ? lab + 1 : p + 2); if (i && Math.abs(i) < w - 0.5) pixel(t, cx + i, y - 1, c || z.donna ? lab - 1 : p + 2); }
  }
  if (z.s === "orco") {
    const h = 1.5 + quanto(z, "zanne_dim") * 7;
    for (const l of LATI) {
      if (z.a.zanne === "una_sola" && l === 1) continue;
      ciocca(t, [cx + l * (w + 2), y + 1], [cx + l * (w + 3), y - 1], [cx + l * (w + 3), y - (z.a.zanne === "spezzata" && l === 1 ? 0.5 : h)], 1.8, z.bianco);
      if (z.a.zanne === "ad_anello" && l === -1) linea(z, [cx - w - 4, y - 1], [cx - w - 2, y - 1], z.ferro + 5);
    }
  }
  if (z.s === "yuanti" && z.a.lingua !== "nascosta") { const r = rampa(t, "#B02A3A") + 3; linea(z, [cx, y + 1], [cx, y + 3], r); pixel(t, cx - 1, y + 4, r); pixel(t, cx + 1, y + 4, r); }
}

// Disegna rughe, lentiggini e pori
function disegnaEta(z: Scena) {
  const { cx, ty, pelle: p } = z, r = quanto(z, "rughe", 0), len = quanto(z, "lentiggini", 0), por = quanto(z, "pori", 0);
  // Segna una piega solo dove c'è pelle
  const piega = (a: Punto, b: Punto, tn: number) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let i = 0; i <= n; i++) { const x = Math.round(a[0] + ((b[0] - a[0]) * i) / n), y = Math.round(a[1] + ((b[1] - a[1]) * i) / n); if (tonoIn(z, x, y, p)) pixel(z.t, x, y, p + tn); }
  };
  if (por > 0) for (let y = ty - 11; y < ty + 13; y++) for (let x = cx - 14; x <= cx + 14; x++) { const q = tonoIn(z, x, y, p); if (q > 1 && rumore(x, y + 9) < por * 0.28) pixel(z.t, x, y, p + q - 1); }
  if (len > 0) for (let y = ty + 5; y < ty + 10; y++) for (let x = cx - 12; x <= cx + 12; x++) if (rumore(x + 3, y) < len * 0.42 && tonoIn(z, x, y, p) > 1) pixel(z.t, x, y, p + 1);
  if (r > 0.1) for (const l of LATI) piega([cx + l * 4, ty + 9], [cx + l * 8, ty + 8], 2);
  if (r > 0.3) for (const l of LATI) piega([cx + l * 3, ty + 7], [cx + l * 5, ty + 11], r > 0.7 ? 1 : 2);
  if (r > 0.5) piega([cx - 6, ty - 4], [cx + 6, ty - 4], 2);
  if (r > 0.7) { piega([cx - 5, ty - 6], [cx + 5, ty - 6], 2); for (const l of LATI) { piega([cx + l * 10, ty + 4], [cx + l * 12, ty + 3], 1); piega([cx + l * 10, ty + 6], [cx + l * 12, ty + 7], 1); } }
  if (r > 0.9) { for (const l of LATI) piega([cx + l * 7, ty + 9], [cx + l * 9, ty + 12], 1); piega([cx - 4, ty - 2], [cx + 4, ty - 2], 2); }
}

// Disegna il volto completo secondo la specie; "piatto" lascia fuori ciò che sporge (muso, becco, naso a punta, occhi di rana)
function disegnaViso(z: Scena, piatto = false, chiusi = false) {
  const { t, cx, ty, bianco } = z, muso = quanto(z, "muso_dim", 40);
  if (z.s === "batrace") {
    const g = 0.75 + quanto(z, "occhi_dim") * 0.5;
    if (!piatto) for (const l of LATI) {
      const x = cx + l * 9, y = ty - 9, i = iride(z, l);
      ellisse(t, x, y, 7 * g, 6.6 * g, z.pelle); ellisse(t, x, y + 0.5, 5 * g, 4.8 * g, bianco + 4, { piatto: true }); ellisse(t, x, y + 0.5, 4.1 * g, 3.9 * g, i, { bordo: false, scuro: -0.14 });
      if (quanto(z, "opacita", 0) <= 0.6) { for (let k = -2; k <= 2; k++) { pixel(t, x + k, y + 1, 1); if (Math.abs(k) < 2) pixel(t, x + k, y, 1); } pixel(t, x - 2, y - 2, bianco + 5); pixel(t, x - 1, y - 2, bianco + 5); }
    }
    ellisse(t, cx, ty + 9, 12, 5, z.pelle2, { bordo: false }, (_, y) => y > ty + 4);
    const w = Math.round(6 + muso * 8);
    for (let x = -w; x <= w; x++) if (tonoIn(z, cx + x, ty + 4 - Math.round((x * x) / 60), z.pelle)) pixel(t, cx + x, ty + 4 - Math.round((x * x) / 60), z.pelle);
    for (const l of LATI) pixel(t, cx + l * 2, ty - 2, z.pelle);
    return;
  }
  const volpe = z.s === "simsui" || z.s === "fennir", becco = z.s === "aarakocra" && z.a.variante !== "volto_umano";
  if (volpe) for (const l of LATI) ellisse(t, cx + l * 8, ty + 9, 5, 3.4, z.pelle2, { bordo: false });
  if (becco) for (const l of LATI) ellisse(t, cx + l * 6, ty + 3, 5, 5, z.pelle2, { bordo: false });
  for (const l of LATI) disegnaOcchio(z, l, chiusi);
  if (piatto && (volpe || becco)) return;
  if (volpe) {
    const w = 3.8 + muso * 2.2, h = 3.2 + muso * 2;
    ellisse(t, cx, ty + 9, w, h, z.pelle2);
    const n = Math.round(ty + 9 - h + 1.4);
    for (const [i, j] of [[-1, 0], [0, 0], [1, 0], [0, 1]]) pixel(t, cx + i, n + j, 1);
    pixel(t, cx, n + 2, z.pelle2 + 1);
    for (const [i, j] of [[-2, 3], [-1, 4], [0, 3], [1, 4], [2, 3]]) pixel(t, cx + i, n + j, z.pelle2);
  } else if (becco) {
    const b = tono(z, "becco_colore");
    if (z.a.variante === "colibri") ciocca(t, [cx, ty + 6], [cx - 2 - muso * 3, ty + 9 + muso * 4], [cx - 5 - muso * 9, ty + 12 + muso * 8], 2.6, b);
    else { ciocca(t, [cx, ty + 5], [cx, ty + 9], [cx, ty + 10.5 + muso * 7], 3.6 + muso * 2, b); pixel(t, cx - 1, ty + 6, 1); pixel(t, cx + 2, ty + 6, 1); }
  } else if (z.s === "aarakocra") {
    pixel(t, cx, ty + 7, z.pelle + 1); for (let i = -2; i <= 2; i++) pixel(t, cx + i, ty + 10, z.pelle + (Math.abs(i) === 2 ? 1 : 0));
  } else {
    for (const l of LATI) disegnaSopracciglio(z, l);
    if (!piatto || (z.s !== "goblin" && z.a.naso !== "a_punta")) disegnaNaso(z);
    disegnaBocca(z);
    if (z.s === "yuanti") { const q = quanto(z, "squame"), dentro = 11 - q * 7; scaglie(z, cx - 15, ty - 9, cx - dentro, ty + 12, 0.25 + q * 0.6); scaglie(z, cx + dentro, ty - 9, cx + 15, ty + 12, 0.25 + q * 0.6); }
  }
}

// ── Segni sulla pelle ─────────────────────────────────────────

const DISEGNI: Record<string, string[]> = {
  tribale: ["..#....", ".##..#.", "##..##.", "#..##..", "..##..#", ".##..##", ".#..#.."],
  runa_arcana: ["...#...", "..###..", ".#.#.#.", "...#...", ".#####.", "...#...", "..#.#.."],
  spirale: [".#####.", "#.....#", "#.###.#", "#.#.#.#", "#.#...#", "#..###.", ".#....."],
  fulmine: ["....##.", "...##..", "..##...", ".#####.", "...##..", "..##...", ".#....."],
  fiamma: ["...#...", "..##...", "..###..", ".##.##.", ".#...#.", ".##.##.", "..###.."],
  occhio: [".......", "..###..", ".#...#.", "#..#..#", ".#...#.", "..###..", "...#..."],
};

// Prepara un inchiostro; quelli luminosi brillano e quelli metallici hanno un riflesso
function inchiostro(z: Scena, chiave: string) {
  const id = String(z.a[chiave]), luce = id.endsWith("luminoso"), metallo = id.endsWith("metallico"), c = tono(z, chiave);
  const alone = luce ? rampa(z.t, mescolaHex(coloreDi(z.s, z.a, "pelle") ?? "#888888", coloreDi(z.s, z.a, chiave) ?? "#FFFFFF", 0.42), "alone" + chiave) : 0;
  // Segna un punto: prima l'alone attorno, poi il colore
  return (punti: Punto[]) => {
    if (luce) for (const [x, y] of punti) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sullaPelle(z, x + i, y + j, alone);
    for (const [x, y] of punti) {
      if (luce) { if (tonoIn(z, x, y, alone) || tonoIn(z, x, y, z.pelle)) pixel(z.t, x, y, c + 4); }
      else if (metallo && (Math.round(x) + Math.round(y)) % 4 === 0) sullaPelle(z, x, y, c + 5, false);
      else sullaPelle(z, x, y, c);
    }
  };
}

// Restituisce i punti di un simbolo 7x7 centrato
function punti(disegno: string[], x: number, y: number): Punto[] {
  return disegno.flatMap((r, j) => [...r].flatMap((c, i) => (c === "#" ? [[Math.round(x) + i - 3, Math.round(y) + j - 3] as Punto] : [])));
}

// Trova i centri della zona del corpo scelta
function centri(z: Scena, zona: string): Punto[] {
  const { cx, ty } = z, b = z.zone.braccia ?? [];
  return ({ guancia: [[cx + 9, ty + 7]], fronte: [[cx, ty - 4]], petto: z.zone.petto, braccio_sinistro: [b[0]], braccio_destro: [b[1]], entrambe_le_braccia: b, gambe: z.zone.gambe } as Record<string, Punto[]>)[zona]?.filter(Boolean) ?? [];
}

// Applica tatuaggi, pittura di guerra e tatuaggio del segno; "viso" separa la testa dal resto del corpo
export function disegnaInchiostri(z: Scena, viso: boolean) {
  const { cx, ty } = z, sulViso = (zona: unknown) => zona === "guancia" || zona === "fronte";
  if (z.a.tatuaggio && z.a.tatuaggio !== "nessuno" && sulViso(z.a.tatuaggio_zona) === viso) {
    const segna = inchiostro(z, "tatuaggio_colore"), d = DISEGNI[z.a.tatuaggio] ?? EMBLEMI[z.s];
    for (const [x, y] of centri(z, String(z.a.tatuaggio_zona))) segna(punti(d, x, y));
  }
  if (z.a.accessorio === "tatuaggio" && sulViso(z.a.segno_zona) === viso) {
    const segna = inchiostro(z, "segno_colore");
    for (const [x, y] of centri(z, String(z.a.segno_zona))) segna(punti(EMBLEMI[z.s], x, y));
  }
  if (!viso || !z.a.pittura || z.a.pittura === "nessuna") return;
  const p: Punto[] = [], f = z.a.pittura;
  // Aggiunge i pixel di un rettangolo alla pittura
  const area = (x0: number, y0: number, x1: number, y1: number, regola = (_x: number, _y: number) => true) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (regola(x, y)) p.push([cx + x, ty + y]); };
  if (f === "strisce") for (const l of LATI) for (const y of [7, 10]) area(l < 0 ? -12 : 6, y, l < 0 ? -6 : 12, y + 1);
  if (f === "maschera") area(-14, 1, 14, 7);
  if (f === "meta_volto") area(0, -12, 15, 14);
  if (f === "artigli") for (const x of [-9, -6, -3]) area(-14, -7, 14, 12, (i, j) => Math.abs(i - x - (j + 7) * 0.45) < 0.6);
  if (f === "punti") for (const [x, y] of [[0, -5], [-3, -4], [3, -4], [-6, -3], [6, -3], [-8, 8], [8, 8], [-10, 6], [10, 6], [0, 12]]) p.push([cx + x, ty + y]);
  if (f === "linea_verticale") { area(-1, -12, 1, 14); }
  inchiostro(z, "pittura_colore")(p);
}

// Disegna le cicatrici: fresche sono rosse, rimarginate più chiare della pelle
export function disegnaCicatrici(z: Scena, viso: boolean) {
  const { cx, ty } = z, fonda = quanto(z, "cicatrice_fonda", 40), guarita = quanto(z, "cicatrice_guarita", 70), pelle = coloreDi(z.s, z.a, "pelle") ?? "#E8B08A";
  const chiara = rampa(z.t, mescolaHex("#B0282A", mescolaHex(pelle, "#FFE3D6", 0.55), guarita), "cicatrice") + 3, scura = rampa(z.t, mescolaHex("#5E1018", mescolaHex(pelle, "#5A2A30", 0.45), guarita), "solco") + 3;
  // Traccia un taglio e, se è profondo, il suo solco scuro
  const taglio = (a: Punto, b: Punto) => {
    const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n;
      if (fonda > 0.35 && i > 0 && i < n) sullaPelle(z, x + 1, y, scura, false);
      if (fonda > 0.75 && i > 1 && i < n - 1) sullaPelle(z, x - 1, y, scura, false);
      sullaPelle(z, x, y, chiara, false);
    }
  };
  if (viso) {
    const v = z.a.cicatrice_viso;
    for (const l of LATI) {
      if (v === (l < 0 ? "occhio_sinistro" : "occhio_destro")) taglio([cx + l * 8, ty - 5], [cx + l * 5, ty + 11]);
      if (v === (l < 0 ? "guancia_sinistra" : "guancia_destra")) taglio([cx + l * 12, ty + 6], [cx + l * 5, ty + 10]);
    }
    if (v === "fronte") taglio([cx - 7, ty - 6], [cx + 4, ty - 3]);
    if (v === "labbro") taglio([cx + 3, ty + 7], [cx + 2, ty + 13]);
    if (v === "graffi") for (const d of [0, 4, 8]) taglio([cx - 11 + d, ty - 5], [cx - 5 + d, ty + 10]);
    return;
  }
  const zona = z.a.cicatrice_corpo;
  if (zona && zona !== "nessuna") for (const [x, y] of centri(z, String(zona))) { taglio([x - 3, y - 4], [x + 3, y + 4]); if (fonda > 0.6) taglio([x + 1, y - 4], [x - 2, y + 2]); }
}

// Colora manto, piume o pelle con il motivo scelto
export function disegnaMotivo(z: Scena) {
  const m = z.a.motivo, { cx, ty, ry, piedi, anca } = z;
  if (!bestiale(z.s) || !m || m === "tinta_unita") return;
  const q = quanto(z, "motivo_quanto"), c = tono(z, "motivo_colore");
  ricolora(z, z.pelle, c, (x, y) => {
    const dx = Math.abs(x - cx);
    if (m === "tigrato") return (y + Math.round(dx * 0.45) + Math.round(rumore(x >> 2, 3) * 2)) % (8 - Math.round(q * 3)) < 2 && dx > 2;
    if (m === "maculato") { const gx = Math.floor(x / 5), gy = Math.floor(y / 5); return rumore(gx, gy) < 0.25 + q * 0.5 && Math.hypot(x - gx * 5 - 1.5 - rumore(gx, gy + 7) * 2, y - gy * 5 - 1.5 - rumore(gx + 9, gy) * 2) < 1.5 + rumore(gx + 3, gy + 3); }
    if (m === "pezzato") return Math.sin(x * 0.27 + 1) + Math.sin(y * 0.21 + x * 0.09) > 1.1 - q * 1.6;
    if (m === "calzini") return y > piedi - (piedi - anca) * (0.25 + q * 0.5) || (y > anca - 6 - q * 5 && dx > z.ls - 1);
    if (m === "sfumato") return (y - ty) / (piedi - ty) + rumore(x, y) * 0.22 > 1.05 - q * 0.8;
    return y < ty - ry * (0.75 - q * 0.6) + rumore(x, 5) * 3; // dorso scuro
  });
}

// ── Barba ─────────────────────────────────────────────────────

// Disegna la barba con forma, lunghezza, foltezza e colore propri
function disegnaBarba(z: Scena) {
  const { t, cx, ty, rx, ry } = z, b = String(z.a.barba ?? "nessuna");
  if (z.donna || b === "nessuna") return;
  const colore = coloreDi(z.s, z.a, "barba_colore") ?? mescolaHex(coloreDi(z.s, z.a, "tinta") ?? "#6B4428", "#B9B7B4", quanto(z, "grigio", 0) * 0.85);
  const h = rampa(t, colore, "barba"), L = quanto(z, "barba_lunghezza", 35), F = quanto(z, "barba_folta", 60), giu = ty + ry;
  const mascella = (x: number, y: number) => y > ty + 10 - Math.max(0, Math.abs(x - cx) - 6) * 1.5 && y > ty + 1;
  if (b === "incolta") { for (let y = ty + 2; y < giu; y++) for (let x = cx - 14; x <= cx + 14; x++) if (mascella(x, y + 2) && rumore(x, y) < 0.25 + F * 0.6) sullaPelle(z, x, y, h - 1); return; }
  if (b === "basette") { for (const l of LATI) for (let i = 0; i < 3; i++) ciocca(t, [cx + l * (rx - 2 - i), ty], [cx + l * (rx - 1), ty + 6], [cx + l * (rx - 3 - i * 2), ty + 8 + F * 3], 1.4 + F * 1.6, h); return; }
  if (b === "pizzetto") for (const d of F > 0.5 ? [-2, 2, 0] : [0]) ciocca(t, [cx + d, giu - 3], [cx + d * 0.6 + 1, giu + 1 + L * 4], [cx + d * 0.3, giu + 2 + L * 14], 1.8 + F * 2, h);
  if (b === "curata" || b === "intrecciata" || b === "doppia_treccia") ellisse(t, cx, ty - 0.5, rx + F * 0.8, ry + 0.8 + L * 3 + F, h, {}, mascella);
  if (b === "piena") for (const l of LATI) for (let i = 4; i >= 0; i--) {
    const x = cx + (l * (i * (rx - 2))) / 4;
    ciocca(t, [x, ty + 9 - i * 1.1 + (i < 2 ? 3 : 0)], [x + l * 0.5, giu], [cx + l * i * 1.6, giu + 2 + L * 18 - i * (0.6 + L * 2)], 2 + F * 2, h);
  }
  if (b === "intrecciata" || b === "doppia_treccia") for (const d of b === "intrecciata" ? [0] : [-5, 5]) treccia(z, cx + d, giu + 4, 2 + Math.round(L * 5), 0, h, 2.4 + F * 1.4);
  if (b === "curata" || b === "piena" || b.includes("treccia") || b === "intrecciata") for (let i = -2; i <= 2; i++) pixel(t, cx + i, ty + 10, h);
  if (b === "pizzetto" && F < 0.5) return;
  const lungo = b === "baffi_lunghi" ? 8 + L * 5 : 4 + F * 2 + (b === "baffi" ? L * 3 : 1), cala = b === "baffi_lunghi" ? 6 + L * 12 : 2.5;
  for (const l of LATI) ciocca(t, [cx + l * 0.5, ty + 8.4], [cx + l * lungo * 0.8, ty + 7.5], [cx + l * lungo, ty + 8 + cala], 1.1 + F * 1.2, h);
}

// ── Capelli, creste e copricapi ───────────────────────────────

// Disegna la parte di capelli che sta dietro testa e spalle
function disegnaChiomaDietro(z: Scena) {
  const { t, cx, ty, rx, ry, spalla, chioma: h } = z, st = z.a.stile;
  if (z.s === "yuanti" && z.a.cappuccio !== "nessuno") {
    const k = z.a.cappuccio === "stretto" ? 0.72 : 1, dentro = tono(z, "squame_colore2"), X = (v: number) => cx + v * k;
    poligono(t, [[X(-9), ty - 13], [X(9), ty - 13], [X(21), ty - 3], [X(23), ty + 5], [X(17), ty + 14], [cx + 8, spalla + 6], [cx - 8, spalla + 6], [X(-17), ty + 14], [X(-23), ty + 5], [X(-21), ty - 3]], z.pelle2);
    for (const l of LATI) { poligono(t, [[X(l * 11), ty - 6], [X(l * 18), ty - 1], [X(l * 19.5), ty + 5], [X(l * 14), ty + 12], [X(l * 8), ty + 14]], dentro, { bordo: false, scuro: 0.15 }); for (let i = 0; i < 4; i++) linea(z, [X(l * 11), ty - 3 + i * 4], [X(l * (17 + (i === 1 ? 2 : 0))), ty - 2 + i * 4], dentro + 1); }
  }
  if (z.s === "aarakocra" || z.s === "batrace") return;
  if (st === "lunghi" || st === "lisci") for (const l of LATI) for (let i = 0; i < 4; i++) {
    const liscio = st === "lisci";
    ciuffo(z, [cx + l * (4 + i * 3), ty - 6], [cx + l * (rx + (liscio ? 1 : 3) + i * 0.6), ty + 8], [cx + l * (liscio ? 4 + i * 3.2 : 6 + i * 3.4), spalla + (liscio ? 20 : z.donna ? 15 : 8) - i * 1.5], liscio ? 4.4 : 5, h, { scuro: 0.12, punta: liscio ? 4 : 1.9 });
  }
  if (st === "ricci") for (const l of LATI) for (let i = 0; i < 5; i++) ellisse(t, cx + l * (rx + 1.5 + (i % 2) * 1.6) + z.vento * i * 0.2, ty - 4 + i * 4.6, 5, 4.6, h);
  if (st === "raccolti") { ellisse(t, cx, ty - ry - 4, 5.5, 5, h); ciuffo(z, [cx + 1, ty - ry - 5], [cx + 11, ty - ry - 9], [cx + 14, ty - ry + 3], 3.4, h); }
  if (st === "coda_alta") { for (const d of [0, 3, 6]) ciuffo(z, [cx + 2, ty - ry - 1], [cx + rx + 9 - d, ty - ry - 8 + d], [cx + rx + 8 - d * 0.6, ty + 12 - d], 4.2, h); }
  if (st === "coda_bassa") for (const d of [0, 3]) ciuffo(z, [cx + 5, ty + 5], [cx + rx + 5 - d, ty + 10], [cx + rx + 1 - d, spalla + 18 - d], 4.2, h);
  if (st === "doppio_chignon") for (const l of LATI) ellisse(t, cx + l * 10, ty - ry, 5.6, 5.4, h);
  if (st === "trecce_sottili") for (const l of LATI) for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) ellisse(t, cx + l * (5 + i * 3.4) + z.vento * j * 0.16, ty + 2 + j * 3, 1.7, 1.9, h);
}

// Decide il disegno di calotta, ciocche laterali e frangia per ogni acconciatura
export const TAGLI: Record<string, { lati: number; frangia: "piena" | "corta" | "laterale" | "dritta" | "indietro"; spessore?: number }> = {
  lunghi: { lati: 18, frangia: "piena", spessore: 4 }, lisci: { lati: 20, frangia: "indietro", spessore: 3 }, spettinati: { lati: 7, frangia: "piena" }, ricci: { lati: 0, frangia: "corta" },
  corti: { lati: 5, frangia: "corta" }, caschetto: { lati: 13, frangia: "dritta", spessore: 4.4 }, ciuffo_laterale: { lati: 5, frangia: "laterale" }, raccolti: { lati: 5, frangia: "indietro" },
  coda_alta: { lati: 3, frangia: "indietro" }, coda_bassa: { lati: 8, frangia: "laterale" }, doppio_chignon: { lati: 9, frangia: "piena" }, treccia: { lati: 8, frangia: "indietro" },
  doppia_treccia: { lati: 5, frangia: "indietro" }, trecce_sottili: { lati: 0, frangia: "indietro" }, corona_di_trecce: { lati: 4, frangia: "indietro" },
};

// Disegna la chioma davanti secondo l'acconciatura
function disegnaChioma(z: Scena) {
  const { t, cx, ty, rx, ry, chioma: h } = z, st = String(z.a.stile), volpe = z.s === "simsui" || z.s === "fennir";
  if (z.s === "yuanti" && st === "calvo") { testaDiSquame(z); return; }
  if (st === "nessuno" || st === "calvo") return;
  if (z.s === "batrace") return;
  if (z.s === "aarakocra") { disegnaCresta(z); return; }
  const rasati = st === "rasati", lati = st === "rasati_ai_lati", moicano = st === "cresta";
  // Calotta di capelli attaccata alla testa
  if (!volpe) ellisse(t, cx, ty - 1.5, rx + (rasati || lati || moicano ? 0.3 : 1.8), ry + (rasati || lati || moicano ? 0.6 : 2.2), h,
    { trama: rasati || lati || moicano ? 0.25 : 0, scuro: rasati || lati || moicano ? 0.18 : 0 },
    (x, y) => y < ty - 5 + Math.abs(x - cx) * (Math.abs(x - cx) > rx - 3 ? 0.7 : 0.1) && !(moicano && rumore(x, y) < 0.55));
  if (rasati) return;
  if (moicano) {
    for (let i = 4; i >= 0; i--) ciuffo(z, [cx - 4 + i * 2, ty - ry + 5], [cx - 7 + i * 3, ty - ry - 5], [cx - 9 + i * 5, ty - ry - 10 + Math.abs(i - 1.5) * 2], 3.6, h);
    ciuffo(z, [cx, ty - ry + 1], [cx - 3, ty - ry + 4], [cx - 4, ty - ry + 9], 3, h); return;
  }
  if (lati) { for (let i = 3; i >= 0; i--) ciuffo(z, [cx + 4 - i, ty - ry + 1], [cx - 4 - i * 3, ty - ry - 5 + i], [cx - 9 - i * 1.6, ty - 5 + i * 1.5], 4.4, h); return; }
  const g = TAGLI[st] ?? TAGLI.corti;
  if (!volpe && g.lati) for (const l of LATI) ciuffo(z, [cx + l * (rx - 4), ty - 9], [cx + l * (rx + 4), ty - 1], [cx + l * (rx - (st === "caschetto" ? 2 : 0.5)), ty + g.lati], g.spessore ?? 3.4, h, { punta: st === "caschetto" || st === "lisci" ? 5 : 1.9 });
  if (volpe && st === "lunghi") for (const l of LATI) ciuffo(z, [cx + l * (rx - 5), ty - 9], [cx + l * (rx + 3), ty], [cx + l * (rx - 1), ty + 16], 3.4, h);
  if (st === "spettinati") for (const [x, y, dx, dy] of [[-10, -5, -8, -3], [10, -5, 9, -3], [-8, -10, -8, -7], [8, -10, 9, -6], [-3, -12, -5, -8], [4, -12, 4, -8], [0, -12, 0, -6]]) {
    const giu = volpe ? 2 : 0;
    ciuffo(z, [cx + x * 0.8, ty + y + giu], [cx + x + dx * 0.4, ty + y + dy + giu], [cx + x + dx, ty + y + dy * 0.8 + giu], volpe ? 3.4 : 4.6, h);
  }
  if (st === "ricci") for (const [x, y] of [[-12, -5], [12, -5], [-10, -10], [10, -10], [-5, -14], [5, -14], [0, -15], [-8, -6], [8, -6], [-3, -9], [3, -9]]) ellisse(t, cx + x, ty + y, 4.6, 4.2, h);
  disegnaFrangia(z, g.frangia, volpe);
  if (st === "raccolti" || st === "coda_alta") poligono(t, [[cx - 3.5, ty - ry - 2], [cx + 3.5, ty - ry - 2], [cx + 3.5, ty - ry + 1], [cx - 3.5, ty - ry + 1]], z.cuoio);
  if (st === "treccia") treccia(z, cx + rx - 1, ty + 9, 6, -1, h);
  if (st === "doppia_treccia") for (const l of LATI) treccia(z, cx + l * (rx - 1), ty + 7, 6, -l, h, 3.1);
  if (st === "corona_di_trecce") for (let i = 0; i <= 8; i++) { const an = Math.PI * (1 + i / 8); ellisse(t, cx + Math.cos(an) * (rx + 0.5), ty - 3 + Math.sin(an) * (ry - 1), 3.3, 3, h); }
}

// Disegna la frangia sulla fronte
function disegnaFrangia(z: Scena, tipo: string, volpe: boolean) {
  const { cx, ty, ry, chioma: h } = z;
  if (tipo === "indietro") { for (const l of LATI) for (let i = 2; i >= 0; i--) ciuffo(z, [cx + l * 0.5, ty - ry + 0.5], [cx + l * (5 + i * 3), ty - ry + 1], [cx + l * (4 + i * 4), ty - 5 + i * 1.6], 3.4, h); return; }
  if (tipo === "laterale") { for (let i = 4; i >= 0; i--) ciuffo(z, [cx + 7 - i * 0.6, ty - ry + 1], [cx + 1 - i * 3, ty - ry], [cx - 1 - i * 2.8, ty - 3 + i * 1.2], 3.9, h); ciuffo(z, [cx + 6, ty - ry + 1], [cx + 11, ty - ry + 3], [cx + 12, ty - 2], 3.6, h); return; }
  if (tipo === "dritta") { for (let i = -3; i <= 3; i++) ciuffo(z, [cx + i * 2.2, ty - ry + 1], [cx + i * 3.6, ty - ry + 3], [cx + i * 3.7, ty - 1.5], 3, h, { punta: 6 }); return; }
  const punte = tipo === "corta" ? [[-9, -4], [-5, -5], [0, -6], [5, -5], [9, -4]] : [[-11, 1], [-7, -2], [-2, -3], [3, -4], [8, -2], [11, 1]];
  for (const [i, [x, y]] of punte.entries()) ciuffo(z, [cx + x * 0.45 + 1, ty - ry + 1], [cx + x * 1.05, ty - ry + 2], [cx + x - (i % 2), ty + y - (volpe ? 1 : 0)], 3.9, h);
}

// Copre la testa degli Yuan-ti senza capelli con una calotta di squame
function testaDiSquame(z: Scena) {
  const { t, cx, ty, rx, ry, pelle2: h } = z, r = tono(z, "squame_colore2");
  const testa = (x: number, y: number) => y < ty - 4 + Math.max(0, 4 - Math.abs(x - cx)) + Math.max(0, Math.abs(x - cx) - rx + 4) * 2;
  ellisse(t, cx, ty - 1.5, rx + 1.4, ry + 2, h, {}, testa);
  for (let y = Math.round(ty - ry); y < ty + 2; y += 2) for (let x = cx - 14; x <= cx + 14; x++) {
    const p = tonoIn(z, x, y, h);
    if (p > 1 && testa(x, y + 1) && (x + (y % 4 < 2 ? 0 : 2)) % 4 === 0) pixel(t, x, y, rumore(x, y) > 0.6 ? r + p : h + p - 1);
  }
}

// Disegna creste di piume, pinne e spine
function disegnaCresta(z: Scena) {
  const { t, cx, ty, rx, ry, chioma: h } = z, st = String(z.a.stile), k0 = 0.5 + quanto(z, "cresta_dim");
  if (z.s === "batrace") {
    if (st === "pinna") for (let i = -3; i <= 3; i++) ciocca(t, [cx + i * 1.4, ty - 9], [cx + i * 2, ty - 14], [cx + i * 2.6, ty - 11 - (10 - Math.abs(i) * 2) * k0], 2.6, h, { punta: 4 });
    if (st === "spine") for (let i = -2; i <= 2; i++) ciocca(t, [cx + i * 2, ty - 10], [cx + i * 3, ty - 14], [cx + i * 4, ty - 11 - (10 - Math.abs(i) * 3) * k0], 2, h);
    return;
  }
  const n = st === "bassa" ? 5 : 7, alt = ({ alta: 15, ventaglio: 12, all_indietro: 10, bassa: 5 }[st] ?? 12) * k0;
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1)) * 2 - 1, ap = st === "ventaglio" ? 20 : st === "alta" ? 9 : 13, sp = st === "all_indietro" ? 11 * k0 : 0;
    ciuffo(z, [cx + k * 7, ty - ry + 5 + Math.abs(k) * 3], [cx + k * ap * 0.7, ty - ry - alt * 0.5], [cx + k * ap + sp, ty - ry - alt * (1 - Math.abs(k) * 0.45) + 2], 3.6, i % 2 ? h : z.pelle, { punta: 2.6 });
  }
}

// Disegna le piume attorno al volto degli Aarakocra
function piumeVolto(z: Scena) {
  const { t, cx, ty, rx, ry } = z;
  for (let i = -2; i <= 2; i++) ciocca(t, [cx + i * 4, ty - ry + 1], [cx + i * 5, ty - ry + 4], [cx + i * 4.6, ty - 3 - Math.abs(i)], 3, z.pelle, { trama: 0.2 });
  for (const l of LATI) for (let i = 0; i < 3; i++) ciocca(t, [cx + l * (rx - 2), ty - 4 + i * 4], [cx + l * (rx + 2), ty + i * 4], [cx + l * (rx + 3 - i), ty + 5 + i * 5], 3, z.pelle, { trama: 0.2 });
}

// Aggiunge ai capelli mèches, sfumatura alle punte e ingrigimento
export function coloraChioma(z: Scena) {
  if (bestiale(z.s)) return;
  const h = z.chioma, alto = z.ty - z.ry - 6;
  let basso = alto;
  for (let i = 0; i < z.t.px.length; i++) { const p = z.t.px[i] - h; if (p >= 0 && p < 6) basso = Math.max(basso, Math.floor(i / z.t.w)); }
  const meches = coloreDi(z.s, z.a, "meches"), punte = coloreDi(z.s, z.a, "punte"), grigio = quanto(z, "grigio", 0);
  const cm = meches ? rampa(z.t, meches, "meches") : 0, cp = punte ? rampa(z.t, punte, "punte") : 0, cg = grigio > 0 ? rampa(z.t, "#B9B7B4", "grigio") : 0;
  const qm = 0.12 + quanto(z, "meches_quante", 40) * 0.6, qp = 0.12 + quanto(z, "punte_quanto", 40) * 0.7;
  ricolora(z, h, h, (x, y) => {
    const i = y * z.t.w + x, p = z.t.px[i] - h;
    if (cp && (y - alto) / Math.max(1, basso - alto) + (rumore(x, y) - 0.5) * 0.16 > 1 - qp) z.t.px[i] = cp + p;
    else if (cm && rumore(x >> 1, 11) < qm) z.t.px[i] = cm + p;
    if (cg && rumore(x, y >> 2) < grigio) z.t.px[i] = cg + p;
    return false;
  });
}

// Disegna corna e occhiali
function disegnaSopraTesta(z: Scena) {
  const { t, cx, ty, rx, ry } = z, tr = z.a.corna;
  if (tr && tr !== "nessuna") {
    const osso = tono(z, "corna_colore"), g = 0.55 + quanto(z, "corna_dim", 60) * 0.65;
    for (const l of LATI) {
      const x = cx + l * 6, y = ty - ry + 2;
      if (tr === "dritte") ciocca(t, [x, y], [x + l * 2 * g, y - 9 * g], [x + l * 7 * g, y - 17 * g], 3.8, osso);
      else if (tr === "corte") ciocca(t, [x, y], [x + l * 2, y - 4 * g], [x + l * 4 * g, y - 9 * g], 3.4, osso);
      else if (tr === "curve") ciocca(t, [x, y], [x + l * 8 * g, y - 18 * g], [x + l * 17 * g, y + 1], 4.2, osso);
      else {
        const ox = cx + l * (rx + 1), oy = ty - (z.s === "fennir" ? 1 : 4);
        for (let i = 0; i <= 15; i++) { const an = -2.2 + i * 0.36, r = (8.5 - i * 0.36) * g, w = (3.6 - i * 0.14) * g; ellisse(t, ox + l * Math.cos(an) * r, oy + Math.sin(an) * r, w, w, osso, { bordo: i % 2 === 0 }); }
      }
    }
  }
  const oc = z.a.occhiali;
  if (z.s === "goblin" && oc !== "nessuno") {
    const su = oc === "sulla_fronte", y = su ? ty - 7 : ty + 4, vetro = tono(z, "lenti"), ottone = rampa(t, "#94783C");
    linea(z, [cx - rx, y - 1], [cx + rx, y - 1], z.cuoio + 2, 2);
    for (const l of oc === "monocolo" ? ([1] as Lato[]) : LATI) {
      ellisse(t, cx + l * 6, y, 5.6, 5.2, ottone); ellisse(t, cx + l * 6, y, 3.6, 3.3, vetro, { bordo: false });
      if (!su) { const i = iride(z, l) + 3; for (const [a, b, c] of [[0, 0, 1], [0, 1, 1], [1, 0, i], [1, 1, i], [-1, 0, i], [-1, 1, i], [0, -1, i], [0, 2, i]]) pixel(t, cx + l * 6 + a, y + b, c); }
      pixel(t, cx + l * 6 - 2, y - 2, z.bianco + 5); pixel(t, cx + l * 6 - 1, y - 2, z.bianco + 5);
    }
  }
}

// Disegna bandana, cappuccio o cappello
function disegnaCopricapo(z: Scena) {
  const { t, cx, ty, rx, ry, spalla } = z, m = z.a.testa;
  if (!m || m === "nessuno") return;
  const c = tono(z, "testa_colore"), rana = z.s === "batrace";
  if (m === "bandana") {
    // Ai Batraci copre tutta la testa fino agli occhi, che le stanno sopra; agli altri cinge la fronte
    const y = rana ? ty - 2 : ty - 5;
    if (rana) ellisse(t, cx, ty - 0.5, rx + 1, ry + 1, c, {}, (_, yy) => yy <= y);
    ellisse(t, cx, ty - 1.5, rx + 1.6, ry + 2, c, { scuro: rana ? 0.2 : 0 }, (_, yy) => yy >= y - (rana ? 2 : 4) && yy <= y + 1);
    for (const d of [0, 3]) ciuffo(z, [cx + rx, y - 1], [cx + rx + 4, y + d], [cx + rx + 6 - d, y + 9 + d], 2.6, c);
  } else if (m === "cappuccio") {
    ellisse(t, cx, ty - 1, rx + 4.5, ry + 5, c, {}, (x, y) => ((x - cx) / (rx - 1)) ** 2 + ((y - ty - 3) / (ry - 1.5)) ** 2 > 1 && y < spalla + 2);
    for (const l of LATI) ciocca(t, [cx + l * (rx + 1), spalla - 3], [cx + l * 8, spalla + 3], [cx, spalla + 5], 3, c);
  } else {
    ellisse(t, cx, ty - ry + 1, rx - 2, 8, c, { trama: 0.25 }, (_, y) => y < ty - ry + 5);
    ellisse(t, cx, ty - ry + 5, rx + 9, 4, c, { trama: 0.3 });
    linea(z, [cx - rx + 4, ty - ry + 2], [cx + rx - 4, ty - ry + 2], z.cuoio + 2, 2);
  }
}

// ── Accessorio del segno zodiacale ────────────────────────────

// Stampa un gioiello centrato in un punto, con un filo scuro attorno che lo stacca da qualsiasi vestito
export function gioiello(z: { t: Tela; s: Specie; a: Aspetto }, nome: string, x: number, y: number) {
  const righe = GIOIELLI[nome], m = tono(z, "metallo"), p = tono(z, "pietra"), x0 = Math.round(x - (righe[0].length - 1) / 2), y0 = Math.round(y - (righe.length - 1) / 2);
  const col: Record<string, number> = { "#": m + 4, o: m + 2, P: p + 3, L: p + 5 };
  righe.forEach((r, j) => [...r].forEach((c, i) => { if (col[c]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pixel(z.t, x0 + i + a, y0 + j + b, 1); }));
  timbro(z.t, righe, x0, y0, col);
}

// Disegna sul ritratto il gioiello scelto, piccolo per non coprire il personaggio
export function disegnaAccessorio(z: Scena) {
  const { t, cx, spalla, ty, anca } = z, tipo = z.a.accessorio;
  if (tipo === "nessuno" || tipo === "tatuaggio") return;
  const m = tono(z, "metallo"), g = tono(z, "pietra");
  if (tipo === "collana") {
    const y = Math.max(spalla + 4, Math.round(ty + z.ry) + 1) + (z.s === "batrace" ? 2 : 0);
    for (const l of LATI) linea(z, [cx + l * 6, spalla], [cx + l, y + 1], m + (l < 0 ? 4 : 3));
    gioiello(z, "pendente", cx, y + 3);
  }
  if (tipo === "anello") { const [x, y] = z.polsi[1]; gioiello(z, "anello", x, y + 3); }
  if (tipo === "orecchino" || tipo === "due_orecchini") for (const l of tipo === "orecchino" ? ([1] as Lato[]) : LATI) {
    const [x, y] = z.orecchini[l < 0 ? 0 : 1] ?? [cx + l * z.rx, ty + 6];
    gioiello(z, "orecchino", x, y + 1);
  }
  if (tipo === "spilla") gioiello(z, "spilla", cx - z.ls * 0.62, spalla + 4);
  if (tipo === "bracciale") { const [x, y] = z.polsi[0], w = Math.round(z.gr - 0.6); for (let i = -w; i <= w; i++) if (t.px[Math.round(y - 3) * t.w + Math.round(x + i)] > 1) { pixel(t, x + i, y - 3, m + 4); pixel(t, x + i, y - 2, m + 2); } pixel(t, x, y - 3, g + 5); pixel(t, x, y - 2, g + 3); }
  if (tipo === "fibbia") gioiello(z, "fibbia", cx, anca - 1);
  if (tipo === "diadema") {
    for (let x = -Math.round(z.rx) + 1; x <= z.rx - 1; x++) pixel(t, cx + x, ty - 5 - Math.round((x * x) / 70), m + 4);
    gioiello(z, "gemma", cx, ty - 5);
  }
}

// ── Composizione ──────────────────────────────────────────────

// Disegna tutti gli strati, dal fondo al primo piano; "vento" sposta capelli, code e piume
export function disegnaRitratto(specie: Specie, scelte: Aspetto, vento = 0): Tela {
  const aspetto = aspettoCompleto(specie, scelte), z = preparaScena(specie, aspetto, vento), { t, cx, ty, rx, ry, spalla } = z;
  const pelo = specie === "simsui" || specie === "fennir" ? 0.15 : 0;
  disegnaDietro(z);
  disegnaChiomaDietro(z);
  disegnaGambe(z);
  disegnaGonna(z);
  disegnaBusto(z);
  disegnaBraccia(z);
  arto(t, [cx, spalla - 5], 4, [cx, spalla], 4.6 + quanto(z, "muscoli") * 1.2, z.pelle);
  disegnaInchiostri(z, false);
  disegnaCicatrici(z, false);
  if (aspetto.accessorio === "fibbia" || aspetto.accessorio === "spilla" || aspetto.accessorio === "anello" || aspetto.accessorio === "bracciale") disegnaAccessorio(z);
  for (const l of LATI) disegnaOrecchio(z, l);
  ellisse(t, cx, ty, rx, ry, z.pelle, { trama: pelo });
  if (specie === "aarakocra") piumeVolto(z);
  disegnaMotivo(z);
  if (!bestiale(specie)) { disegnaEta(z); disegnaInchiostri(z, true); }
  else if (aspetto.accessorio === "tatuaggio") disegnaInchiostri(z, true);
  if (specie === "batrace") { disegnaCopricapo(z); disegnaCresta(z); } // gli occhi sporgono sopra bandana e cresta
  disegnaViso(z);
  disegnaCicatrici(z, true);
  disegnaBarba(z);
  if (aspetto.accessorio === "collana") disegnaAccessorio(z);
  disegnaChioma(z);
  coloraChioma(z);
  if (specie === "elfo" && aspetto.testa !== "cappuccio") for (const l of LATI) disegnaOrecchio(z, l);
  if (specie !== "batrace") disegnaCopricapo(z);
  disegnaSopraTesta(z);
  if (aspetto.accessorio === "diadema" || aspetto.accessorio === "orecchino" || aspetto.accessorio === "due_orecchini") disegnaAccessorio(z);
  contorno(t);
  return t;
}

export type Strati = { z: Scena; corpo: Uint8Array; viso: Uint8Array; visoChiuso: Uint8Array };

// Prepara i pezzi piatti con cui rivestire la figura del mondo: busto con i vestiti e volto, a occhi aperti e chiusi
export function stratiFigura(specie: Specie, scelte: Aspetto): Strati {
  const z = preparaScena(specie, aspettoCompleto(specie, scelte), 0), { t, cx, ty, rx, ry } = z, acc = z.a.accessorio;
  // Disegna un pezzo su un foglio pulito, con la stessa tavolozza degli altri
  const strato = (disegna: () => void) => { t.px = new Uint8Array(t.w * t.h); disegna(); return t.px; };
  // Disegna il volto; gli occhiali dei Goblinidi restano, corna e capelli no
  const volto = (chiusi: boolean) => strato(() => {
    ellisse(t, cx, ty, rx, ry, z.pelle);
    if (!bestiale(specie)) { disegnaEta(z); disegnaInchiostri(z, true); } else if (acc === "tatuaggio") disegnaInchiostri(z, true);
    disegnaViso(z, true, chiusi);
    disegnaCicatrici(z, true);
    disegnaSopraTesta({ ...z, a: { ...z.a, corna: "nessuna" } });
  });
  const corpo = strato(() => {
    disegnaGonna(z); disegnaBusto(z); disegnaInchiostri(z, false); disegnaCicatrici(z, false);
  });
  return { z, corpo, viso: volto(false), visoChiuso: volto(true) };
}

const memoria = new Map<string, string>();

// Restituisce il ritratto come immagine PNG; quelli già disegnati restano in memoria
export function ritrattoPng(specie: Specie, aspetto: Aspetto, scala = 1, vento = 0): string {
  const chiave = specie + scala + vento + JSON.stringify(aspetto);
  let png = memoria.get(chiave);
  if (!png) {
    png = inPng(disegnaRitratto(specie, aspetto, vento), scala);
    if (memoria.size > 60) memoria.clear();
    memoria.set(chiave, png);
  }
  return png;
}

// Dice a che altezza sta la testa (0 = in alto, 1 = in basso), per l'ingrandimento sul volto
export function altezzaTesta(specie: Specie, aspetto: Aspetto): number {
  return preparaScena(specie, aspettoCompleto(specie, aspetto), 0).ty / ALTEZZA;
}

export const PROPORZIONE = LARGHEZZA / ALTEZZA;
