// ─────────────────────────────────────────────────────────────
// SEDI — disegna in pixel art gli edifici in cui si va a fare qualcosa: fucina, banca, arena, sede delle gilde,
// bacheca dei lavori e punti di raccolta. Gli edifici prendono materiali, tetto e colori della città in cui stanno
// ─────────────────────────────────────────────────────────────

import { altoTetto, campo, casa, drappo, falda, fiamma, finestra, lim, parete, pietre, porta, sagoma, tetto } from "./edifici";
import { TAVOLOZZA, caso, contorna, grana, macchie, masso, muschio, ombra, punto, ramo, toni, vuota, type Figura } from "./natura";
import { FERRO, ORO, STILI, type Stile } from "./stili";

const { legno, roccia, rocciaBruna, foglia, fogliaChiara } = TAVOLOZZA;
const BRACE = toni("3a0e0c 8a2414 d0481c f0842c fcc458 fff0b0"), BUIO = toni("08080e 0e0e18 1a1822 26222e 36303c 4a424e"), CARTA = toni("6a5438 9c8258 c8ac7c e4cc9c f2e2ba fff8e0");
const CRISTALLO = toni("20103c 482078 7c3cbc b06ce8 d8a8fc f8ecff"), RAME = toni("4a2010 7a3818 b05c28 d8843c f0b468 ffe4b0");

// Incolla una figura già pronta, appoggiata nel punto indicato
function incolla(f: Figura, g: Figura, x: number, y: number) {
  for (let v = 0; v < g.h; v++) for (let u = 0; u < g.w; u++) { const c = g.px[v * g.w + u]; if (c >>> 24 === 255) punto(f, x - g.ax + u, y - g.ay + v, c); }
}

// Disegna un simbolo da righe di testo: ogni "#" è un quadratino grande "lato"
function disegno(f: Figura, cx: number, cy: number, lato: number, righe: string[], col: number[]) {
  const w = righe[0].length, h = righe.length;
  righe.forEach((riga, j) => [...riga].forEach((q, i) => { if (q === "#") campo(f, Math.round(cx - (w * lato) / 2) + i * lato, Math.round(cy - (h * lato) / 2) + j * lato, lato, lato, (x, y) => col[lim(4.6 - (j / h) * 1.6 - (x + y > lato ? 0.8 : 0))]); }));
}

const MONETA = ["...###...", ".##...##.", ".#.....#.", "#..###..#", "#..###..#", "#..###..#", ".#.....#.", ".##...##.", "...###..."];
const SPADE = ["#.........#", "##.......##", ".##.....##.", "..##...##..", "...##.##...", "....###....", "...##.##...", ".###...###.", "..##...##..", ".#.#...#.#.", "#.........#"];
const INCUDINE = ["##########..", ".###########", "...#######..", ".....###....", ".....###....", "...#######..", "..#########."];

// Scudo tondo con un simbolo, appeso sopra una porta
function emblema(f: Figura, cx: number, cy: number, r: number, s: Stile, righe: string[], lato: number, col = ORO) {
  sagoma(f, cx, cy - r, r * 2 + 1, (y) => Math.sqrt(Math.max(0, r * r - (y - r) ** 2)), (x, y) => (Math.hypot(x, y - r) > r - 4 ? s.metallo[lim(4 - (x + y - r) / r)] : s.stoffa[lim(2 - y / (r * 3))]));
  disegno(f, cx, cy, lato, righe, col);
}

// Fucina: la casa del fabbro e, accanto, la tettoia aperta con il forno acceso, l'incudine e la tinozza
function fucina(q: number): Figura {
  const s = STILI[q], g = casa(900 + q, q, false, 0), f = vuota(400, Math.max(g.h, 210) + 10, Math.max(g.ay, 196) + 6), cx = f.ax, base = f.ay, tx = cx + 92;
  // Forno di pietra in fondo alla tettoia, con la cappa e il fuoco
  campo(f, tx - 78, base - 104, 156, 98, (x, y) => pietre(x + 40, y, s.pietra, 910 + q, -2.2 + (y > 90 ? 0.6 : 0)));
  sagoma(f, tx + 22, base - 178, 92, (y) => (y < 40 ? 15 : 15 + (y - 40) * 0.46), (x, y, n) => pietre(x + 90, y, s.pietra, 911 + q, (n < 0 ? 0.6 : -0.7) + (y < 4 ? 1.4 : 0)));
  sagoma(f, tx + 22, base - 88, 82, () => 42, (x, y, n) => { const bocca = Math.hypot(x / 28, (y - 36) / 30); return bocca < 1 ? BRACE[lim(5.2 - bocca * 3 - Math.max(0, 20 - y) / 14)] : pietre(x + 90, y, s.pietra, 912 + q, n < 0 ? 0.8 : -0.6); });
  fiamma(f, tx + 13, base - 34, 20, 34, BRACE); fiamma(f, tx + 31, base - 34, 18, 27, BRACE);
  // Attrezzi appesi
  for (const [x, h] of [[-66, 26], [-54, 34], [-42, 22]]) { campo(f, tx + x, base - 88, 3, h, () => legno[4]); campo(f, tx + x - 4, base - 88 + h, 11, 7, (_u, v) => FERRO[lim(5 - v / 2)]); }
  // Tettoia: pali davanti e falda del colore della città
  falda(f, tx, base - 146, 186, 48, 20, s, s.tinte[0], 913 + q);
  for (const d of [-80, 80]) campo(f, tx + d - 5, base - 100, 10, 101, (x, y) => s.travi[lim((x < 3 ? 4 : x > 7 ? 1 : 3) - (y < 8 ? 2 : 0))]);
  // Incudine sul ceppo e tinozza d'acqua
  campo(f, tx - 40, base - 18, 34, 20, (x, y) => legno[lim(y < 4 ? 5 : x % 8 < 1 ? 1 : 3.4 - x / 16)]);
  disegno(f, tx - 23, base - 28, 4, INCUDINE, FERRO);
  campo(f, tx + 44, base - 22, 30, 24, (x, y) => (y < 5 ? (x > 2 && x < 27 && y > 1 ? toni("1e5a8a 3a86b8 66b4dc 98dcf0 c8f4fc ffffff")[2 + (x % 7 < 2 ? 1 : 0)] : legno[5]) : y === 9 || y === 18 ? FERRO[3] : legno[lim(3.6 - x / 14)]));
  incolla(f, g, cx - 90, base);
  // Insegna con l'incudine sul palo d'angolo
  campo(f, tx - 82, base - 96, 44, 5, (_x, y) => s.metallo[y < 2 ? 5 : 3]);
  campo(f, tx - 74, base - 92, 40, 30, (x, y) => (x < 3 || y < 3 || x > 36 || y > 26 ? s.metallo[lim(4 - x / 20)] : s.stoffa[2]));
  disegno(f, tx - 54, base - 77, 2, INCUDINE, s.metallo);
  contorna(f);
  ombra(f, 178, 11, 6);
  return f;
}

// Banca: palazzetto di pietra con colonne, finestre sbarrate e la moneta d'oro sul frontone
function banca(q: number): Figura {
  const s = STILI[q], P = s.segno ? s.pietra : roccia, w = 232, alto = 118, h = altoTetto(s, w), f = vuota(w + 66, alto + h + 74, alto + h + 62), cx = f.ax, base = f.ay, piano = base - 14, seme = 930 + q;
  parete(f, cx - w / 2, piano - alto, w, alto, { ...s, parete: s.parete === "graticcio" || s.parete === "canne" || s.parete === "assi" ? "pietra" : s.parete, muro: s.parete === "graticcio" || s.parete === "canne" || s.parete === "assi" ? s.pietra : s.muro }, seme);
  tetto(f, cx, piano - alto, w, s, s.tinte[1], seme);
  // Finestre con le inferriate
  for (const d of [-86, 86]) { finestra(f, cx + d, piano - 84, 26, 40, s, null); for (const x of [-9, 0, 9]) campo(f, cx + d + x - 1, piano - 86, 3, 44, (u) => FERRO[4 - u]); campo(f, cx + d - 14, piano - 65, 28, 3, () => FERRO[3]); }
  porta(f, cx, piano, 48, 74, { ...s, pietra: s.metallo });
  // Colonne e architrave
  for (const d of [-56, -36, 36, 56]) campo(f, cx + d - 8, piano - 96, 16, 96, (x, y) => (y < 8 || y > 89 ? P[lim(x < 3 ? 5 : 4)] : x < 1 || x > 14 ? 0 : P[lim(4.8 - (x / 14) * 3 - (x % 4 < 1 ? 0.9 : 0))]));
  campo(f, cx - 76, piano - 112, 152, 17, (x, y) => (y < 3 ? P[5] : y > 13 ? P[1] : (Math.floor(x / 6) % 2 && y > 5 && y < 11 ? s.metallo : P)[3]));
  emblema(f, cx, piano - 122, 27, s, MONETA, 4);
  for (let g = 0; g < 2; g++) campo(f, cx - 74 - g * 8, piano + g * 7, 148 + g * 16, 7, (_x, y) => P[y < 2 ? 5 : y < 5 ? 3 : 1]);
  // Due forzieri ai lati della scala
  for (const d of [-104, 104]) campo(f, cx + d - 15, base - 24, 30, 26, (x, y) => (x % 13 < 3 || y === 10 ? FERRO[lim(4 - y / 9)] : y > 10 && y < 16 && Math.abs(x - 15) < 3 ? ORO[4] : legno[lim(y < 3 ? 5 : 3.4 - x / 20)]));
  if (s.neve) muschio(f, 0.5, seme, piano - alto, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, w / 2 + 14, 9, 6);
  return f;
}

// Sede delle gilde: sala lunga con il portone doppio, gli stendardi e le spade incrociate
function gilda(q: number): Figura {
  const s = STILI[q], w = 300, alto = 112 + (s.alza ?? 0) / 2, h = altoTetto(s, w), f = vuota(w + 70, alto + h + 62, alto + h + 50), cx = f.ax, base = f.ay, seme = 950 + q;
  parete(f, cx - w / 2, base - alto, w, alto, s, seme);
  tetto(f, cx, base - alto, w, s, s.tinte[0], seme);
  for (const d of [-124, 124]) finestra(f, cx + d, base - 80, 20, 34, s, null);
  // Corpo centrale più alto, con il portone a due ante
  campo(f, cx - 52, base - alto - 26, 104, alto + 26, (x, y) => pietre(x + 20, y, s.pietra, seme + 1, (x < 8 ? 1 : x > 95 ? -1.2 : 0) + (y < 5 ? 1.6 : 0)));
  sagoma(f, cx, base - alto - 52, 28, (y) => 6 + y * 2, (_x, y, n) => (y > 23 || Math.abs(n) > 0.88 ? s.metallo[lim(4 - n)] : s.tinte[0][lim(3.4 - n)]));
  porta(f, cx, base, 62, 76, s);
  campo(f, cx - 1, base - 70, 3, 68, () => legno[0]);
  campo(f, cx - 12, base - 38, 5, 5, () => ORO[4]);
  emblema(f, cx, base - alto + 4, 25, s, SPADE, 3, FERRO.map((_c, i) => (i > 3 ? 0xfff6f2ec : FERRO[5]) >>> 0));
  for (const d of [-92, -66, 66, 92]) drappo(f, cx + d, base - alto + 14, 22, 66, s);
  // Bracieri accesi ai lati del portone
  for (const d of [-60, 60]) { campo(f, cx + d - 3, base - 30, 6, 30, (x) => FERRO[x < 2 ? 4 : 2]); campo(f, cx + d - 10, base - 38, 20, 10, (x, y) => (Math.abs(x - 10) > 10 - y * 0.6 ? 0 : FERRO[lim(4 - x / 8)])); fiamma(f, cx + d, base - 34, 17, 27, s.vetro); }
  if (s.neve) muschio(f, 0.5, seme, base - alto, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, w / 2 + 10, 10, 6);
  return f;
}

// Arena: anfiteatro tondo a due ordini di archi, con il cancello di ferro e gli stendardi in cima
function arena(q: number): Figura {
  const s = STILI[q], P = s.recinto === "palizzata" ? s.travi : s.pietra, R = 236, f = vuota(R * 2 + 28, 330, 306), cx = f.ax, base = f.ay, seme = 970 + q;
  // Spalti in fondo, visti oltre il bordo: file di gradini
  for (let y = -52; y <= 52; y++) for (let x = -R + 12; x <= R - 12; x++) { const d = Math.hypot(x / (R - 12), y / 52); if (d < 1) punto(f, cx + x, base - 214 + y, d > 0.56 ? P[lim((Math.floor(d * 26) % 2 ? 3.6 : 2) - (y > 0 ? 1 : 0))] : toni("5a4630 7a6040 a08252 c0a068 d8bc84 ecd8a8")[lim(3 + (macchie(x + 300, y + 60, 7, seme) - 0.5) * 2)]); }
  // Muro davanti, curvo: due ordini di archi separati da cornici
  for (let x = -R; x <= R; x++) {
    const n = x / R, giu = Math.sqrt(1 - n * n) * 44, u = Math.asin(n) * R, luce = n < -0.6 ? 0.4 : n < 0.1 ? 0.7 : n > 0.62 ? -1.3 : -0.3, cima = base - 214 + giu, fondo = base - 44 + giu, alto = fondo - cima;
    for (let y = 0; y < alto; y++) {
      const k = ((u + 1000) % 46) - 23, ordine = y < alto / 2 ? 0 : 1, v = y - ordine * (alto / 2), arco = v > 26 && v < alto / 2 - 7 && Math.abs(k) < (v < 40 ? Math.sqrt(Math.max(0, 196 - (40 - v) ** 2)) : 14);
      const cornice = v < 9 || y > alto - 6;
      punto(f, cx + x, Math.round(cima + y), arco ? BUIO[lim(1 + (v / alto) * 5 + (k < -8 ? 1 : 0))] : cornice ? (s.segno && v > 5 && y > 8 ? s.metallo : P)[lim(4.4 + luce - v / 5)] : pietre(Math.floor(u) + 1000, y, P, seme, luce));
    }
  }
  // Ingresso: arco grande con la saracinesca alzata a metà
  campo(f, cx - 58, base - 142, 116, 142, (x, y) => pietre(x, y, P, seme + 2, (x < 8 ? 1 : x > 107 ? -1 : 0.3) + (y < 6 ? 1.5 : 0)));
  sagoma(f, cx, base - 104, 104, (y) => (y < 34 ? Math.sqrt(Math.max(0, 1156 - (34 - y) ** 2)) : 34), (x, y, n) => (Math.abs(n) > 0.9 || y < 4 ? s.metallo[lim(4 - n)] : y < 50 && ((x + 200) % 11 < 3 || y % 14 < 3) ? FERRO[3] : BUIO[lim(1 + y / 32)]));
  emblema(f, cx, base - 128, 23, s, SPADE, 3);
  for (const d of [-46, 46]) { fiamma(f, cx + d, base - 62, 15, 25, s.vetro); campo(f, cx + d - 6, base - 64, 12, 6, () => FERRO[3]); }
  // Stendardi sul muro e bandiere in cima
  for (const d of [-150, -96, 96, 150]) drappo(f, cx + d, base - 200 + Math.round(Math.sqrt(1 - (d / R) ** 2) * 44), 32, 78, s);
  for (const d of [-196, -118, 118, 196]) { const y = base - 212 + Math.sqrt(1 - (d / R) ** 2) * 44; campo(f, cx + d - 2, y - 44, 4, 46, (x) => legno[x < 2 ? 4 : 2]); for (let v = 0; v < 18; v++) for (let u = 0; u < 30 - Math.abs(v - 9) * 2; u++) punto(f, cx + d + 2 + u, y - 44 + v + Math.sin(u * 0.3) * 2, s.stoffa[lim(4 - u / 16)]); }
  if (s.neve) muschio(f, 0.4, seme, base - 150, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, R - 6, 16, 4);
  return f;
}

// Bacheca dei lavori: due pali, una tettoia e gli annunci appesi
function bacheca(q: number): Figura {
  const s = STILI[q], f = vuota(120, 122, 112), cx = f.ax, base = f.ay;
  for (const d of [-42, 42]) campo(f, cx + d - 4, base - 88, 8, 89, (x) => s.travi[lim(x < 2 ? 5 : x > 5 ? 1 : 3)]);
  campo(f, cx - 44, base - 78, 88, 52, (x, y) => (x < 4 || y < 4 || x > 83 || y > 47 ? s.travi[lim(y < 4 ? 5 : 3)] : legno[lim(2.2 + (y % 11 < 1 ? -1 : 0) + (macchie(x, y, 6, 3) - 0.5) * 1.4)]));
  // Fogli con le righe scritte e il sigillo della città
  for (const [x, y, w, h] of [[-37, -72, 21, 26], [-12, -70, 24, 19], [16, -73, 20, 30], [-13, -48, 18, 18], [8, -47, 6, 14], [-36, -43, 18, 13]]) campo(f, cx + x, base + y, w, h, (u, v) => (Math.abs(u - w / 2) < 2 && v < 3 ? s.stoffa[4] : u > w - 7 && v > h - 7 && w > 17 ? s.stoffa[3] : v > 4 && v % 4 < 1 && u > 2 && u < w - 3 - (v % 3) * 2 ? CARTA[1] : CARTA[lim(4.4 - (v / h) * 1.2 - (u > w - 2 ? 1 : 0))]));
  falda(f, cx, base - 108, 116, 30, 12, s, s.tinte[0], 990 + q);
  contorna(f);
  ombra(f, 48, 7, 4);
  return f;
}

// Legna ed erbe: tronchi accatastati, un ceppo con l'accetta e piante medicinali in fiore
function bosco(): Figura {
  const f = vuota(140, 96, 84), cx = f.ax, base = f.ay, a = caso(41);
  for (const [x, y] of [[-46, -9], [-26, -8], [-36, -25]]) for (let v = -9; v <= 9; v++) for (let u = -10; u <= 10; u++) { const d = Math.hypot(u / 10, v / 9); if (d < 1) punto(f, cx + x + u, base + y + v, d > 0.82 ? legno[1] : TAVOLOZZA.legno[lim(5 - (Math.floor(d * 5) % 2) * 1.4 - (u + v > 6 ? 1 : 0))]); }
  campo(f, cx - 6, base - 22, 34, 22, (x, y) => (y < 7 && Math.hypot((x - 17) / 17, (y - 4) / 5) < 1 ? legno[lim(5 - (Math.floor(Math.hypot(x - 17, (y - 4) * 3) / 4) % 2))] : y < 4 ? 0 : legno[lim(x % 7 < 1 ? 1 : 3.4 - x / 18)]));
  ramo(f, cx + 14, base - 22, 2, cx + 30, base - 56, 2, legno, 3);
  campo(f, cx + 5, base - 34, 17, 14, (x, y) => (x + y < 5 || y - x > 9 ? 0 : FERRO[lim(5 - x / 6)]));
  // Ciuffi di erbe con i fiori chiari
  for (const [x, y] of [[42, 2], [56, -6], [36, -10]]) for (let i = 0; i < 9; i++) {
    const g = -0.9 + (i / 8) * 1.8, l = 16 + a() * 12, px = cx + x + Math.sin(g) * l, py = base + y - Math.cos(g) * l;
    ramo(f, cx + x, base + y, 1.4, px, py, 1, i % 2 ? foglia : fogliaChiara, i);
    if (i % 2) for (const [u, v] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) campo(f, Math.round(px + u - 1), Math.round(py + v - 1), 2, 2, () => (u || v ? CRISTALLO[4] : ORO[5]));
  }
  contorna(f);
  ombra(f, 58, 8, 4);
  return f;
}

// Vena: una roccia striata di metallo o di cristalli, con il piccone appoggiato
function vena(cristalli: boolean): Figura {
  const f = vuota(150, 124, 108), cx = f.ax, base = f.ay, a = caso(cristalli ? 57 : 53), col = cristalli ? CRISTALLO : RAME, pietra = cristalli ? roccia : rocciaBruna;
  masso(f, cx - 8, base - 26, 46, 38, pietra, a); masso(f, cx - 38, base - 10, 22, 17, pietra, a); masso(f, cx + 28, base - 12, 26, 20, pietra, a);
  if (cristalli) for (const [x, h, g] of [[-22, 48, -0.25], [-4, 66, 0.02], [14, 44, 0.3], [30, 30, 0.45], [-40, 28, -0.5]]) for (let t = 0; t < h; t++) { const m = t > h - 9 ? (h - t) * 0.7 : 6; for (let u = -m; u <= m; u++) punto(f, cx + x + u + Math.sin(g) * t, base - 22 - t, col[lim(u < -2 ? 5 : u < 2 ? 3.6 : 2)]); }
  else for (let i = 0; i < 26; i++) { const g = a() * Math.PI * 2, d = Math.sqrt(a()), x = cx - 8 + Math.cos(g) * d * 34, y = base - 28 + Math.sin(g) * d * 26, r = 2 + a() * 4; for (let v = -r; v <= r; v++) for (let u = -r * 1.5; u <= r * 1.5; u++) if (Math.hypot(u / 1.5, v) < r) punto(f, x + u, y + v, col[lim(4.6 - (u + v) / r - grana(i, 2) * 0.8)]); }
  // Piccone
  ramo(f, cx + 58, base, 2.4, cx + 42, base - 60, 2.2, legno, 5);
  for (let t = -1; t <= 1; t += 0.03) for (let v = 0; v < 6 * (1 - Math.abs(t) * 0.6); v++) punto(f, cx + 42 + t * 26, base - 64 + t * t * 13 + v, FERRO[lim(5 - v / 2)]);
  contorna(f);
  ombra(f, 60, 9, 5);
  return f;
}

const QUALI = STILI.map((_s, i) => i);

// Figure per tipo: gli edifici hanno una variante per ogni stile di città, la raccolta una per foresta, montagna e galleria
export const SEDI = {
  fucina: QUALI.map((q) => () => fucina(q)),
  banca: QUALI.map((q) => () => banca(q)),
  gilda: QUALI.map((q) => () => gilda(q)),
  arena: QUALI.map((q) => () => arena(q)),
  bacheca: QUALI.map((q) => () => bacheca(q)),
  raccolta: [bosco, () => vena(false), () => vena(true)],
};
