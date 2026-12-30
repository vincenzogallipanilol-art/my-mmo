// ─────────────────────────────────────────────────────────────
// ACCESSORIO — disegna in grande l'accessorio del segno zodiacale per il riquadro della creazione
// ─────────────────────────────────────────────────────────────

import { type Aspetto, type Specie, EMBLEMI, aspettoCompleto, coloreDi } from "../data/aspetto";
import { type Punto, type Tela, contorno, ellisse, inPng, mescolaHex, nuovaTela, pixel, poligono, rampa } from "./pixel";

const LATO = 48, C = LATO / 2; // misura del disegno e suo centro

// Stampa il simbolo del segno centrato in un punto; "grande" raddoppia ogni quadretto
function simbolo(t: Tela, specie: Specie, x: number, y: number, colore: number, grande = false) {
  const k = grande ? 2 : 1, x0 = Math.round(x - 3.5 * k), y0 = Math.round(y - 3.5 * k);
  EMBLEMI[specie].forEach((riga, j) => [...riga].forEach((c, i) => {
    if (c === "#") for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) pixel(t, x0 + i * k + a, y0 + j * k + b, colore);
  }));
}

// Disegna un medaglione: bordo di metallo, pietra e simbolo del segno in rilievo
function medaglione(t: Tela, specie: Specie, x: number, y: number, r: number, metallo: number, pietra: number, chiaro: number, grande = true) {
  ellisse(t, x, y, r, r, metallo); ellisse(t, x, y, r - 2.5, r - 2.5, pietra);
  simbolo(t, specie, x + 1, y + 1, pietra, grande); simbolo(t, specie, x, y, chiaro, grande);
}

// Disegna un filo di maglie lungo una curva tra tre punti
function catena(t: Tela, a: Punto, c: Punto, b: Punto, colore: number) {
  for (let i = 0; i <= 60; i++) {
    const k = i / 60, q = 1 - k, x = q * q * a[0] + 2 * q * k * c[0] + k * k * b[0], y = q * q * a[1] + 2 * q * k * c[1] + k * k * b[1];
    pixel(t, x, y, colore + (i % 4 < 2 ? 4 : 2)); pixel(t, x + 1, y, colore + (i % 4 < 2 ? 3 : 1));
  }
}

// Disegna un anello ovale visto di tre quarti, spesso "s", saltando la parte indicata
function cerchio(t: Tela, x: number, y: number, rx: number, ry: number, s: number, colore: number, salta: (py: number) => boolean = () => false) {
  ellisse(t, x, y, rx, ry, colore, {}, (px, py) => ((px - x) / (rx - s)) ** 2 + ((py - y) / (ry - s)) ** 2 > 1 && !salta(py));
}

// Restituisce l'immagine ingrandita dell'accessorio scelto, con il simbolo del segno
export function accessorioPng(specie: Specie, scelte: Aspetto, scala = 1): string {
  const a = aspettoCompleto(specie, scelte), t = nuovaTela(LATO, LATO), tipo = a.accessorio;
  const m = rampa(t, coloreDi(specie, a, "metallo") ?? "#D9A835", "metallo"), hexPietra = coloreDi(specie, a, "pietra") ?? "#C22F3E", p = rampa(t, hexPietra, "pietra");
  const chiaro = rampa(t, mescolaHex(hexPietra, "#FFF6DC", 0.75), "simbolo") + 3;
  if (tipo === "collana") {
    catena(t, [6, 1], [8, 22], [C, 20], m); catena(t, [41, 1], [39, 22], [C, 20], m);
    medaglione(t, specie, C, 31, 13, m, p, chiaro);
  } else if (tipo === "anello") {
    cerchio(t, C, 31, 14, 14, 3.5, m); medaglione(t, specie, C, 14, 11.5, m, p, chiaro);
  } else if (tipo === "orecchino" || tipo === "due_orecchini") {
    const due = tipo === "due_orecchini";
    for (const x of due ? [12, 36] : [C]) { cerchio(t, x, 8, 5, 6, 1.6, m); medaglione(t, specie, x, due ? 26 : 29, due ? 10.5 : 14, m, p, chiaro, !due); ellisse(t, x, due ? 40 : 45, 2, 2.5, p); }
  } else if (tipo === "spilla") {
    for (let i = 0; i < 8; i++) { const g = (i * Math.PI) / 4; ellisse(t, C + Math.cos(g) * 16, C + Math.sin(g) * 16, 3.4, 3.4, m); }
    medaglione(t, specie, C, C, 15.5, m, p, chiaro);
  } else if (tipo === "bracciale") {
    cerchio(t, C, 24, 22, 13, 4, m); medaglione(t, specie, C, 33, 12, m, p, chiaro);
  } else if (tipo === "fibbia") {
    const cuoio = rampa(t, coloreDi(specie, a, "busto_dettagli") ?? "#6E4526", "cuoio");
    poligono(t, [[0, 14], [48, 14], [48, 34], [0, 34]], cuoio);
    poligono(t, [[6, 9], [42, 9], [42, 39], [6, 39]], m); poligono(t, [[10, 13], [38, 13], [38, 35], [10, 35]], p);
    simbolo(t, specie, C + 1, C + 1, p, true); simbolo(t, specie, C, C, chiaro, true);
  } else if (tipo === "diadema") {
    cerchio(t, C, 33, 22, 11, 3, m);
    for (const l of [-1, 1]) for (const [x, y, r] of [[12, 34, 3.4], [18, 32, 2.6]]) ellisse(t, C + l * x, y + 7, r, r, m);
    medaglione(t, specie, C, 27, 13, m, p, chiaro);
  } else {
    // Tatuaggio: il segno sulla pelle. Nessun accessorio: solo il simbolo, spento
    const tatuato = tipo === "tatuaggio", inchiostro = rampa(t, coloreDi(specie, a, "segno_colore") ?? "#2A2530", "inchiostro");
    if (tatuato) ellisse(t, C, C, 20, 20, rampa(t, coloreDi(specie, a, "pelle") ?? "#E8B08A", "pelle"));
    simbolo(t, specie, C, C, tatuato ? inchiostro + 3 : rampa(t, "#4A443C") + 3, true);
  }
  contorno(t);
  return inPng(t, scala);
}
