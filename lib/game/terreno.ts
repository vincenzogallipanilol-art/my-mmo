// ─────────────────────────────────────────────────────────────
// TERRENO — disegna in pixel art il suolo del mondo: ogni bioma ha i suoi colori e sfuma in quello vicino
// Il suolo è diviso in riquadri, disegnati poche righe alla volta mentre si cammina
// ─────────────────────────────────────────────────────────────

import { TAVOLOZZA, caso, grana, macchie, toni } from "./natura";
import { CASELLA_PX } from "./mondo";
import { BASSO, BIOMI, insediamentoVicino, nelSentiero, nellaPiazza, profondita, quota, sfuma } from "./rilievo";

export const RIQUADRO = CASELLA_PX * 5; // lato di un riquadro, in pixel disegnati
const PASSO = 14;                       // distanza tra i punti in cui si studia il terreno
const BORDO = 4;                        // margine attorno al riquadro, per le ombre tra un materiale e l'altro
const NODI = RIQUADRO / PASSO + 3;
const SUOLO = 0, CHIAZZA = 1, LASTRE = 2, CORNICE = 3, ACQUA = 4;

// Colori di ogni bioma: suolo, chiazze (terra, muschio, dune, ghiaccio) e quante chiazze ci sono
const COLORI: [string, string, number][] = [
  ["3c4a4a 5a6660 857f66 a89d78 c6bb92 e0d8b2", "3c4a4a 5a6660 857f66 a89d78 c6bb92 e0d8b2", 0],
  ["4a1c1e 6e2a24 94402c b25638 c97045 e29c62", "5c2422 80382a a55234 c06c40 d4874f ecb070", 0.42],
  ["4c4440 6c6256 8f8470 aa9f86 c0b698 dad2b2", "3d4038 565a4a 737660 8e9076 a6a68a c4c4a6", 0.34],
  ["3c3420 574b28 776732 8f7e3e a6954d c8b86e", "4a3226 684832 876042 9f7850 b49062 d2b084", 0.28],
  ["1f3329 28432d 325332 3d6336 4c743b 638845", "33262a 4a3630 5e4738 735a44 8a6f52 a68a64", 0.1],
  ["24381f 345027 446829 548034 6d963f 94b957", "3a2a26 553e31 6d523e 85674a 9b7c58 b3956c", 0.14],
  ["1d3527 284a2f 346237 42763e 558b46 78ab58", "33262a 4a3630 5e4738 735a44 8a6f52 a68a64", 0.12],
  ["162d22 1f4329 285a30 336f36 468440 6ca653", "2a2a20 3c3c28 4e4c30 605e39 757345 948e58", 0.22],
  ["172c26 1f3f30 29543a 346742 457a4c 659a62", "2a2522 3f362c 524638 665945 7d6e55 a18f6e", 0.2],
  ["1d2f2a 2a4436 3a5a41 496c4b 5c7f57 7f9f6c", "33281f 4a3a2b 604d38 75603f 8c7555 ae956c", 0.3],
  ["33302a 4a463a 625c4a 777058 8d8469 b1a787", "2c3828 3f4e34 536341 66774e 7d8f60 a2b07e", 0.4],
  ["6e86a0 8fa8bd b4c9d6 cbdce5 deeaee f6fafa", "50708c 6b8ea8 8eafc4 a6c6d5 bfdae2 dff0f2", 0.2],
  ["1a2a22 26392a 334a33 425c3a 556d43 758b55", "221f1c 342e27 463e32 584e3e 6b6049 8b7f63", 0.38],
  ["43211f 643224 86492d 9d5f38 b77a45 d49c62", "4c3a22 6a522a 87702f 9c843a b1984a d0b868", 0.34],
];
const RAMPE = COLORI.map(([s, c, q]) => ({ suolo: canali(s), chiazza: canali(c), quanto: q }));
const ROCCIA = canali("23222c 3a3c46 545861 6c7076 888b8b aeb0a4"), ROCCIA_ROSSA = canali("35141b 5a2622 7e392b 9c4f36 b86a48 d89568");
const ONDE = toni("1b3350 234463 2c5876 3a7290 5795a8 8dc3c6 d8efe6");
const SABBIA = toni("5a4a3e 7c6a54 a08c6b b9a57f cfbd94 e8dab4");

// Separa i toni di una scala nei canali rosso, verde e blu, per poterli mescolare
function canali(testo: string): number[] {
  return testo.split(" ").flatMap((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));
}

// ── Trame: rumori già pronti che si ripetono ogni 512 pixel ──
const T = 512;

// Prepara un rumore morbido ripetibile a macchie di "passo" pixel
function trama(passo: number, seme: number): Float32Array {
  const n = T / passo, a = caso(seme), nodi = Float32Array.from({ length: n * n }, () => a()), v = new Float32Array(T * T);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const fx = x / passo, fy = y / passo, i = Math.floor(fx), j = Math.floor(fy), i1 = (i + 1) % n, j1 = (j + 1) % n;
    let u = fx - i, w = fy - j;
    u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w);
    v[y * T + x] = (nodi[j * n + i] * (1 - u) + nodi[j * n + i1] * u) * (1 - w) + (nodi[j1 * n + i] * (1 - u) + nodi[j1 * n + i1] * u) * w;
  }
  return v;
}

let t4: Float32Array, t8: Float32Array, t16: Float32Array, t32: Float32Array, t64: Float32Array;

// Prepara le trame la prima volta che servono
function preparaTrame() {
  if (!t4) { t4 = trama(4, 1); t8 = trama(8, 2); t16 = trama(16, 3); t32 = trama(32, 4); t64 = trama(64, 5); }
}

// ── Piazze ────────────────────────────────────────────────────

const CORNICE_FUORI = 40, ANELLO_DA = 132, ANELLO_A = 166; // fasce chiare della piazza, in pixel dal bordo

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

// Colore delle lastre posate in diagonale, a coppie che cambiano verso; x e y partono dal centro della piazza
function lastre(x: number, y: number): number {
  const L = 48, u = x * 0.5 + y + 4800, v = y - x * 0.5 + 4800, i = Math.floor(u / L), j = Math.floor(v / L);
  let a = u - i * L, b = v - j * L;
  if ((i + j) % 2) [a, b] = [b, a];
  const meta = b >= L / 2 ? 1 : 0, id = grana(i * 2 + meta, j, 41);
  const t = pietra(x, y, a, b - (meta * L) / 2, L, L / 2, id);
  if (t < 2 && macchie(x, y, 34, 42) > 0.6) return TAVOLOZZA.erba[t + 1]; // muschio nei giunti
  return TAVOLOZZA.lastre[t];
}

// Colore delle pietre chiare che incorniciano la piazza; d è la distanza dal bordo
function cornice(x: number, y: number, d: number): number {
  const largo = d < CORNICE_FUORI ? CORNICE_FUORI : ANELLO_A - ANELLO_DA, dentro = d < CORNICE_FUORI ? d : d - ANELLO_DA;
  const suX = Math.abs(y) > Math.abs(x), lungo = suX ? x : y, L = 66, n = Math.floor(lungo / L);
  const basso = suX ? y > 0 : x > 0, v = basso ? largo - dentro : dentro;
  if (Math.abs(Math.abs(y) - Math.abs(x)) < 1.8) return TAVOLOZZA.bordi[0];
  return TAVOLOZZA.bordi[pietra(x, y, lungo - n * L, v, L, largo, grana(n, suX ? 1 : 2, basso ? 51 : 52))];
}

// ── Riquadri ──────────────────────────────────────────────────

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
const VERDI = [0, 0, 0.35, 0.8, 1, 1, 1, 1, 1, 0.7, 0.6, 0, 1, 0.25]; // quanta erba cresce sul suolo di ogni bioma

// Disegna un riquadro di suolo a pezzi: si ferma ogni poche righe, così il gioco resta fluido
export function* disegnaRiquadro(colonna: number, riga: number): Generator<void, Uint32Array> {
  preparaTrame();
  const X0 = colonna * RIQUADRO, Y0 = riga * RIQUADRO, S = RIQUADRO, M = S + BORDO * 2, C = CASELLA_PX;
  const px = new Uint32Array(S * S), mat = new Uint8Array(M * M), tonoPx = new Uint8Array(M * M);

  // Studia il terreno in una griglia di punti: acqua, sentieri, chiazze e colori già sfumati
  const acqua = new Float32Array(NODI * NODI), strada = new Float32Array(NODI * NODI), chiazze = new Float32Array(NODI * NODI), verde = new Float32Array(NODI * NODI), ampie = new Float32Array(NODI * NODI);
  const suoli = new Uint32Array(NODI * NODI * 6), secondi = new Uint32Array(NODI * NODI * 6), pesi = new Float32Array(BIOMI);
  const citta = insediamentoVicino((X0 + S / 2) / C, (Y0 + S / 2) / C);
  for (let j = 0; j < NODI; j++) for (let i = 0; i < NODI; i++) {
    const x = (X0 + (i - 1) * PASSO) / C, y = (Y0 + (j - 1) * PASSO) / C, n = j * NODI + i, h = quota(x, y);
    acqua[n] = profondita(x, y);
    strada[n] = Math.max(-2, nelSentiero(citta, x, y));
    sfuma(x, y, pesi);
    const roccia = Math.max(0, Math.min(0.75, (h - 0.38) * 1.6)), rosso = pesi[1] + pesi[13];
    let quanto = 0;
    for (let b = 1; b < BIOMI; b++) { quanto += pesi[b] * RAMPE[b].quanto; verde[n] += pesi[b] * VERDI[b]; }
    chiazze[n] = quanto + roccia * 0.6;
    ampie[n] = macchie(x * C, y * C, 150, 91);
    for (let t = 0; t < 6; t++) {
      let r = 0, g = 0, b = 0, r2 = 0, g2 = 0, b2 = 0;
      for (let k = 1; k < BIOMI; k++) {
        const p = pesi[k];
        if (p < 0.004) continue;
        const s = RAMPE[k].suolo, c = RAMPE[k].chiazza, o = t * 3;
        r += s[o] * p; g += s[o + 1] * p; b += s[o + 2] * p; r2 += c[o] * p; g2 += c[o + 1] * p; b2 += c[o + 2] * p;
      }
      // Salendo di quota il suolo diventa pietra
      const mr = ROCCIA[t * 3] * (1 - rosso) + ROCCIA_ROSSA[t * 3] * rosso, mg = ROCCIA[t * 3 + 1] * (1 - rosso) + ROCCIA_ROSSA[t * 3 + 1] * rosso, mb = ROCCIA[t * 3 + 2] * (1 - rosso) + ROCCIA_ROSSA[t * 3 + 2] * rosso;
      const v = Math.min(1, roccia * 1.7), q = 1 - v, w = roccia * 0.45, z = 1 - w;
      suoli[n * 6 + t] = (0xff000000 | ((b * z + mb * w) << 16) | ((g * z + mg * w) << 8) | (r * z + mr * w)) >>> 0;
      secondi[n * 6 + t] = (0xff000000 | ((b2 * q + mb * v) << 16) | ((g2 * q + mg * v) << 8) | (r2 * q + mr * v)) >>> 0;
    }
  }
  yield;

  // Legge un valore della griglia in un pixel, con passaggio graduale
  const leggi = (v: Float32Array, x: number, y: number) => {
    const fx = x / PASSO + 1, fy = y / PASSO + 1, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, w = fy - j, n = j * NODI + i;
    return (v[n] * (1 - u) + v[n + 1] * u) * (1 - w) + (v[n + NODI] * (1 - u) + v[n + NODI + 1] * u) * w;
  };

  // Decide il materiale e il tono di ogni pixel
  const fondo = new Float32Array(M * M);
  for (let y = 0; y < M; y++) {
    if (y % 40 === 39) yield;
    for (let x = 0; x < M; x++) {
      const lx = x - BORDO, ly = y - BORDO, X = X0 + lx, Y = Y0 + ly, k = ((Y & 511) << 9) | (X & 511), i = y * M + x;
      // Seconda lettura inclinata: sommata alla prima nasconde la ripetizione della trama
      const k2 = (((Y + (X >> 2)) & 511) << 9) | ((X - (Y >> 2) + 170) & 511), n64 = Math.max(0, Math.min(1, 0.5 + (t64[k] + t64[k2] - 1) * 0.72));
      const f8 = t8[k] - 0.5, f32 = t32[k] - 0.5;
      const p = leggi(acqua, lx, ly) + f8 * 0.05 + f32 * 0.05;
      fondo[i] = p;
      if (p > 0) { mat[i] = ACQUA; continue; }
      if (citta) {
        const e = nellaPiazza(citta, X / C, Y / C), frastaglio = f32 * 0.9 + f8 * 0.35;
        if (e > 0 && e + Math.min(0, frastaglio + 0.12) * 1.3 > 0 && !(e < 1.6 && t32[k] * 0.7 + t8[k] * 0.3 > 0.72 + e * 0.09)) {
          const d = e * C;
          mat[i] = d < CORNICE_FUORI || (d > ANELLO_DA && d < ANELLO_A) ? CORNICE : LASTRE;
          continue;
        }
        if (leggi(strada, lx, ly) + frastaglio > 0) mat[i] = CHIAZZA;
      }
      const largo = leggi(ampie, lx, ly);
      if (mat[i] === SUOLO && n64 * 0.34 + t32[k] * 0.3 + t16[k] * 0.12 + largo * 0.24 < 0.24 + leggi(chiazze, lx, ly) * 0.5) mat[i] = CHIAZZA;
      const v = n64 * 0.4 + t16[k] * 0.32 + t8[k] * 0.14 + largo * 0.14 + (grana(X >> 1, Y, 64) - 0.5) * 0.07;
      tonoPx[i] = v < 0.4 ? 2 : v < 0.61 ? 3 : 4;
    }
  }
  yield;

  // Colora, con orli e ombre tra un materiale e l'altro
  for (let y = 0; y < S; y++) {
    if (y % 40 === 39) yield;
    for (let x = 0; x < S; x++) {
      const X = X0 + x, Y = Y0 + y, i = (y + BORDO) * M + x + BORDO, m = mat[i], k = ((Y & 511) << 9) | (X & 511);
      let c: number;
      if (m === ACQUA) {
        // Più è profonda più è scura, con una riga di schiuma a riva
        const p = fondo[i] + (t16[k] - 0.5) * 0.06, bassa = p < BASSO;
        const riva = fondo[i] < 0.022 && t8[k] > 0.35;
        c = riva ? ONDE[6] : ONDE[p < 0.09 ? 5 : bassa ? 4 : p < 0.36 ? 3 : p < 0.55 ? 2 : p < 0.8 ? 1 : 0];
        if (!riva && t4[k] * 0.5 + t16[(k + 9000) & 262143] * 0.5 > 0.74 && (Y & 3) < 2) c = ONDE[p < 0.09 ? 6 : bassa ? 5 : p < 0.36 ? 4 : 2];
        // La profondità finisce nel canale alfa: serve al pittore per muovere onde e schiuma
        px[y * S + x] = ((c & 0xffffff) | (Math.round((0.95 - Math.min(0.9, fondo[i]) * 0.5) * 255) << 24)) >>> 0;
        continue;
      }
      if (m === LASTRE) c = lastre(X - citta!.x * C, Y - citta!.y * C);
      else if (m === CORNICE) c = cornice(X - citta!.x * C, Y - citta!.y * C, nellaPiazza(citta, X / C, Y / C) * C);
      else {
        // Il punto della griglia da cui prendere i colori è spostato a caso: i territori si fondono senza righe
        const gx = Math.max(0, Math.min(NODI - 1, Math.floor(x / PASSO + 1 + grana(X, Y, 65)))), gy = Math.max(0, Math.min(NODI - 1, Math.floor(y / PASSO + 1 + grana(X, Y, 66))));
        const scala = m === SUOLO ? suoli : secondi, o = (gy * NODI + gx) * 6;
        let t = tonoPx[i];
        const sotto = mat[i + M], sopra = mat[i - M];
        if (m === SUOLO) {
          // Orlo del suolo: filo chiaro sopra e zolla scura sotto
          if (sotto !== SUOLO && sotto !== ACQUA) t = 1; else if (sopra !== SUOLO && sopra !== ACQUA) t = 4;
        } else if (sopra === SUOLO || mat[i - M * 2] === SUOLO) t = 1; else if (sopra >= LASTRE && sopra < ACQUA) t = 0;
        c = scala[o + t];
        // Spiaggia lungo l'acqua
        if (fondo[i] > -0.13 + (t16[k] - 0.5) * 0.08) c = SABBIA[fondo[i] > -0.025 ? 1 : t === 4 ? 4 : 3];
      }
      if (m >= LASTRE) {
        const toniM = m === LASTRE ? TAVOLOZZA.lastre : TAVOLOZZA.bordi;
        if (mat[i - M] < LASTRE || mat[i - M * 2] < LASTRE || mat[i + M] < LASTRE || mat[i - 1] < LASTRE || mat[i + 1] < LASTRE) c = toniM[0];
      }
      px[y * S + x] = c;
    }
  }
  yield;

  // Sparge fili d'erba e sassolini, uno per cella, anche a cavallo tra due riquadri
  const P = 11;
  for (let r = Math.floor((Y0 - 6) / P); r * P < Y0 + S + 6; r++) for (let q = Math.floor((X0 - 6) / P); q * P < X0 + S + 6; q++) {
    const s = grana(q, r, 81), x = q * P + Math.floor(grana(q, r, 82) * P) - X0, y = r * P + Math.floor(grana(q, r, 83) * P) - Y0;
    if (s > 0.55) continue;
    const cx = Math.max(0, Math.min(S - 1, x)), cy = Math.max(0, Math.min(S - 1, y)), m = mat[(cy + BORDO) * M + cx + BORDO];
    const n = Math.round(cy / PASSO + 1) * NODI + Math.round(cx / PASSO + 1), erba = m === SUOLO && s < 0.5 * verde[n];
    if (m > CHIAZZA || (!erba && s > 0.14) || fondo[(cy + BORDO) * M + cx + BORDO] > -0.12) continue;
    const segno = (erba ? FILI : SASSOLINI)[Math.floor(grana(q, r, 84) * 3)], scala = m === SUOLO ? suoli : secondi;
    for (const [dx, dy, t] of segno) {
      const a = x + dx, b = y + dy;
      if (a >= 0 && b >= 0 && a < S && b < S && mat[(b + BORDO) * M + a + BORDO] === m) px[b * S + a] = scala[n * 6 + t];
    }
  }
  return px;
}
