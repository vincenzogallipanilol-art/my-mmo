// ─────────────────────────────────────────────────────────────
// EDIFICI — disegna in pixel art case, torri, mura, castelli e arredi, con uno stile per ogni popolo e clima
// ─────────────────────────────────────────────────────────────

import { TAVOLOZZA, caso, colore, contorna, grana, macchie, muschio, ombra, punto, toni, vuota, type Figura, type Rampa } from "./natura";

type Parete = "graticcio" | "pietra" | "assi" | "argilla";
type Tetto = "tegole" | "paglia" | "piano";
type Stile = { parete: Parete; muro: Rampa; travi: Rampa; tetto: Tetto; tinte: [Rampa, Rampa]; pietra: Rampa; neve?: boolean };

const { legno, roccia, rocciaBruna, secca } = TAVOLOZZA;
const VETRO = toni("5a3a24 a8642c e0983c f6cc6a fdeca6 fffbe0"), FERRO = toni("14141c 2a2c36 444854 646a76 8c929c bcc2c8"), ORO = toni("4a2a1a 80502a b8842f dcae48 f0d070 fff0b0");

// Stili: 0 regni temperati, 1 Orchi, 2 Elfi, 3 deserto, 4 terre fredde, 5 savane, giungle e paludi
const STILI: Stile[] = [
  { parete: "graticcio", muro: toni("5a4638 8a7258 b39c78 cdb98f e0d0a8 f0e6c8"), travi: legno, tetto: "tegole", tinte: [toni("3a1820 5e2626 84382c a85038 c86e48 e49a68"), toni("1c2438 2c3a54 40546e 587088 7890a2 a0b6be")], pietra: roccia },
  { parete: "pietra", muro: toni("1c1a24 2e2a36 443e48 5c545a 766c6c 968a84"), travi: toni("120e14 231a1e 38282a 503a36 6c5048 8c6c5c"), tetto: "tegole", tinte: [toni("241216 421c1e 642824 86382c a85038 c8724e"), toni("1a1a20 2a2a32 3c3c44 52525a 6a6a70 8a8a8c")], pietra: toni("1c1a24 2e2a36 443e48 5c545a 766c6c 968a84") },
  { parete: "pietra", muro: toni("5c6478 8a94a4 b4bcc4 d2d8d6 e8ebe2 fafaf2"), travi: ORO, tetto: "tegole", tinte: [toni("14323c 1e4c54 2c6c6c 428c80 68ac94 9cccac"), toni("2c2450 443a74 625698 8478b4 a89ecc d0c8e4")], pietra: toni("5c6478 8a94a4 b4bcc4 d2d8d6 e8ebe2 fafaf2") },
  { parete: "argilla", muro: toni("5a2c22 8a4a30 b87244 d49a5c e6bc7c f6dca4"), travi: legno, tetto: "piano", tinte: [toni("5a2c22 8a4a30 b06a40 cc8e54 e0b070 f2d498"), toni("4a2a28 74443a 9c6850 bc8c6c d4ae8c ecd2b0")], pietra: toni("5a2c22 8a4a30 b87244 d49a5c e6bc7c f6dca4") },
  { parete: "pietra", muro: roccia, travi: legno, tetto: "tegole", tinte: [toni("2a1c20 443030 5e4640 7a6054 987e6c b8a08a"), toni("1c2438 2c3a54 40546e 587088 7890a2 a0b6be")], pietra: roccia, neve: true },
  { parete: "assi", muro: toni("2a1a16 4a3022 6c4a30 8c6540 ac8656 caa876"), travi: legno, tetto: "paglia", tinte: [secca, toni("2c2a1c 4a4628 6c6638 8e864a b0a660 d0c884")], pietra: rocciaBruna },
];

// Limita un tono tra 0 e 5
export const lim = (t: number) => Math.max(0, Math.min(5, Math.round(t)));

// Riempie un rettangolo chiedendo il colore di ogni punto; con 0 lascia vuoto
export function campo(f: Figura, x0: number, y0: number, w: number, h: number, c: (x: number, y: number) => number) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = c(x, y); if (q) punto(f, x0 + x, y0 + y, q); }
}

// Muratura a corsi di pietre irregolari
export function pietre(x: number, y: number, col: Rampa, seme: number, luce = 0): number {
  const alta = 11, r = Math.floor(y / alta), larga = 20, X = x + (r % 2) * 10 + Math.floor(grana(r, 3, seme) * 6), c = Math.floor(X / larga), u = X - c * larga, v = y - r * alta;
  if (u < 1 || v < 1) return col[1];
  const id = grana(c, r, seme), t = id < 0.25 ? 2 : id > 0.82 ? 4 : 3;
  return col[lim(t + luce + (v < 2 || u < 2 ? 1 : v > alta - 2 ? -1 : 0) + (macchie(x, y, 5, seme) > 0.8 ? -1 : 0))];
}

// Disegna una parete larga w e alta h, con zoccolo di pietra e ombra sotto la gronda
function parete(f: Figura, x0: number, y0: number, w: number, h: number, s: Stile, seme: number, luce = 0) {
  campo(f, x0, y0, w, h, (x, y) => {
    const ombraTetto = y < 8 ? -2 : y < 13 ? -1 : 0, lato = x > w * 0.82 ? -1 : 0;
    if (s.parete !== "pietra" && y > h - 15) return pietre(x + x0, y, s.pietra, seme + 1, lato);
    if (s.parete === "pietra") return pietre(x + x0, y, s.muro, seme, ombraTetto + lato + luce);
    if (s.parete === "argilla") {
      const m = macchie(x, y, 18, seme) * 0.6 + macchie(x, y, 5, seme + 1) * 0.4;
      return s.muro[lim((m > 0.68 ? 4 : m < 0.3 ? 2 : 3) + ombraTetto + lato)];
    }
    if (s.parete === "assi") {
      const u = x % 12;
      return s.muro[lim(u < 1 ? 0 : 2.6 + (grana(Math.floor(x / 12), 1, seme) - 0.5) * 1.6 + (u < 3 ? 1 : 0) + (macchie(x * 3, y, 9, seme) > 0.72 ? -1 : 0) + ombraTetto + lato)];
    }
    // Graticcio: intonaco chiaro tra montanti e traverse di legno
    const passo = w / Math.max(2, Math.round(w / 46)), u = x % passo, k = Math.floor(x / passo), H = h - 15, v = y / H;
    const trave = u < 5 || x > w - 6 || y < 5 || y > H - 6 || Math.abs(y - H * 0.5) < 3 || (v > 0.5 && Math.abs((k % 2 ? u / passo : 1 - u / passo) - (v - 0.5) * 2) < 0.09);
    if (trave) return s.travi[lim(2.5 + (macchie(x, y, 4, seme) - 0.5) * 2 + ombraTetto + lato)];
    return s.muro[lim((macchie(x, y, 11, seme) > 0.7 ? 3 : 4) + ombraTetto + lato)];
  });
}

// Disegna una porta di legno con la soglia e gli stipiti
function porta(f: Figura, cx: number, base: number, w: number, h: number, s: Stile) {
  campo(f, cx - w / 2 - 5, base - h - 5, w + 10, h + 5, (x, y) => {
    const u = Math.abs(x + 0.5 - w / 2 - 5), arco = y < 14 ? Math.sqrt(Math.max(0, 1 - ((14 - y) / 19) ** 2)) : 1;
    if (u > (w / 2 + 5) * arco) return 0;
    if (u > (w / 2) * arco || y < 5) return s.pietra[lim(4 - (x > w / 2 ? 1 : 0) - (y % 12 < 1 ? 2 : 0))];
    if (y > 16 && y < 20 || y > h - 16 && y < h - 12) return FERRO[2];
    return legno[lim(x % 9 < 1 ? 1 : 3 - (y < 12 ? 1 : 0) + (x % 9 < 3 ? 1 : 0))];
  });
  campo(f, cx + w / 2 - 10, base - h / 2, 4, 4, () => ORO[4]);
  campo(f, cx - w / 2 - 8, base - 4, w + 16, 5, (_x, y) => s.pietra[y < 2 ? 5 : 2]);
}

// Disegna una finestra illuminata con la cornice e le imposte
function finestra(f: Figura, cx: number, y0: number, w: number, h: number, s: Stile, imposte: Rampa | null) {
  if (imposte) for (const l of [-1, 1]) campo(f, cx + l * (w / 2 + 7) - 5, y0 - 1, 10, h + 2, (x, y) => imposte[lim(y % 5 < 1 ? 1 : x < 2 ? 4 : 3)]);
  campo(f, cx - w / 2 - 3, y0 - 3, w + 6, h + 6, (x, y) => {
    const dentro = x > 2 && y > 2 && x < w + 3 && y < h + 3;
    if (!dentro) return s.travi[y < 3 ? 4 : 2];
    if (Math.abs(x - w / 2 - 3) < 1 || Math.abs(y - h / 2 - 3) < 1) return s.travi[1];
    return VETRO[lim(3.4 - (y / h) * 1.6 + (x < w / 2 ? 0.6 : 0))];
  });
  campo(f, cx - w / 2 - 6, y0 + h + 3, w + 12, 4, (_x, y) => s.pietra[y < 1 ? 5 : 2]);
}

// Tono di un punto del tetto: file di tegole o strati di paglia
function copertura(x: number, y: number, s: Stile, col: Rampa, seme: number, luce: number): number {
  if (s.tetto === "paglia") {
    const strato = y % 26;
    return col[lim(3 + luce + (macchie(x, y * 0.18, 2.4, seme) - 0.5) * 3 + (strato > 22 ? -2 : strato < 4 ? 1 : 0))];
  }
  const fila = Math.floor(y / 10), v = y - fila * 10, X = x + (fila % 2) * 7, u = ((X % 14) + 14) % 14, id = grana(Math.floor(X / 14), fila, seme);
  // La tegola è tonda in basso: sotto si vede l'ombra della fila seguente
  if (v > 9 - (Math.abs(u - 7) > 5 ? 3 : Math.abs(u - 7) > 3 ? 1 : 0) || u < 1) return col[lim(1 + luce)];
  return col[lim((id < 0.2 ? 2 : id > 0.85 ? 4 : 3) + luce + (v < 2 ? -1 : u < 4 && v > 3 ? 1 : 0))];
}

// Tetto a falda visto di fronte e dall'alto: più stretto al colmo, con la gronda in fondo
function falda(f: Figura, cx: number, y0: number, largo: number, h: number, rientro: number, s: Stile, col: Rampa, seme: number) {
  for (let y = 0; y < h; y++) {
    const meta = largo / 2 - rientro * (1 - y / h);
    for (let x = -Math.round(meta); x <= meta; x++) {
      let c = copertura(x + 400, y, s, col, seme, (y < h * 0.4 ? 0.5 : 0) + (x > meta * 0.8 ? -1 : 0));
      if (y < 6) c = col[y < 2 ? 5 : y > 4 ? 1 : 4];
      else if (y > h - 5) c = s.travi[y > h - 2 ? 0 : 2];
      else if (meta - Math.abs(x) < 4) c = s.travi[x < 0 ? 4 : 1];
      punto(f, cx + x, y0 + y, c);
    }
  }
}

// Comignolo di pietra; il fumo lo aggiunge la vista
function comignolo(f: Figura, x: number, y: number, s: Stile, seme: number) {
  campo(f, x, y, 22, 34, (u, v) => (v < 6 ? s.pietra[v < 2 ? 5 : u < 3 ? 4 : 2] : pietre(u + 3, v, s.pietra, seme, u > 15 ? -1 : 0)));
  campo(f, x + 5, y + 1, 12, 3, () => FERRO[0]);
}

// Casa: parete frontale, porta, finestre illuminate e tetto; la grande ha un abbaino e più finestre
function casa(seme: number, quale: number, grande: boolean, tinta: 0 | 1): Figura {
  const s = STILI[quale], col = s.tinte[tinta], w = grande ? 252 : 184, alto = grande ? 98 : 88, tetto = grande ? 112 : 92;
  const f = vuota(w + 44, alto + tetto + 56, alto + tetto + 44), cx = f.ax, base = f.ay, x0 = cx - w / 2, verso = tinta ? 1 : -1;
  parete(f, x0, base - alto, w, alto, s, seme);
  const px = cx + verso * (grande ? 0 : w * 0.2);
  porta(f, px, base, 38, 66, s);
  const imposte = s.parete === "graticcio" || s.parete === "assi" ? s.tinte[tinta ? 0 : 1] : null;
  for (const d of grande ? [-88, -46, 46, 88] : [-verso * w * 0.24]) if (Math.abs(cx + d - px) > 38) finestra(f, cx + d, base - alto + 30, 22, 26, s, grande ? null : imposte);
  if (s.tetto === "piano") {
    // Tetto a terrazza con il parapetto, le travi sporgenti e una cupola sulle case grandi
    const h = grande ? 62 : 50, y0 = base - alto - h;
    campo(f, x0 - 4, y0, w + 8, h + 8, (x, y) => {
      const bordo = x < 9 || x > w - 2 || y < 8, fronte = y > h - 6;
      if (fronte) return s.muro[lim((y < h - 3 ? 5 : 3) - (x > w * 0.85 ? 1 : 0))];
      if (bordo) return s.muro[lim(y < 3 || x < 3 ? 5 : 4)];
      return col[lim(2.4 + (macchie(x, y, 14, seme) - 0.5) * 2 - (x < 15 || y < 14 ? 1 : 0))];
    });
    for (let x = 14; x < w - 6; x += 22) campo(f, x0 + x, base - alto + 10, 6, 6, (_u, v) => legno[v < 2 ? 4 : 1]);
    if (grande) for (let y = -44; y <= 0; y++) for (let x = -46; x <= 46; x++) {
      const nx = x / 46, ny = y / 44, d = nx * nx + ny * ny;
      if (d > 1) continue;
      punto(f, cx + x, y0 + 26 + y, toni("14323c 1e4c54 2c6c6c 428c80 68ac94 9cccac")[lim(3.6 - nx * 1.8 - (1 + ny) * 0.6 + (macchie(x, y, 7, seme) - 0.5) - (Math.abs(((x + 60) % 15) - 7) < 1 ? 1 : 0))]);
    }
  } else {
    comignolo(f, cx - verso * w * 0.3 - 11, base - alto - tetto - 16, s, seme);
    falda(f, cx, base - alto - tetto + 6, w + 32, tetto, grande ? 34 : 26, s, col, seme);
    if (grande) {
      // Abbaino al centro del tetto
      const y0 = base - alto - 62;
      campo(f, cx - 27, y0, 54, 44, (x, y) => (s.parete === "pietra" ? pietre(x, y, s.muro, seme) : s.muro[y < 6 ? 2 : 4]));
      finestra(f, cx, y0 + 12, 20, 22, s, null);
      for (let y = 0; y < 30; y++) for (let x = -Math.round(6 + y * 1.05); x <= 6 + y * 1.05; x++) punto(f, cx + x, y0 - 24 + y, y > 26 ? s.travi[1] : copertura(x + 400, y, s, col, seme, x > 0 ? -1 : 0.6));
    }
    if (quale === 1) for (const d of [-0.42, -0.14, 0.14, 0.42]) for (let y = 0; y < 18; y++) for (let x = -Math.round(y / 4); x <= y / 4; x++) punto(f, cx + d * w + x, base - alto - tetto - 10 + y, FERRO[x < 0 ? 4 : 2]); // punte di ferro degli Orchi
    if (s.neve) muschio(f, 0.6, seme, base - alto + 2, TAVOLOZZA.neve);
  }
  contorna(f);
  ombra(f, w / 2 + 10, 9, 7);
  return f;
}

// Torre rotonda con merli o tetto a cono
function torre(seme: number, quale: number, r = 38, alto = 190, cono = quale !== 1): Figura {
  const s = STILI[quale], punta = cono ? r * 2.1 : 0, f = vuota(r * 2 + 34, Math.round(alto + punta + 34), Math.round(alto + punta + 18)), cx = f.ax, base = f.ay;
  for (let y = 0; y <= alto; y++) for (let x = -r; x <= r; x++) {
    const n = x / r, fondo = Math.sqrt(1 - n * n) * 8, u = Math.asin(n) * r;
    if (y > alto - 8 + fondo) continue;
    punto(f, cx + x, base - alto + y, pietre(u + 200, y, s.pietra, seme, n < -0.55 ? 0 : n < 0.15 ? 1 : n > 0.6 ? -2 : -0.6));
  }
  // Coronamento più largo, con i merli
  for (let y = 0; y < 26; y++) for (let x = -r - 7; x <= r + 7; x++) {
    const n = x / (r + 7), curva = Math.sqrt(1 - n * n) * 7, merlo = y < 11 + curva && ((x + 200) % 18) < 7;
    if (y > 18 + curva || y < curva - 1 || (!cono && merlo)) continue;
    punto(f, cx + x, base - alto - 6 + y, pietre(x + 300, y, s.pietra, seme + 2, n < 0 ? 1 : n > 0.5 ? -1 : 0));
  }
  for (const [d, y] of [[0, 50], [0, 108]]) campo(f, cx + d - 5, base - alto + y, 10, 24, (x, v) => (v < 4 && (x < 2 || x > 7) ? 0 : VETRO[lim(3 - v / 10)]));
  if (cono) for (let y = 0; y < punta; y++) {
    const m = ((r + 12) * y) / punta;
    for (let x = -Math.round(m); x <= m; x++) {
      const n = m ? x / m : 0, curva = Math.sqrt(1 - n * n) * 7 * (y / punta);
      punto(f, cx + x, base - alto - punta + 4 + y + curva, copertura(x + 400, y, { ...s, tetto: "tegole" }, s.tetto === "piano" ? STILI[2].tinte[0] : s.tinte[seme % 2], seme, n < -0.2 ? 1 : n > 0.5 ? -1.4 : 0));
    }
  }
  if (s.neve) muschio(f, 0.5, seme, base - alto + 10, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, r + 9, 11, 7);
  return f;
}

// Pezzo di mura largo una casella: camminamento in alto con i merli, faccia di pietra sotto
function mura(seme: number, quale: number): Figura {
  const s = STILI[quale], f = vuota(56, 122, 116);
  campo(f, 0, 0, 56, 116, (x, y) => {
    if (y < 14) return x % 28 < 17 ? pietre(x + 7, y + 3, s.pietra, seme, y < 3 ? 2 : 1) : 0;
    if (y < 44) return y < 17 ? s.pietra[4] : y > 40 ? s.pietra[5] : s.pietra[lim(2.6 + (macchie(x, y, 6, seme) - 0.5) * 2 - (y < 24 ? 1 : 0))];
    return pietre(x, y, s.pietra, seme, y < 50 ? -1 : 0);
  });
  if (s.neve) muschio(f, 0.45, seme, 40, TAVOLOZZA.neve);
  return f;
}

// Pezzo di mura che va da nord a sud: dall'alto si vede il camminamento con i merli ai due lati
function muraLaterali(seme: number, quale: number): Figura {
  const s = STILI[quale], f = vuota(56, 122, 116);
  campo(f, 2, 0, 52, 116, (x, y) => {
    if (y >= 60) return pietre(x, y, s.pietra, seme, y < 66 ? -1 : x > 42 ? -1 : 0);
    const bordo = x < 9 ? x : x > 42 ? 51 - x : -1;
    if (bordo >= 0) return y % 28 < 17 ? s.pietra[lim((x < 9 ? 4.4 : 3) + (y % 28 < 2 || bordo < 2 ? 1 : 0) - (y % 28 > 14 ? 2 : 0))] : s.pietra[1];
    return s.neve && macchie(x, y, 9, seme) > 0.72 ? TAVOLOZZA.neve[4] : s.pietra[lim(2.6 + (macchie(x, y, 6, seme) - 0.5) * 2 - (x < 14 ? 1 : 0))];
  });
  return f;
}

// Castello delle capitali: mastio, due torri ai lati e grande portone
function castello(quale: number): Figura {
  const s = STILI[quale], f = vuota(452, 452, 436), cx = f.ax, base = f.ay, seme = 700 + quale;
  // Incolla una figura già pronta, appoggiata nel punto indicato
  const incolla = (g: Figura, x: number, y: number) => { for (let v = 0; v < g.h; v++) for (let u = 0; u < g.w; u++) { const c = g.px[v * g.w + u]; if (c >>> 24 === 255) punto(f, x - g.ax + u, y - g.ay + v, c); } };
  incolla(torre(seme + 1, quale, 34, 268), cx - 78, base - 40);
  incolla(torre(seme + 1, quale, 34, 268), cx + 78, base - 40);
  // Mastio
  parete(f, cx - 92, base - 236, 184, 200, { ...s, parete: "pietra", muro: s.pietra }, seme);
  for (const [x, y] of [[-48, 40], [0, 34], [48, 40], [-48, 92], [48, 92]]) finestra(f, cx + x, base - 236 + y, 20, 32, s, null);
  if (s.tetto === "piano" || quale === 1) campo(f, cx - 98, base - 262, 196, 32, (x, y) => (y < 14 && x % 26 > 15 ? 0 : pietre(x, y, s.pietra, seme, y > 26 ? -1 : 1)));
  else falda(f, cx, base - 330, 210, 98, 40, { ...s, tetto: "tegole" }, s.tinte[0], seme);
  // Cortina davanti, con portone e merli
  parete(f, cx - 168, base - 108, 336, 108, { ...s, parete: "pietra", muro: s.pietra }, seme + 3, 0.3);
  campo(f, cx - 172, base - 126, 344, 26, (x, y) => (y < 13 && x % 28 > 16 ? 0 : pietre(x, y, s.pietra, seme, y > 22 ? -1 : 1)));
  porta(f, cx, base, 64, 86, s);
  for (const d of [-70, 70]) campo(f, cx + d - 13, base - 96, 26, 66, (x, y) => (y > 54 && Math.abs(x - 13) > 66 - y ? 0 : y < 3 ? ORO[4] : Math.abs(x - 13) < 4 && y > 14 && y < 44 ? ORO[3] : s.tinte[0][lim(3 + Math.sin(x * 0.5))]));
  incolla(torre(seme + 2, quale, 40, 176), cx - 172, base);
  incolla(torre(seme + 2, quale, 40, 176), cx + 172, base);
  contorna(f);
  ombra(f, 216, 14, 6);
  return f;
}

// Tempio con gradinata, colonne e frontone
function tempio(quale: number): Figura {
  const s = STILI[quale], P = quale === 1 || quale === 4 ? s.pietra : STILI[2].pietra, f = vuota(272, 268, 254), cx = f.ax, base = f.ay, seme = 800 + quale;
  falda(f, cx, base - 236, 236, 84, 58, { ...s, tetto: "tegole" }, s.tetto === "piano" ? STILI[2].tinte[0] : s.tinte[0], seme);
  campo(f, cx - 96, base - 156, 192, 132, (x, y) => pietre(x, y, P, seme, -1.4));
  porta(f, cx, base - 22, 46, 84, { ...s, pietra: P });
  for (const d of [-94, -52, 52, 94]) campo(f, cx + d - 11, base - 152, 22, 130, (x, y) => (y < 9 || y > 121 ? P[lim(x < 3 ? 5 : 4)] : x < 2 || x > 19 ? 0 : P[lim(4.6 - (x / 20) * 3 - (x % 5 < 1 ? 1 : 0))]));
  for (let y = 0; y < 56; y++) for (let x = -Math.round(y * 2.2); x <= y * 2.2; x++) punto(f, cx + x, base - 210 + y, y * 2.2 - Math.abs(x) < 9 || y > 49 ? P[x < 0 ? 5 : 3] : P[2]);
  for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) if (x * x + y * y < 122) punto(f, cx + x, base - 176 + y, ORO[lim(3.4 - (x + y) / 8 - (x * x + y * y < 42 ? 1.5 : 0))]);
  for (let g = 0; g < 3; g++) campo(f, cx - 106 - g * 6, base - 24 + g * 8, 212 + g * 12, 8, (_x, y) => P[y < 3 ? 5 : y < 6 ? 3 : 1]);
  if (s.neve) muschio(f, 0.5, seme, base - 156, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, 124, 9, 6);
  return f;
}

// Pozzo di pietra con la tettoia
function pozzo(): Figura {
  const f = vuota(84, 104, 94), cx = f.ax, base = f.ay, s = STILI[0];
  for (const d of [-26, 26]) campo(f, cx + d - 3, base - 70, 6, 52, (x) => legno[x < 2 ? 4 : 2]);
  for (let y = -34; y <= 0; y++) for (let x = -31; x <= 31; x++) {
    const n = x / 31, c = Math.sqrt(1 - n * n) * 10;
    if (y > -10 + c || y < -26 - c) continue;
    punto(f, cx + x, base + y, y < -26 + c && y > -26 - c ? ((x * x) / 576 + ((y + 26) * (y + 26)) / 49 < 1 ? colore("#16283c") : roccia[4]) : pietre(x + 90, y + 60, roccia, 5, n < 0 ? 1 : -0.6));
  }
  falda(f, cx, base - 92, 76, 30, 10, s, s.tinte[0], 9);
  contorna(f);
  ombra(f, 34, 9, 4);
  return f;
}

// Bancarella del mercato con la tenda a righe e la merce
function bancarella(seme: number, tinta: string): Figura {
  const f = vuota(126, 118, 106), cx = f.ax, base = f.ay, a = caso(seme), T = toni(tinta), B = STILI[0].muro;
  for (const d of [-50, 50]) campo(f, cx + d - 3, base - 78, 6, 78, (x) => legno[x < 2 ? 4 : 2]);
  campo(f, cx - 52, base - 34, 104, 34, (x, y) => legno[lim(y < 8 ? 4 : x % 13 < 1 ? 1 : 2.6 - (y < 11 ? 1 : 0))]);
  for (let i = 0; i < 26; i++) {
    const x = cx - 46 + i * 3.6, y = base - 34 - a() * 5, c = [toni("5a1a1a 8a2a24 c0402c e0683c f49a5c ffd0a0"), toni("4a3a12 7a6220 b0902c d8b844 f0d870 fff4b8"), toni("1a3a1e 2c5a28 4a8234 70a844 9ccc64 d0f0a0")][Math.floor(i / 9)];
    for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (u * u + v * v < 18) punto(f, x + u, y + v, c[lim(3 - (u + v) / 3)]);
  }
  for (let y = 0; y < 34; y++) for (let x = -Math.round(50 + y * 0.32); x <= 50 + y * 0.32; x++) {
    const riga = Math.floor((x + 200) / 14), fondo = y > 24 ? Math.abs(((x + 200) % 14) - 7) : 0;
    if (y > 33 - fondo) continue;
    punto(f, cx + x, base - 104 + y, (riga % 2 ? T : B)[lim(4 - (y > 24 ? 2 : 0) + (y < 3 ? 1 : 0) - (x > 40 ? 1 : 0))]);
  }
  contorna(f);
  ombra(f, 56, 8, 4);
  return f;
}

// Piccoli arredi: 0 botti, 1 casse, 2 covone, 3 lanterna, 4 cartello stradale
function arredo(quale: number): Figura {
  const f = vuota(quale === 2 ? 78 : 66, quale > 2 ? 108 : 66, quale > 2 ? 98 : 58), cx = f.ax, base = f.ay;
  // Una botte in piedi con i cerchi di ferro
  const botte = (x: number, y: number) => {
    for (let v = 0; v < 34; v++) { const m = 11 + Math.sin((v / 33) * Math.PI) * 3; for (let u = -Math.round(m); u <= m; u++) punto(f, x + u, y - 34 + v, v === 7 || v === 8 || v === 25 || v === 26 ? FERRO[u < 0 ? 4 : 2] : v < 4 ? legno[4] : legno[lim(3.4 - (u / m) * 1.6 - ((u + 40) % 6 < 1 ? 1 : 0))]); }
  };
  if (quale === 0) { botte(cx + 2, base - 9); botte(cx - 13, base); botte(cx + 16, base + 1); }
  if (quale === 1) for (const [x, y, l] of [[-15, -8, 28], [14, -2, 26], [-4, 2, 22]]) campo(f, cx + x - l / 2, base + y - l, l, l, (u, v) => legno[lim(u < 3 || v < 3 || u > l - 4 || v > l - 4 ? 4 - (u > l - 4 ? 2 : 0) : Math.abs(u - v) < 2 ? 4 : v % 7 < 1 ? 1 : 2.6)]);
  if (quale === 2) for (let v = 0; v < 48; v++) { const m = 32 * Math.sqrt(1 - (1 - (v + 1) / 49) ** 2); for (let u = -Math.round(m); u <= m; u++) punto(f, cx + u, base - 46 + v, secca[lim(3.4 - (u / 32) * 1.2 - v / 40 + (macchie(u * 2 + 90, v * 0.5, 3, 4) - 0.5) * 3)]); }
  if (quale === 3) {
    campo(f, cx - 3, base - 78, 6, 78, (x) => FERRO[x < 2 ? 4 : 1]);
    campo(f, cx - 9, base - 98, 18, 24, (x, y) => (y < 4 ? FERRO[2] : x < 2 || x > 15 || y > 21 ? FERRO[1] : VETRO[lim(5 - Math.hypot(x - 9, y - 13) / 5)]));
    campo(f, cx - 8, base - 5, 16, 6, (_x, y) => roccia[y < 2 ? 4 : 2]);
  }
  if (quale === 4) {
    campo(f, cx - 4, base - 84, 7, 84, (x) => legno[x < 2 ? 4 : 2]);
    for (const [y, l] of [[-80, 1], [-56, -1]]) campo(f, cx - 27, base + y, 54, 18, (x, v) => { const u = l > 0 ? x : 53 - x; return u > 44 + 9 - Math.abs(v - 9) || u < 2 ? 0 : legno[lim(v < 2 ? 5 : v > 15 ? 1 : v === 8 && u > 10 && u < 40 ? 1 : 3.6 + (macchie(x, v, 5, 3) - 0.5))]; });
  }
  contorna(f);
  ombra(f, quale === 2 ? 34 : quale > 2 ? 13 : 27, quale > 2 ? 5 : 8, 3);
  return f;
}

// Punto da cui esce il fumo di una casa, rispetto al suo appoggio; null se non ha il comignolo
export function camino(variante: number): { x: number; y: number } | null {
  if (Math.floor(variante / 4) === 3) return null;
  const grande = variante % 4 > 1;
  return { x: (variante % 2 ? -1 : 1) * (grande ? 252 : 184) * 0.3, y: grande ? 226 : 196 };
}

const QUALI = [0, 1, 2, 3, 4, 5];

// Edifici per tipo; le varianti seguono l'ordine degli stili
export const EDIFICI = {
  // Per ogni stile: due case piccole e due grandi, con tetti di colore diverso
  casa: QUALI.flatMap((q) => [() => casa(600 + q * 4, q, false, 0), () => casa(601 + q * 4, q, false, 1), () => casa(602 + q * 4, q, true, 0), () => casa(603 + q * 4, q, true, 1)]),
  torre: QUALI.map((q) => () => torre(650 + q, q)),
  // Prima i pezzi visti di fronte, poi quelli laterali
  mura: [...QUALI.map((q) => () => mura(660 + q, q)), ...QUALI.map((q) => () => muraLaterali(670 + q, q))],
  castello: QUALI.map((q) => () => castello(q)),
  tempio: QUALI.map((q) => () => tempio(q)),
  pozzo: [pozzo],
  bancarella: [() => bancarella(1, "4a1418 7a2020 a83028 cc4c38 e47858 f8b090"), () => bancarella(2, "14284a 20406e 305c94 4c80b4 78a8d0 b0d4ec"), () => bancarella(3, "1c3a20 2c5a2c 44803c 66a454 90c478 c4e4a8")],
  arredo: [0, 1, 2, 3, 4].map((q) => () => arredo(q)),
};
