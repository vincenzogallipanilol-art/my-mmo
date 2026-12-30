// ─────────────────────────────────────────────────────────────
// TERRENO — disegna in pixel art il suolo della Home: prato, sentieri di terra e piazza lastricata
// Il suolo è diviso in riquadri, disegnati solo quando servono
// ─────────────────────────────────────────────────────────────

import { TAVOLOZZA, grana, macchie } from "./natura";
import { CASELLA_PX, nelSentiero, nellaPiazza } from "./mondo";

export const RIQUADRO = CASELLA_PX * 5; // lato di un riquadro, in pixel disegnati
const BORDO = 4;                        // margine attorno al riquadro, per le ombre tra un materiale e l'altro
const PRATO = 0, TERRA = 1, LASTRE = 2, CORNICE = 3;
const CORNICE_FUORI = 46, ANELLO_DA = 138, ANELLO_A = 172; // fasce chiare della piazza, in pixel dal bordo

// Dice di che materiale è il suolo in un punto, con bordi irregolari
function materiale(x: number, y: number): number {
  const cx = x / CASELLA_PX, cy = y / CASELLA_PX;
  const frastaglio = (macchie(x, y, 26, 21) - 0.5) * 0.9 + (macchie(x, y, 7, 22) - 0.5) * 0.35;
  const p = nellaPiazza(cx, cy);
  if (p > -1 && p + Math.min(0, frastaglio + 0.12) * 1.3 > 0) {
    // Erba cresciuta tra le pietre vicino ai bordi
    if (p < 1.6 && macchie(x, y, 30, 23) * 0.7 + macchie(x, y, 8, 24) * 0.3 > 0.7 + p * 0.09) return PRATO;
    const d = p * CASELLA_PX;
    return d < CORNICE_FUORI || (d > ANELLO_DA && d < ANELLO_A) ? CORNICE : LASTRE;
  }
  return nelSentiero(cx, cy) + frastaglio > 0 ? TERRA : PRATO;
}

// Tono di una lastra: giunto scuro, bordo in luce in alto, crepe e pietre di tinte diverse
function pietra(x: number, y: number, u: number, v: number, lu: number, lv: number, id: number): number {
  const consumo = macchie(x, y, 5, 33) * 2;
  if (u < 1.6 || v < 1.6) return 0;
  if ((u < 2.4 + consumo && u < 4) || (v < 2.4 + consumo && v < 4)) return 5 - (consumo < 0.7 ? 1 : 0);
  if (lu - u < 1.6 || lv - v < 1.6) return 1;
  const crepa = Math.abs(macchie(x, y, 13, 34 + Math.floor(id * 9)) - 0.5);
  if (id > 0.62 && crepa < 0.022) return 1;
  if (id > 0.62 && crepa < 0.05) return 4;
  return (id * 7) % 1 < 0.3 ? 2 : (macchie(x, y, 9, 35) > 0.84 ? 4 : macchie(x, y, 11, 36) > 0.84 ? 2 : 3);
}

// Colore delle lastre posate in diagonale, a coppie che cambiano verso
function lastre(x: number, y: number): number {
  const L = 48, u = x * 0.5 + y, v = y - x * 0.5 + 4800, i = Math.floor(u / L), j = Math.floor(v / L);
  let a = u - i * L, b = v - j * L;
  if ((i + j) % 2) [a, b] = [b, a];
  const meta = b >= L / 2 ? 1 : 0, id = grana(i * 2 + meta, j, 41);
  const t = pietra(x, y, a, b - (meta * L) / 2, L, L / 2, id);
  // Muschio nei giunti
  if (t < 2 && macchie(x, y, 34, 42) > 0.6) return TAVOLOZZA.erba[t + 1];
  return TAVOLOZZA.lastre[t];
}

// Colore delle pietre chiare che incorniciano la piazza
function cornice(x: number, y: number): number {
  const cx = x / CASELLA_PX, cy = y / CASELLA_PX, d = nellaPiazza(cx, cy) * CASELLA_PX;
  const largo = d < CORNICE_FUORI ? CORNICE_FUORI : ANELLO_A - ANELLO_DA, dentro = d < CORNICE_FUORI ? d : d - ANELLO_DA;
  const suX = Math.abs(cy - 20) > Math.abs(cx - 20), lungo = suX ? x : y, L = 66;
  const n = Math.floor(lungo / L), angolo = Math.abs(Math.abs(cy - 20) - Math.abs(cx - 20)) * CASELLA_PX;
  const basso = suX ? cy > 20 : cx > 20, v = basso ? largo - dentro : dentro;
  if (angolo < 1.8) return TAVOLOZZA.bordi[0];
  return TAVOLOZZA.bordi[pietra(x, y, lungo - n * L, v, L, largo, grana(n, suX ? 1 : 2, basso ? 51 : 52))];
}

// Colore di base del prato, a macchie morbide
function prato(x: number, y: number): number {
  const n = macchie(x, y, 90, 61) * 0.55 + macchie(x, y, 24, 62) * 0.3 + macchie(x, y, 6, 63) * 0.15 + (grana(x >> 1, y, 64) - 0.5) * 0.07;
  return TAVOLOZZA.erba[n < 0.4 ? 2 : n < 0.66 ? 3 : 4];
}

// Colore di base della terra battuta
function terra(x: number, y: number): number {
  const n = macchie(x, y, 40, 71) * 0.45 + macchie(x, y, 12, 72) * 0.35 + macchie(x, y, 4, 73) * 0.2;
  return TAVOLOZZA.terra[n < 0.36 ? 2 : n < 0.62 ? 3 : 4];
}

// Piccoli segni ripetuti: fili d'erba e sassolini (spostamento x, y e tono)
const FILI = [
  [[0, 0, 1], [0, -1, 4], [0, -2, 5], [2, 0, 1], [2, -1, 4], [-2, 0, 1], [-3, -1, 4]],
  [[0, 0, 1], [0, -1, 4], [1, -2, 5], [2, 0, 1], [3, -1, 4], [4, -2, 5]],
  [[0, 0, 1], [1, 0, 1], [0, -1, 5], [2, 0, 1], [2, -1, 4]],
];
const SASSOLINI = [
  [[0, 0, 5], [1, 0, 4], [0, 1, 1], [1, 1, 1]],
  [[0, 0, 5], [1, 0, 5], [2, 0, 4], [0, 1, 4], [1, 1, 4], [2, 1, 3], [0, 2, 1], [1, 2, 1], [2, 2, 1]],
  [[0, 0, 1], [1, 0, 1], [2, 0, 2]],
];

// Disegna un riquadro di suolo e restituisce i suoi pixel
export function disegnaRiquadro(colonna: number, riga: number): Uint32Array {
  const X0 = colonna * RIQUADRO, Y0 = riga * RIQUADRO, S = RIQUADRO, M = S + BORDO * 2;
  const px = new Uint32Array(S * S), mat = new Uint8Array(M * M);
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) mat[y * M + x] = materiale(X0 + x - BORDO, Y0 + y - BORDO);

  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = X0 + x, Y = Y0 + y, i = (y + BORDO) * M + x + BORDO, m = mat[i];
    let c = m === PRATO ? prato(X, Y) : m === TERRA ? terra(X, Y) : m === LASTRE ? lastre(X, Y) : cornice(X, Y);
    if (m === PRATO) {
      // Orlo del prato: filo chiaro sopra e zolla scura sotto
      if (mat[i + M] !== PRATO) c = TAVOLOZZA.erba[0];
      else if (mat[i + M * 2] !== PRATO || mat[i + 1] !== PRATO || mat[i - 1] !== PRATO) c = TAVOLOZZA.erba[1];
      else if (mat[i - M] !== PRATO) c = TAVOLOZZA.erba[5];
    } else {
      const sopra = [1, 2, 3].find((d) => mat[i - M * d] === PRATO);
      const toni = m === TERRA ? TAVOLOZZA.terra : m === LASTRE ? TAVOLOZZA.lastre : TAVOLOZZA.bordi;
      if (sopra) c = toni[sopra === 3 ? 1 : 0];
      else if (m === TERRA && (mat[i - M] > TERRA || mat[i - M * 2] > TERRA)) c = toni[0];
      else if (m !== TERRA && (mat[i + M] < LASTRE || mat[i - 1] < LASTRE || mat[i + 1] < LASTRE)) c = toni[0];
    }
    px[y * S + x] = c;
  }

  // Sparge fili d'erba e sassolini, uno per cella, anche a cavallo tra due riquadri
  const P = 11;
  for (let r = Math.floor((Y0 - 6) / P); r * P < Y0 + S + 6; r++) for (let q = Math.floor((X0 - 6) / P); q * P < X0 + S + 6; q++) {
    const s = grana(q, r, 81), x = q * P + Math.floor(grana(q, r, 82) * P) - X0, y = r * P + Math.floor(grana(q, r, 83) * P) - Y0;
    const m = materiale(x + X0, y + Y0);
    if (m > TERRA || s > (m === PRATO ? 0.5 : 0.2)) continue;
    const segno = (m === PRATO ? FILI : SASSOLINI)[Math.floor(grana(q, r, 84) * 3)], toni = m === PRATO ? TAVOLOZZA.erba : TAVOLOZZA.terra;
    for (const [dx, dy, t] of segno) {
      const a = x + dx, b = y + dy;
      if (a >= 0 && b >= 0 && a < S && b < S && mat[(b + BORDO) * M + a + BORDO] === m) px[b * S + a] = toni[t];
    }
  }
  return px;
}
