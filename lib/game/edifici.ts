// ─────────────────────────────────────────────────────────────
// EDIFICI — disegna in pixel art case, torri, mura, castelli, templi e arredi: ogni città-regno ha materiali e forme sue
// Colori e scelte di ogni popolo stanno in stili.ts; qui c'è solo come si disegnano
// ─────────────────────────────────────────────────────────────

import { TAVOLOZZA, caso, colore, contorna, grana, macchie, muschio, ombra, punto, toni, vuota, type Figura, type Rampa } from "./natura";
import { FERRO, ORO, STILI, VETRO, nelSimbolo, type Stile } from "./stili";

const { legno, roccia, secca } = TAVOLOZZA;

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

// Tono di un punto di muro, secondo il materiale di chi costruisce; w e h sono le misure della parete
function materia(x: number, y: number, w: number, h: number, s: Stile, seme: number, luce: number): number {
  const m = s.muro;
  switch (s.parete) {
    case "ferro": {
      // Lastre di ferro imbullonate sopra la pietra scura
      if (y > h * 0.62) return pietre(x, y, s.pietra, seme, luce);
      const u = x % 34, v = y % 30;
      return u < 1 || v < 1 ? m[0] : (u > 3 && u < 7 || u > 28 && u < 32) && v > 3 && v < 7 ? FERRO[4 - (v > 5 ? 2 : 0)] : FERRO[lim(1.7 + luce + (macchie(x, y, 9, seme) - 0.5) * 1.6 + (v < 3 ? 1 : 0))];
    }
    case "liscia": {
      // Grandi lastre levigate con un riflesso in diagonale
      const u = (x + (Math.floor(y / 26) % 2) * 20) % 40, v = y % 26, riflesso = (x + y * 0.6 + seme * 13) % 74 < 9 ? 1 : 0;
      return m[lim(u < 1 || v < 1 ? 2 + luce : 3.4 + luce + riflesso + (macchie(x, y, 22, seme) - 0.5))];
    }
    case "dipinta": {
      // Intonaco bianco tra montanti rossi, con onde e pesci dipinti in basso
      if (x % 46 < 5 || y < 5 || y > h - 6) return s.travi[lim(3 + luce)];
      const onda = h - 26 + Math.sin(x * 0.14 + seme) * 5;
      if (y > onda && y < h - 5) return s.tinte[0][lim((y - onda) % 7 < 2 ? 5 : 3 + luce)];
      return m[lim(4 + luce + (macchie(x, y, 12, seme) > 0.7 ? -0.6 : 0))];
    }
    case "lamiera": {
      // Lamiere di recupero, ognuna di un altro metallo, con i bulloni
      const r = Math.floor(y / 28), X = x + (r % 2) * 17, c = Math.floor(X / 38), u = X - c * 38, v = y - r * 28, id = grana(c, r, seme), quale = id < 0.4 ? m : id < 0.7 ? FERRO : s.tinte[1];
      if (u < 1 || v < 1) return quale[0];
      if ((u === 4 || u === 33) && (v === 4 || v === 23)) return quale[5];
      return quale[lim((id > 0.8 && u % 6 < 2 ? 2 : 3) + luce + (macchie(x, y, 6, seme) > 0.72 ? -1 : 0) + (v < 3 ? 1 : 0))];
    }
    case "canne": {
      // Canne legate in verticale con le corde
      const u = x % 7, corda = y % 24 < 3;
      return corda ? legno[lim(3 + luce - (y % 24 > 1 ? 1 : 0))] : m[lim(u < 1 ? 1 : 2.8 + luce + (u < 3 ? 1 : u > 5 ? -1 : 0) + (grana(Math.floor(x / 7), Math.floor(y / 24), seme) - 0.5) * 1.4)];
    }
    case "intonaco": return y > h - 14 ? s.travi[lim(3 + luce)] : m[lim(3.7 + luce + (macchie(x, y, 14, seme) - 0.5) * 1.6)];
    case "argilla": return m[lim(((macchie(x, y, 18, seme) * 0.6 + macchie(x, y, 5, seme + 1) * 0.4) - 0.5) * 4 + 3 + luce)];
    case "assi": { const u = x % 12; return m[lim(u < 1 ? 0 : 2.6 + (grana(Math.floor(x / 12), 1, seme) - 0.5) * 1.6 + (u < 3 ? 1 : 0) + (macchie(x * 3, y, 9, seme) > 0.72 ? -1 : 0) + luce)]; }
    case "graticcio": {
      // Intonaco chiaro tra montanti e traverse di legno
      const passo = w / Math.max(2, Math.round(w / 46)), u = x % passo, k = Math.floor(x / passo), H = h - 15, v = y / H;
      const trave = u < 5 || x > w - 6 || y < 5 || y > H - 6 || Math.abs(y - H * 0.5) < 3 || (v > 0.5 && Math.abs((k % 2 ? u / passo : 1 - u / passo) - (v - 0.5) * 2) < 0.09);
      return trave ? s.travi[lim(2.5 + (macchie(x, y, 4, seme) - 0.5) * 2 + luce)] : m[lim((macchie(x, y, 11, seme) > 0.7 ? 3 : 4) + luce)];
    }
    default: return pietre(x, y, m, seme, luce);
  }
}

const SUOLO_PIETRA = new Set(["graticcio", "argilla", "assi", "lamiera"]); // muri che poggiano su uno zoccolo di pietra

// Disegna una parete larga w e alta h, con zoccolo di pietra e ombra sotto la gronda; "scarpa" la allarga verso il basso
export function parete(f: Figura, x0: number, y0: number, w: number, h: number, s: Stile, seme: number, luce = 0, scarpa = 0) {
  campo(f, x0 - scarpa, y0, w + scarpa * 2, h, (X, y) => {
    const x = X - scarpa, fuori = scarpa * (y / h);
    if (x < -fuori || x > w + fuori) return 0;
    const l = luce + (y < 8 ? -2 : y < 13 ? -1 : 0) + (x > w * 0.82 ? -1 : 0);
    if (SUOLO_PIETRA.has(s.parete) && y > h - 15) return pietre(x + x0 + 60, y, s.pietra, seme + 1, l);
    return materia(x + 60, y, w, h, s, seme, l);
  });
}

// Disegna una porta di legno con la soglia e gli stipiti
export function porta(f: Figura, cx: number, base: number, w: number, h: number, s: Stile) {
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
export function finestra(f: Figura, cx: number, y0: number, w: number, h: number, s: Stile, imposte: Rampa | null) {
  if (imposte) for (const l of [-1, 1]) campo(f, cx + l * (w / 2 + 7) - 5, y0 - 1, 10, h + 2, (x, y) => imposte[lim(y % 5 < 1 ? 1 : x < 2 ? 4 : 3)]);
  campo(f, cx - w / 2 - 3, y0 - 3, w + 6, h + 6, (x, y) => {
    const dentro = x > 2 && y > 2 && x < w + 3 && y < h + 3;
    if (!dentro) return s.travi[y < 3 ? 4 : 2];
    if (Math.abs(x - w / 2 - 3) < 1 || Math.abs(y - h / 2 - 3) < 1) return s.travi[1];
    return s.vetro[lim(3.4 - (y / h) * 1.6 + (x < w / 2 ? 0.6 : 0))];
  });
  campo(f, cx - w / 2 - 6, y0 + h + 3, w + 12, 4, (_x, y) => s.pietra[y < 1 ? 5 : 2]);
}

// Tono di un punto del tetto: tegole tonde, strati di paglia, piastre imbullonate o scaglie a punta
function copertura(x: number, y: number, s: Stile, col: Rampa, seme: number, luce: number): number {
  if (s.manto === "paglia") {
    const strato = y % 26;
    return col[lim(3 + luce + (macchie(x, y * 0.18, 2.4, seme) - 0.5) * 3 + (strato > 22 ? -2 : strato < 4 ? 1 : 0))];
  }
  if (s.manto === "piastre") {
    const r = Math.floor(y / 20), X = x + (r % 2) * 14, u = X % 30, v = y - r * 20;
    if (u < 1 || v < 1) return col[0];
    if ((u === 4 || u === 26) && v === 4) return FERRO[5];
    return col[lim(2.8 + luce + (v < 3 ? 1 : v > 16 ? -1 : 0) + (macchie(x, y, 7, seme) - 0.5) * 1.6)];
  }
  const punta = s.manto === "scaglie", fila = Math.floor(y / 10), v = y - fila * 10, X = x + (fila % 2) * 7, u = ((X % 14) + 14) % 14, id = grana(Math.floor(X / 14), fila, seme), da = Math.abs(u - 7);
  // La tegola è tonda in basso, la scaglia a punta: sotto si vede l'ombra della fila seguente
  if (v > 9 - (punta ? da * 0.9 : da > 5 ? 3 : da > 3 ? 1 : 0) || u < 1) return col[lim(1 + luce)];
  return col[lim((id < 0.2 ? 2 : id > 0.85 ? 4 : 3) + luce + (v < 2 ? -1 : u < 4 && v > 3 ? 1 : 0))];
}

// Tetto a falda visto di fronte e dall'alto: più stretto al colmo, con la gronda in fondo
export function falda(f: Figura, cx: number, y0: number, largo: number, h: number, rientro: number, s: Stile, col: Rampa, seme: number) {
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

// Riempie una forma riga per riga: "meta" dà la mezza larghezza, "c" il colore da x, y e posizione tra i bordi (-1..1)
export function sagoma(f: Figura, cx: number, y0: number, h: number, meta: (y: number) => number, c: (x: number, y: number, n: number) => number) {
  for (let y = 0; y < h; y++) {
    const m = Math.round(meta(y));
    for (let x = -m; x <= m; x++) { const q = c(x, y, m ? x / m : 0); if (q) punto(f, cx + x, y0 + y, q); }
  }
}

// Disegna il simbolo del segno, con ogni punto grande "lato" pixel
function simbolo(f: Figura, cx: number, cy: number, lato: number, s: Stile, col: Rampa, rilievo = false) {
  campo(f, Math.round(cx - lato * 5.5), Math.round(cy - lato * 5.5), lato * 11, lato * 11, (x, y) => {
    const i = Math.floor(x / lato), j = Math.floor(y / lato);
    if (!nelSimbolo(s, i, j)) return rilievo && (nelSimbolo(s, i - 1, j) && x % lato < 2 || nelSimbolo(s, i, j - 1) && y % lato < 2) ? col[0] : 0;
    return col[lim(rilievo ? (!nelSimbolo(s, i, j - 1) && y % lato < 2 || !nelSimbolo(s, i - 1, j) && x % lato < 2 ? 5 : 3.4 - (y / (lato * 11)) * 0.8) : 4)];
  });
}

// Drappo appeso con i colori della regione e il simbolo del segno
export function drappo(f: Figura, cx: number, y0: number, w: number, h: number, s: Stile) {
  campo(f, Math.round(cx - w / 2), y0, w, h, (x, y) => {
    const coda = h - Math.abs(x - w / 2) * 0.55 + w * 0.12;
    if (y > coda) return 0;
    return y < 3 || x < 2 || x > w - 3 || y > coda - 3 ? s.metallo[lim(4 - (x > w / 2 ? 1 : 0))] : s.stoffa[lim(2.8 + Math.sin(x * 0.45) * 0.9 - (y < 7 ? 1 : 0))];
  });
  const lato = Math.floor((w - 6) / 11);
  if (lato > 0) simbolo(f, cx, y0 + h * 0.42, lato, s, s.metallo);
}

// Fiammella o luce che brilla, con il cuore chiaro
export function fiamma(f: Figura, cx: number, base: number, w: number, h: number, col: Rampa) {
  sagoma(f, cx, base - h, h, (y) => { const k = y / h; return (w / 2) * Math.sin(Math.pow(k, 0.75) * Math.PI * 0.86) * (0.4 + k * 0.7); }, (x, y, n) => col[lim(2 + (y / h) * 3.4 - Math.abs(n) * 1.8)]);
}

// Quanto è alto il tetto di uno stile sopra una parete larga w
export function altoTetto(s: Stile, w: number): number {
  const k = { falda: 0.46, terrazza: 0.27, merli: 0.2, guglia: 0.78, tenda: 0.6, roccia: 0.5, nido: 0.56, capanna: 0.5, pagoda: 0.62, lama: 0.72, lamiera: 0.42, gradoni: 0.36, zolla: 0.44, chiglia: 0.42, lastra: 0.4 }[s.tetto];
  return Math.round(Math.min(150, w * k) + 8);
}

// Disegna il tetto di uno stile appoggiato sopra una parete larga w; "y" è il bordo alto della parete
export function tetto(f: Figura, cx: number, y: number, w: number, s: Stile, col: Rampa, seme: number) {
  const h = altoTetto(s, w), cima = y - h, sporto = 16;
  switch (s.tetto) {
    case "terrazza":
      // Terrazza con parapetto e cupola sulle case grandi
      campo(f, cx - w / 2 - 4, cima, w + 8, h + 8, (x, v) => v > h - 2 ? s.muro[lim((v < h + 2 ? 5 : 3) - (x > w * 0.85 ? 1 : 0))] : x < 9 || x > w - 2 || v < 8 ? s.muro[v < 3 || x < 3 ? 5 : 4] : col[lim(2.4 + (macchie(x, v, 14, seme) - 0.5) * 2 - (x < 15 || v < 14 ? 1 : 0))]);
      break;
    case "merli":
      // Tetto piatto di guerra: merli, punte di ferro e due corna di toro
      campo(f, cx - w / 2 - 8, cima + 8, w + 16, h, (x, v) => (v < 13 && x % 30 > 17 ? 0 : v > h - 5 ? FERRO[1] : v > 16 && v < 20 ? FERRO[4] : pietre(x + 9, v, s.pietra, seme, v < 4 ? 1.4 : 0)));
      for (let x = -w / 2 + 1; x < w / 2; x += 30) sagoma(f, cx + x, cima - 8, 18, (v) => v / 4.5, (_x, _v, n) => FERRO[n < 0 ? 4 : 2]);
      for (const l of [-1, 1]) for (let i = 0; i <= 46; i++) { const k = i / 46, r = 7 * (1 - k * 0.85); for (let v = -r; v <= r; v++) punto(f, cx + l * (10 + Math.sin(k * 1.7) * 34), cima + 20 + v - k * k * 34, s.metallo === FERRO ? toni("3c342e 6c6252 9c907a c4b89c e0d8c0 f8f4e4")[lim(3.6 - (v / r) * 1.6 + k)] : FERRO[3]); }
      break;
    case "guglia": {
      // Falda ripidissima con pinnacoli e la punta d'oro
      falda(f, cx, cima, w + 18, h, w * 0.4, s, col, seme);
      for (const [x, a] of [[0, 0], [-w / 2 - 2, h * 0.55], [w / 2 + 2, h * 0.55]]) {
        const base = x ? y + 6 : cima + 6;
        if (x) sagoma(f, cx + x, base - a, a, (v) => Math.min(7, v * 0.16), (_x, v, n) => (v > a * 0.5 ? s.muro : col)[lim(4 - (n + 1) * 1.2)]);
        sagoma(f, cx + x, base - a - 14, 18, (v) => (v < 9 ? v * 0.2 : v < 14 ? 3.4 : 1.5), (_x, _v, n) => ORO[n < 0 ? 5 : 3]);
      }
      // Rosone luminoso
      sagoma(f, cx, y - h * 0.42, 27, (v) => Math.sqrt(Math.max(0, 182 - (v - 13) ** 2)), (x, v) => { const d = Math.hypot(x, v - 13); return d > 11 ? ORO[4] : Math.abs(Math.sin(Math.atan2(v - 13, x) * 3)) < 0.18 || Math.abs(d - 5) < 1 ? ORO[2] : s.vetro[lim(5 - d / 4)]; });
      break;
    }
    case "nido": {
      // Cono di piume sopra un anello di rami intrecciati
      sagoma(f, cx, cima, h, (v) => (w / 2 + sporto) * Math.pow(v / h, 0.82), (x, v, n) => copertura(x + 400, v, s, v % 40 < 20 ? col : s.tinte[1], seme, n < -0.3 ? 1 : n > 0.5 ? -1.3 : 0));
      for (let i = 0; i < 9; i++) sagoma(f, cx - w / 2 - 8 + i * (w + 16) / 8, y - 7, 22, (v) => 4.5 * Math.sin((v / 22) * Math.PI), (x, v) => (i % 2 ? col : s.muro)[lim(x === 0 ? 5 : 3.5 - v / 12)]);
      for (const [x, a] of [[-8, 26], [0, 38], [9, 24]]) sagoma(f, cx + x, cima - a + 8, a, (v) => 5 * Math.sin((v / a) * Math.PI), (u, v) => (x ? s.tinte[1] : col)[lim(u === 0 ? 5 : 4 - v / 16)]);
      break;
    }
    case "capanna":
      // Cupola di paglia spettinata con la frangia sulla gronda
      sagoma(f, cx, cima, h + 12, (v) => { const k = Math.min(1, v / h); return (w / 2 + sporto) * Math.sqrt(1 - (1 - k) ** 2) + (v > h - 4 ? grana(v, 1, seme) * 4 : 0); }, (x, v, n) => (v > h && grana(x >> 1, 2, seme) < (v - h) / 12 ? 0 : copertura(x * 1 + 400, v, s, col, seme, (n < -0.3 ? 1 : n > 0.5 ? -1 : 0) - (v > h - 3 ? 1 : 0))));
      sagoma(f, cx, cima - 12, 18, (v) => 5 + (v < 5 ? 5 - v : v / 5), (_x, v) => (v > 5 && v < 9 ? legno[2] : col[lim(4 - v / 9)]));
      break;
    case "pagoda": {
      // Due tetti uno sull'altro con le punte rivolte in su
      const falde = (y0: number, alto: number, largo: number) => {
        for (let v = 0; v < alto; v++) { const m = largo * (0.42 + 0.58 * Math.pow(v / alto, 1.5)); for (let x = -Math.round(m); x <= m; x++) { const n = x / m, su = Math.pow(Math.abs(n), 5) * 15 * (v / alto); punto(f, cx + x, y0 + v - su, v > alto - 5 ? s.travi[v > alto - 2 ? 1 : 4] : v < 5 ? col[v < 2 ? 5 : 4] : copertura(x + 400, v, s, col, seme, n < -0.3 ? 1 : n > 0.6 ? -1 : 0)); } }
      };
      const sopra = h * 0.44, sotto = h * 0.42;
      campo(f, cx - w * 0.27, y - sotto - h * 0.16, w * 0.54, h * 0.2, (x) => (x % 16 < 4 ? s.travi[3] : s.vetro[4]));
      falde(y - sotto + 6, sotto, w / 2 + 22);
      falde(y - sotto - h * 0.14 - sopra + 4, sopra, w * 0.27 + 20);
      sagoma(f, cx, y - sotto - h * 0.14 - sopra - 14, 20, (v) => (v < 12 ? 4 * Math.sin((v / 12) * Math.PI) : 2), () => s.metallo[4]);
      break;
    }
    case "lama":
      // Lame ricurve di ossidiana con una vena di luce
      for (const [x, k, l] of [[-w * 0.33, 0.66, 0.4], [w * 0.33, 0.66, 0.4], [0, 1, 0.62]]) {
        const a = h * k;
        for (let v = 0; v < a + 5; v++) { const t = Math.min(1, v / a), m = (w * l + (x ? 0 : 8)) * (0.03 + 0.55 * Math.pow(t, 1.7) + 0.32 * t) * 0.92, piega = Math.sin((1 - t) * 2.2) * (x < 0 ? -9 : x > 0 ? 9 : 0) * (1 - t); for (let u = -Math.round(m); u <= m; u++) { const n = m ? u / m : 0; punto(f, cx + x + u + piega, y - a + v, Math.abs(u) < 1.4 && t > 0.3 ? s.vetro[lim(2 + t * 2.4)] : copertura(u + 400, v, s, col, seme, n < -0.15 ? 1 : n > 0.4 ? -1.2 : 0)); } }
      }
      break;
    case "lamiera": {
      // Tetto storto di lamiere, un tubo che sbuffa e un ingranaggio
      for (let x = -w / 2 - 12; x <= w / 2 + 12; x++) { const k = (x + w / 2 + 12) / (w + 24), a = h * (0.45 + 0.45 * k); for (let v = 0; v < a; v++) punto(f, cx + x, y - a + v + 4, v < 4 ? FERRO[v < 2 ? 5 : 2] : v > a - 4 ? FERRO[1] : copertura(x + 400, v, s, grana(Math.floor((x + 400) / 34), 4, seme) < 0.35 ? s.tinte[1] : col, seme, (x + 400) % 34 < 2 ? -2 : 0)); }
      ingranaggio(f, cx - w * 0.22, y - h * 0.62, 25, s.metallo, seme);
      break;
    }
    case "gradoni":
      // Terrazze rientranti, fascia rossa e ornamento d'oro
      for (const [k, a, b] of [[1, 0.55, 0], [0.62, 0.45, 0.55]]) campo(f, cx - (w * k) / 2 - 3, y - h * (a + b), w * k + 6, h * a + 3, (x, v) => (v < 4 ? s.pietra[v < 2 ? 5 : 3] : v < 17 ? (x % 20 > 8 && x % 20 < 13 && v > 7 && v < 12 ? ORO[4] : s.travi[lim(3 - (x > w * k * 0.85 ? 1 : 0))]) : s.muro[lim(3.8 - (x > w * k * 0.85 ? 1 : 0))]));
      sagoma(f, cx, cima - 20, 22, (v) => (v < 8 ? v * 0.5 : v < 12 ? 6 : 9), (_x, v, n) => ORO[lim(4.5 - (n + 1) - (v > 12 ? 1 : 0))]);
      break;
    case "zolla":
      // Collinetta d'erba fiorita sopra la casa
      sagoma(f, cx, cima, h + 8, (v) => (w / 2 + sporto + 4) * Math.pow(1 - (1 - Math.min(1, v / h)) ** 2.4, 0.5), (x, v, n) => {
        const orlo = v > h - 2 + grana((x + 400) >> 2, 5, seme) * 9 - 6;
        if (orlo) return v > h + 3 ? 0 : TAVOLOZZA.terra[lim(3 - v % 3)];
        const fiore = grana((x + 400) >> 2, v >> 2, seme + 3);
        if (fiore > 0.955) return (fiore > 0.98 ? s.stoffa : ORO)[5];
        return col[lim(3 + (macchie(x + 400, v, 6, seme) - 0.5) * 3 + (n < -0.3 ? 0.8 : n > 0.5 ? -1 : 0) + (v < 8 ? 1 : 0))];
      });
      break;
    case "chiglia": {
      // Una barca rovesciata al posto del tetto
      sagoma(f, cx, cima, h + 4, (v) => (w / 2 + sporto) * Math.pow(1 - (1 - v / (h + 4)) ** 2, 0.42), (x, v, n) => { const riga = (v + Math.abs(n) ** 3 * 14) % 13; return v > h - 1 ? s.travi[1] : riga < 1.4 ? col[0] : col[lim(3 + (macchie(x * 0.4 + 400, v, 6, seme) - 0.5) * 2.4 + (riga < 4 ? 1 : 0) + (n > 0.5 ? -1 : 0) - (v > h * 0.7 ? 0.6 : 0))]; });
      campo(f, cx - w * 0.36, cima - 5, w * 0.72, 9, (_x, v) => s.travi[lim(4 - v / 2.5)]);
      // Una toppa di tela
      campo(f, cx + w * 0.12, y - h * 0.62, 34, 28, (x, v) => (x < 2 || v < 2 || x > 31 || v > 25 ? ((x + v) % 5 < 2 ? s.travi[0] : s.stoffa[4]) : s.stoffa[lim(3 + Math.sin(x * 0.5))]));
      break;
    }
    case "lastra":
      // Frontone di pietra pallida con una fiammella che non consuma
      sagoma(f, cx, cima + h * 0.3, h * 0.7 + 4, (v) => (w / 2 + 12) * Math.min(1, 0.12 + v / (h * 0.62)), (x, v, n) => (v < 4 || Math.abs(n) > 0.92 || v > h * 0.7 - 3 ? s.muro[n < 0 ? 5 : 4] : s.pietra[lim(2.4 + (macchie(x + 400, v, 16, seme) - 0.5) * 2)]));
      fiamma(f, cx, y - 8, 24, 34, s.vetro);
      fiamma(f, cx, cima + h * 0.3 + 3, 13, 22, s.vetro);
      break;
    case "roccia": case "tenda":
      // Cupola di mattoni, usata sui palazzi di chi vive in tende o nella roccia
      sagoma(f, cx, cima, h + 4, (v) => (w / 2 + 4) * Math.pow(1 - (1 - v / (h + 4)) ** 2, 0.5) * (v < h * 0.16 ? 0.7 + v / h : 1), (x, v, n) => (v > h - 6 ? s.metallo[lim(4 - (n + 1))] : col[lim(3.4 - (n + 0.3) * 1.7 - (v / h) * 0.5 + (Math.abs(Math.sin(Math.asin(n) * 5)) < 0.13 ? -1.4 : 0) + (macchie(x + 400, v, 7, seme) - 0.5))]));
      sagoma(f, cx, cima - 22, 26, (v) => (v < 10 ? 1.5 : v < 18 ? 5 : 2), (_x, _v, n) => s.metallo[n < 0 ? 5 : 3]);
      break;
    default:
      falda(f, cx, cima, w + 32, h + 6, w > 200 ? 34 : 26, s, col, seme);
  }
}

// Ruota dentata con il mozzo
export function ingranaggio(f: Figura, cx: number, cy: number, r: number, col: Rampa, seme: number) {
  for (let y = -r - 5; y <= r + 5; y++) for (let x = -r - 5; x <= r + 5; x++) {
    const d = Math.hypot(x, y), a = Math.atan2(y, x), dente = Math.sin(a * 9 + seme) > 0 ? 5 : 0;
    if (d > r + dente || d < r * 0.24 || (d < r * 0.68 && d > r * 0.42 && Math.abs(Math.sin(a * 2)) > 0.36)) continue;
    punto(f, cx + x, cy + y, col[lim(3.2 - (x + y) / r + (d > r * 0.85 ? 0.5 : 0))]);
  }
}

// Pali, tavolato e scaletta delle case sospese; "piano" è l'altezza del pavimento sopra il suolo
function pali(f: Figura, cx: number, base: number, w: number, piano: number, s: Stile, scala: number) {
  for (const d of [-0.46, -0.16, 0.16, 0.46]) campo(f, cx + d * w - 5, base - piano, 10, piano + (Math.abs(d) < 0.3 ? -3 : 2), (x, y) => s.travi[lim((x < 3 ? 4 : x > 7 ? 1 : 3) - (y < 10 ? 2 : 0) - (Math.abs(d) < 0.3 ? 1 : 0))]);
  for (let x = -w * 0.46; x < w * 0.46; x++) { const k = (x + w * 0.46) / (w * 0.31), v = k % 1; if (piano > 40) for (let t = 0; t < 4; t++) punto(f, cx + x, base - piano + 8 + (Math.floor(k) % 2 ? 1 - v : v) * (piano - 16) + t, s.travi[t < 2 ? 3 : 1]); }
  campo(f, cx - w / 2 - 14, base - piano - 4, w + 28, 13, (x, y) => (x % 15 < 1 ? legno[0] : legno[lim(y < 3 ? 5 : y > 10 ? 1 : 3)]));
  campo(f, cx + scala - 17, base - piano + 6, 34, piano - 4, (x, y) => (x < 4 || x > 29 ? legno[x < 2 || x > 31 ? 4 : 2] : y % 9 < 5 ? legno[lim(y % 9 < 2 ? 5 : 3)] : 0));
}

// Tenda del deserto a righe, con i pali, l'ingresso aperto e i tiranti; la grande ha due punte
function tenda(seme: number, q: number, grande: boolean, tinta: 0 | 1): Figura {
  const s = STILI[q], col = s.tinte[tinta], w = grande ? 256 : 190, h = grande ? 158 : 138, f = vuota(w + 50, h + 62, h + 50), cx = f.ax, base = f.ay, punte = grande ? [-w * 0.2, w * 0.2] : [0];
  // Il telo scende dalle punte con una curva e poi cade dritto
  for (let x = -w / 2; x <= w / 2; x++) {
    const d = Math.min(...punte.map((p) => Math.abs(x - p))) / (w / 2 - Math.abs(punte[0])), su = h * (0.42 + 0.58 * Math.pow(1 - Math.min(1, d), 1.7)), fondo = Math.cos((x / w) * Math.PI) * 5 - 4;
    const riga = Math.floor((x + 400) / 21) % 2, gronda = h * 0.4;
    for (let y = 0; y < su + fondo; y++) {
      const k = su - y, orlo = k < gronda && k > gronda - 13 - Math.abs(((x + 400) % 21) - 10) * 0.5;
      punto(f, cx + x, base - su + y, orlo ? s.metallo[lim(k > gronda - 4 ? 5 : 3)] : (riga ? col : s.muro)[lim(3.6 + Math.sin(x * 0.3 + y * 0.02) * 0.7 - (k < gronda ? 1.2 : 0) - (x > w * 0.32 ? 1 : 0) + (y < 5 ? 1 : 0))]);
    }
  }
  // Ingresso: due lembi aperti e la luce calda dentro
  sagoma(f, cx, base - 74, 74, (y) => 7 + y * 0.32, (x, y, n) => (Math.abs(n) > 0.72 ? s.stoffa[lim(4 - Math.abs(n) * 1.6 + (x < 0 ? 1 : 0))] : y > 62 ? s.stoffa[2 + (x + 80) % 8 % 2] : s.vetro[lim(1 + (y / 74) * 2.2 - Math.abs(n))]));
  for (const p of punte) {
    campo(f, cx + p - 3, base - h - 26, 6, 30, (x) => legno[x < 2 ? 4 : 2]);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 30 - Math.abs(y - 8) * 3; x++) punto(f, cx + p + 3 + x, base - h - 26 + y + Math.sin(x * 0.3) * 2, s.stoffa[lim(4 - x / 18)]);
  }
  for (const l of [-1, 1]) for (let i = 0; i < 40; i++) for (let t = 0; t < 2; t++) punto(f, cx + l * (w / 2 - 4 + i * 0.5), base - 42 + i + t, secca[t ? 2 : 4]);
  contorna(f);
  ombra(f, w / 2 + 6, 9, 6);
  return f;
}

// Casa dei nani: facciata squadrata scavata in uno sperone di roccia
function scavata(seme: number, q: number, grande: boolean, tinta: 0 | 1): Figura {
  const s = STILI[q], w = grande ? 262 : 198, h = grande ? 196 : 168, f = vuota(w + 40, h + 30, h + 18), cx = f.ax, base = f.ay, R = tinta ? s.tinte[1] : s.tinte[0], a = caso(seme);
  const denti = Array.from({ length: 9 }, () => a());
  // Sperone di roccia a facce, con la cima spezzata
  sagoma(f, cx, base - h, h, (y) => { const i = Math.min(7.99, (y / h) * 8), k = Math.floor(i), v = denti[k] * (1 - (i - k)) + denti[k + 1] * (i - k); return (w / 2) * Math.min(1, 0.3 + Math.pow(y / h, 0.62) * 0.7) - v * 13; }, (x, y, n) => {
    const spigolo = macchie(x + 400 + y * 0.5, y * 0.35, 30, seme), crepa = Math.abs(macchie(x + 400, y, 21, seme + 2) - 0.5) < 0.022;
    return R[lim(crepa ? 1 : 3 + (spigolo > 0.6 ? -1 : spigolo < 0.4 ? 0.9 : 0) + (n < -0.45 ? 0.8 : n > 0.45 ? -1.1 : 0) + (y < 12 ? 1 : 0) + (macchie(x + 400, y, 4, seme) - 0.5) * 1.2)];
  });
  // Facciata: pilastri, architrave con rune, porta
  const L = grande ? 148 : 104, H = grande ? 112 : 94;
  campo(f, cx - L / 2, base - H, L, H, (x, y) => (x < 13 || x > L - 14 ? s.muro[lim((x % (L - 14) < 3 ? 5 : 4) - (y % 30 < 2 ? 2 : 0) - (x > L / 2 ? 1 : 0))] : y < 21 ? (y < 3 || y > 17 ? s.metallo[y < 2 ? 5 : 2] : (grana(Math.floor(x / 5), Math.floor(y / 5), seme) > 0.55 && x % 5 < 3 && y % 5 < 4 ? s.vetro[4] : s.muro[1])) : pietre(x, y, s.muro, seme, y < 28 ? -2 : -0.8)));
  porta(f, cx, base, 40, 62, { ...s, pietra: s.metallo });
  for (const d of grande ? [-48, 48] : []) finestra(f, cx + d, base - 74, 16, 26, s, null);
  for (const [d, y] of grande ? [[-62, 134], [58, 128], [0, 150]] : [[-14, 122], [22, 132]]) campo(f, cx + d - 6, base - y, 12, 13, (x, v) => (x < 2 || v < 2 || x > 9 ? s.muro[1] : s.vetro[lim(4 - v / 5)]));
  contorna(f);
  ombra(f, w / 2 + 4, 10, 7);
  return f;
}

// Casa di uno stile: parete, porta, finestre e tetto; la grande ha più finestre e il drappo della regione
export function casa(seme: number, q: number, grande: boolean, tinta: 0 | 1): Figura {
  const s = STILI[q];
  if (s.tetto === "tenda") return tenda(seme, q, grande, tinta);
  if (s.tetto === "roccia") return scavata(seme, q, grande, tinta);
  const col = s.tinte[tinta], w = Math.round((grande ? 252 : 184) * (s.stretta ?? 1)), alto = (grande ? 98 : 88) + (s.alza ?? 0) - (s.palo ? 14 : 0), su = s.palo ?? 0, h = altoTetto(s, w);
  const f = vuota(w + 60, alto + h + su + 64, alto + h + su + 52), cx = f.ax, base = f.ay, piano = base - su, x0 = cx - w / 2, verso = tinta ? 1 : -1;
  const px = cx + verso * (grande ? 0 : w * 0.2);
  if (su) pali(f, cx, base, w, su, s, px - cx);
  parete(f, x0, piano - alto, w, alto, s, seme, 0, s.tetto === "gradoni" ? 9 : 0);
  if (s.tetto === "zolla") {
    // Porta tonda con la cornice colorata
    sagoma(f, px, piano - 62, 62, (y) => Math.min(29, Math.sqrt(Math.max(0, 900 - (y - 30) ** 2)) + (y > 30 ? (y - 30) * 0.4 : 0)), (x, y, n) => (Math.abs(n) > 0.84 || y < 5 ? s.travi[x < 0 ? 5 : 3] : Math.abs(x) < 1 ? s.stoffa[1] : Math.hypot(x - 8, y - 34) < 3.4 ? ORO[5] : s.stoffa[lim(3 + ((x + 60) % 9 < 1 ? -1 : 0) - n * 0.8)]));
  } else porta(f, px, piano, 38, 66, s);
  const imposte = ["graticcio", "assi"].includes(s.parete) ? s.tinte[tinta ? 0 : 1] : null, alta = (s.alza ?? 0) > 20;
  for (const d of grande ? [-0.35, -0.18, 0.18, 0.35] : [-verso * 0.24]) if (Math.abs(cx + d * w - px) > 38) finestra(f, cx + d * w, piano - alto + (alta ? 26 : 30), alta ? 16 : 22, alta ? 48 : 26, s, grande || s.palo ? null : imposte);
  if (s.camino && s.tetto !== "lamiera") comignolo(f, cx - verso * w * 0.3 - 11, piano - alto - h - 10, s, seme);
  tetto(f, cx, piano - alto, w, s, col, seme);
  if (s.tetto === "lamiera") campo(f, cx + w * 0.3 - 8, piano - alto - h - 18, 17, 40, (x, y) => (y < 5 || y % 16 < 2 ? s.metallo[lim(5 - x / 5)] : FERRO[lim(4 - x / 5)]));
  if (grande && s.tetto === "falda") {
    // Abbaino al centro del tetto
    const y0 = piano - alto - 62;
    campo(f, cx - 27, y0, 54, 44, (x, y) => (s.parete === "pietra" ? pietre(x, y, s.muro, seme) : s.muro[y < 6 ? 2 : 4]));
    finestra(f, cx, y0 + 12, 20, 22, s, null);
    for (let y = 0; y < 30; y++) for (let x = -Math.round(6 + y * 1.05); x <= 6 + y * 1.05; x++) punto(f, cx + x, y0 - 24 + y, y > 26 ? s.travi[1] : copertura(x + 400, y, s, col, seme, x > 0 ? -1 : 0.6));
  }
  // Bandierine di preghiera sotto la gronda
  if (s.tetto === "gradoni") for (let i = 0; i < Math.floor(w / 17); i++) { const x = x0 + 8 + i * 17, y = piano - alto + 6 + Math.sin((i / (w / 17)) * Math.PI) * 13; campo(f, x, y, 11, 13, (_u, v) => [s.stoffa, s.tinte[0], ORO, s.tinte[1], s.muro][i % 5][lim(4 - v / 7)]); }
  if (grande && s.segno && s.tetto !== "zolla") for (const d of [-0.265, 0.265]) drappo(f, cx + d * w, piano - alto + 12, 18, 46, s);
  if (s.neve) muschio(f, 0.6, seme, base - alto + 2, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, w / 2 + 10, 9, 7);
  return f;
}

// Torre rotonda: il corpo è della pietra del posto, la cima cambia con lo stile
export function torre(seme: number, q: number, r = 38, alto = 190): Figura {
  const s = STILI[q], legnosa = s.recinto === "palizzata", punta = { terrazza: 60, merli: 22, tenda: 66, roccia: 40, nido: 84, capanna: 62, pagoda: 96, lama: 104, lamiera: 50, gradoni: 34, zolla: 48, chiglia: 60, lastra: 54, guglia: 128, falda: 80 }[s.tetto];
  const f = vuota(r * 2 + 56, Math.round(alto + punta + 44), Math.round(alto + punta + 28)), cx = f.ax, base = f.ay, cima = base - alto, col = s.tinte[seme % 2];
  // Corpo della torre
  for (let y = 0; y <= alto; y++) for (let x = -r; x <= r; x++) {
    const n = x / r, fondo = Math.sqrt(1 - n * n) * 8, u = Math.asin(n) * r, l = n < -0.55 ? 0 : n < 0.15 ? 1 : n > 0.6 ? -2 : -0.6;
    if (y > alto - 8 + fondo) continue;
    punto(f, cx + x, cima + y, legnosa ? (y % 46 < 5 ? FERRO[lim(3 + l)] : s.muro[lim(((u + 200) % 13 < 1.4 ? 1 : 3 + (grana(Math.floor((u + 200) / 13), 2, seme) - 0.5) * 1.6) + l)]) : s.parete === "liscia" || s.parete === "intonaco" ? materia(Math.floor(u) + 200, y, 400, alto + 60, s, seme, l) : pietre(u + 200, y, s.pietra, seme, l));
  }
  // Coronamento più largo, con i merli
  for (let y = 0; y < 26; y++) for (let x = -r - 7; x <= r + 7; x++) {
    const n = x / (r + 7), curva = Math.sqrt(1 - n * n) * 7;
    if (y > 18 + curva || y < curva - 1 || (s.tetto === "merli" && y < 11 + curva && (x + 200) % 18 < 7)) continue;
    punto(f, cx + x, cima - 6 + y, legnosa ? s.travi[lim(3 + (n < 0 ? 1 : -0.5) - (y % 9 < 1 ? 2 : 0))] : pietre(x + 300, y, s.pietra, seme + 2, n < 0 ? 1 : n > 0.5 ? -1 : 0));
  }
  for (const y of [50, 108]) campo(f, cx - 5, cima + y, 10, 24, (x, v) => (v < 4 && (x < 2 || x > 7) ? 0 : s.vetro[lim(3 - v / 10)]));
  drappo(f, cx, cima + 78, 30, 62, s);
  // Cima: riprende il tetto delle case di quel popolo
  if (["falda", "terrazza"].includes(s.tetto)) for (let y = 0; y < punta; y++) sagoma(f, cx, cima - punta + 4 + y, 1, () => ((r + 12) * y) / punta, (x, _v, n) => copertura(x + 400, y, { ...s, manto: "tegole" }, col, seme, n < -0.2 ? 1 : n > 0.5 ? -1.4 : 0));
  else if (s.tetto === "lastra") fiamma(f, cx, cima + 4, 40, 58, s.vetro);
  else if (s.tetto === "roccia") { campo(f, cx - 20, cima - 14, 40, 14, (x) => s.metallo[lim(5 - x / 9)]); fiamma(f, cx, cima - 10, 34, 42, s.vetro); }
  else if (s.tetto === "guglia") falda(f, cx, cima - punta + 6, r * 2 + 18, punta, r + 6, s, col, seme);
  else tetto(f, cx, cima + 2, r * 2 * (s.tetto === "merli" ? 0.7 : 1), s, col, seme);
  if (s.neve) muschio(f, 0.5, seme, cima + 10, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, r + 9, 11, 7);
  return f;
}

// Pezzo di recinto largo una casella: mura con i merli o palizzata di tronchi appuntiti
function mura(seme: number, q: number): Figura {
  const s = STILI[q], f = vuota(56, 122, 116);
  if (s.recinto === "palizzata") {
    campo(f, 0, 0, 56, 116, (x, y) => { const k = Math.floor(x / 14), u = x % 14, su = 22 + grana(k, 1, seme) * 12 + Math.abs(u - 7) * 2.2; return y < su ? 0 : (y > 52 && y < 59) || (y > 92 && y < 98) ? s.travi[lim(4 - (y % 7) * 0.6)] : s.muro[lim(u < 1 ? 0 : 3.4 - (u / 14) * 2 + (y < su + 5 ? 1.5 : 0) + (macchie(x * 2, y * 0.4, 5, seme) - 0.5) * 1.6)]; });
    return f;
  }
  campo(f, 0, 0, 56, 116, (x, y) => {
    if (y < 14) return x % 28 < 17 ? pietre(x + 7, y + 3, s.pietra, seme, y < 3 ? 2 : 1) : 0;
    if (y < 44) return y < 17 ? s.pietra[4] : y > 40 ? s.pietra[5] : s.pietra[lim(2.6 + (macchie(x, y, 6, seme) - 0.5) * 2 - (y < 24 ? 1 : 0))];
    if (s.segno && y > 56 && y < 63) return s.metallo[lim(4 - (y - 56) / 2)]; // fascia di metallo del popolo
    return s.parete === "liscia" ? materia(x, y, 400, 400, s, 3, y < 50 ? -1 : 0) : pietre(x, y, s.pietra, seme, y < 50 ? -1 : 0);
  });
  if (s.neve) muschio(f, 0.45, seme, 40, TAVOLOZZA.neve);
  return f;
}

// Pezzo di recinto che va da nord a sud, visto dall'alto
function muraLaterali(seme: number, q: number): Figura {
  const s = STILI[q], f = vuota(56, 122, 116);
  if (s.recinto === "palizzata") {
    // Tronchi in fila: si vedono le punte una dietro l'altra
    for (let k = 0; k < 5; k++) sagoma(f, 28, k * 14, 116 - k * 14, (y) => Math.min(11, 1 + y * 0.8), (x, y, n) => s.muro[lim((y < 7 ? 5 : 3) - n * 1.6 - (y > 16 && y < 22 ? 1 : 0))]);
    return f;
  }
  campo(f, 2, 0, 52, 116, (x, y) => {
    if (y >= 60) return pietre(x, y, s.pietra, seme, y < 66 ? -1 : x > 42 ? -1 : 0);
    const bordo = x < 9 ? x : x > 42 ? 51 - x : -1;
    if (bordo >= 0) return y % 28 < 17 ? s.pietra[lim((x < 9 ? 4.4 : 3) + (y % 28 < 2 || bordo < 2 ? 1 : 0) - (y % 28 > 14 ? 2 : 0))] : s.pietra[1];
    return s.neve && macchie(x, y, 9, seme) > 0.72 ? TAVOLOZZA.neve[4] : s.pietra[lim(2.6 + (macchie(x, y, 6, seme) - 0.5) * 2 - (x < 14 ? 1 : 0))];
  });
  return f;
}

// Castello delle capitali: mastio con il tetto del popolo, quattro torri e grande portone
function castello(q: number): Figura {
  const s = STILI[q], f = vuota(500, 520, 504), cx = f.ax, base = f.ay, seme = 700 + q;
  // Incolla una figura già pronta, appoggiata nel punto indicato
  const incolla = (g: Figura, x: number, y: number) => { for (let v = 0; v < g.h; v++) for (let u = 0; u < g.w; u++) { const c = g.px[v * g.w + u]; if (c >>> 24 === 255) punto(f, x - g.ax + u, y - g.ay + v, c); } };
  // I nani scavano il palazzo nella montagna
  if (s.tetto === "roccia") sagoma(f, cx, base - 400, 392, (y) => 226 * Math.min(1, 0.12 + Math.pow(y / 392, 0.7)) - macchie(y, 3, 26, seme) * 22, (x, y, n) => s.tinte[1][lim(3 + (macchie(x + 400 + y * 0.5, y * 0.35, 44, seme) - 0.5) * 4 - n * 1.2 + (macchie(x + 400, y, 6, seme) - 0.5) * 1.4)]);
  else for (const l of [-1, 1]) incolla(torre(seme + 1, q, 34, 250), cx + l * 82, base - 40);
  // Mastio
  const M = { ...s, parete: s.parete === "graticcio" ? "pietra" as const : s.parete };
  parete(f, cx - 92, base - 240, 184, 204, M, seme);
  for (const [x, y] of [[-48, 40], [48, 40], [-48, 92], [48, 92]]) finestra(f, cx + x, base - 240 + y, 20, 32, s, null);
  drappo(f, cx, base - 224, 50, 96, s);
  tetto(f, cx, base - 238, 184, s, s.tinte[0], seme);
  // Cortina davanti, con portone e merli
  parete(f, cx - 168, base - 108, 336, 108, M, seme + 3, 0.3);
  if (s.recinto === "palizzata") campo(f, cx - 172, base - 130, 344, 30, (x, y) => { const u = x % 16; return y < Math.abs(u - 8) * 1.6 ? 0 : s.travi[lim(u < 1 ? 0 : 4 - u / 6)]; });
  else campo(f, cx - 172, base - 126, 344, 26, (x, y) => (y < 13 && x % 28 > 16 ? 0 : s.segno && y > 20 ? s.metallo[lim(5 - (y - 20) / 2)] : pietre(x, y, s.pietra, seme, y > 22 ? -1 : 1)));
  porta(f, cx, base, 64, 86, s);
  for (const d of [-78, 78]) drappo(f, cx + d, base - 96, 38, 72, s);
  for (const l of [-1, 1]) incolla(torre(seme + 2, q, 40, 170), cx + l * 172, base);
  contorna(f);
  ombra(f, 216, 14, 6);
  return f;
}

// Tempio con gradinata, colonne e il simbolo del segno; il tetto è quello del popolo
function tempio(q: number): Figura {
  const s = STILI[q], P = s.segno ? s.pietra : q === 4 ? s.pietra : STILI[2].pietra, aperto = !["falda", "terrazza", "guglia"].includes(s.tetto), f = vuota(290, 330, 314), cx = f.ax, base = f.ay, seme = 800 + q;
  if (aperto) tetto(f, cx, base - 154, 208, s, s.tinte[0], seme);
  else falda(f, cx, base - 236, 236, 84, 58, { ...s, manto: "tegole" }, s.tetto === "terrazza" ? STILI[2].tinte[0] : s.tinte[0], seme);
  campo(f, cx - 96, base - 156, 192, 132, (x, y) => pietre(x, y, P, seme, -1.4));
  porta(f, cx, base - 22, 46, 84, { ...s, pietra: P });
  for (const d of [-94, -52, 52, 94]) campo(f, cx + d - 11, base - 152, 22, 130, (x, y) => (y < 9 || y > 121 ? P[lim(x < 3 ? 5 : 4)] : x < 2 || x > 19 ? 0 : (d % 4 && y % 40 < 5 && s.segno ? s.metallo : P)[lim(4.6 - (x / 20) * 3 - (x % 5 < 1 ? 1 : 0))]));
  if (!aperto) sagoma(f, cx, base - 210, 56, (y) => y * 2.2, (x, y) => (y * 2.2 - Math.abs(x) < 9 || y > 49 ? P[x < 0 ? 5 : 3] : P[2]));
  // Medaglione con il segno
  const alto = base - (aperto ? 138 : 176);
  sagoma(f, cx, alto - 21, 42, (y) => Math.sqrt(Math.max(0, 441 - (y - 21) ** 2)), (x, y) => { const d = Math.hypot(x, y - 21); return d > 17 ? s.metallo[lim(4 - (x + y - 21) / 14)] : s.stoffa[2]; });
  simbolo(f, cx, alto, 2, s, s.metallo);
  for (let g = 0; g < 3; g++) campo(f, cx - 106 - g * 6, base - 24 + g * 8, 212 + g * 12, 8, (_x, y) => P[y < 3 ? 5 : y < 6 ? 3 : 1]);
  if (s.neve) muschio(f, 0.5, seme, base - 156, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, 124, 9, 6);
  return f;
}

// Monumento al centro delle capitali: il segno del popolo su un piedistallo, con due luci ai lati
function monumento(q: number): Figura {
  const s = STILI[q], f = vuota(130, 176, 164), cx = f.ax, base = f.ay;
  for (const [y, w, h] of [[0, 104, 12], [12, 88, 10], [22, 66, 40], [62, 78, 8]]) campo(f, cx - w / 2, base - y - h, w, h, (x, v) => (h > 20 ? pietre(x, v, s.pietra, q, x > w * 0.7 ? -1 : 0.4) : s.pietra[lim((v < 3 ? 5 : 3) - (x > w * 0.75 ? 1 : 0))]));
  campo(f, cx - 22, base - 52, 44, 20, (x, y) => (x < 2 || y < 2 || x > 41 || y > 17 ? s.metallo[4] : s.stoffa[lim(2 + (y % 5 < 1 && x > 7 && x < 36 ? 2 : 0))]));
  simbolo(f, cx, base - 112, 7, s, s.metallo, true);
  for (const l of [-1, 1]) fiamma(f, cx + l * 46, base - 8, 12, 24, s.vetro);
  contorna(f);
  ombra(f, 54, 9, 4);
  return f;
}

// Lampione di ogni popolo
function lampione(q: number): Figura {
  const s = STILI[q], f = vuota(66, 124, 114), cx = f.ax, base = f.ay, luce = s.vetro;
  // Palo dritto alto h
  const palo = (h: number, w: number, col: Rampa) => campo(f, cx - w / 2, base - h, w, h, (x, y) => col[lim((x < w * 0.35 ? 4 : 2) - (y % 23 < 2 ? 1 : 0))]);
  const piede = (w: number, col: Rampa) => campo(f, cx - w / 2, base - 6, w, 7, (_x, y) => col[y < 2 ? 5 : 2]);
  // Globo luminoso
  const globo = (x: number, y: number, r: number) => sagoma(f, x, y - r, r * 2, (v) => Math.sqrt(Math.max(0, r * r - (v - r) ** 2)), (u, v) => luce[lim(5 - Math.hypot(u + r * 0.2, v - r * 0.8) / (r * 0.42))]);
  switch (s.lampione) {
    case "braciere": palo(62, 9, FERRO); for (const l of [-1, 1]) for (let i = 0; i < 26; i++) campo(f, cx + l * (3 + i * 0.6), base - 26 + i, 3, 3, () => FERRO[2]); sagoma(f, cx, base - 74, 16, (y) => 20 - y * 0.7, (_x, y, n) => FERRO[lim((y < 3 ? 5 : 3) - n)]); fiamma(f, cx, base - 70, 30, 40, luce); break;
    case "cristallo": palo(66, 5, s.pietra); piede(20, s.pietra); for (const l of [-1, 1]) for (let i = 0; i < 20; i++) campo(f, cx + l * (3 + Math.sin(i / 7) * 13), base - 64 - i, 3, 2, () => ORO[4]); sagoma(f, cx, base - 112, 40, (y) => (y < 15 ? y * 0.75 : 11 - (y - 15) * 0.42), (x, y, n) => luce[lim((x < 0 ? 5 : 3) - (Math.abs(n) > 0.8 ? 1 : 0) - y / 40)]); break;
    case "torcia": palo(64, 8, s.pietra); piede(24, s.pietra); sagoma(f, cx, base - 80, 18, (y) => 14 - y * 0.55, (_x, y, n) => ORO[lim((y < 4 ? 5 : 3.6) - n * 1.4)]); fiamma(f, cx, base - 76, 24, 36, luce); drappo(f, cx, base - 58, 18, 32, s); break;
    case "ottone": palo(98, 5, legno); for (let i = 0; i < 24; i++) campo(f, cx + i, base - 98 + (i * i) / 90, 2, 4, () => legno[3]); sagoma(f, cx + 21, base - 90, 34, (y) => (y < 6 ? y : y < 26 ? 10 : 10 - (y - 26)), (x, y) => (y < 6 || y > 26 || (x + 30 + y) % 7 < 2 ? s.metallo[4] : luce[4])); break;
    case "runa": sagoma(f, cx, base - 88, 90, (y) => (y < 10 ? 9 + y * 0.6 : 15 + y * 0.03), (x, y, n) => { const u = Math.floor((x + 12) / 4), v = Math.floor((y - 16) / 5); return y > 14 && y < 68 && u > 0 && u < 5 && grana(u, v, 5 + q) > 0.52 ? luce[lim(4 - (v % 2))] : s.muro[lim(3.4 - n * 1.3 + (y < 3 ? 1.6 : 0))]; }); break;
    case "gabbia": palo(104, 6, legno); for (let i = 0; i < 22; i++) campo(f, cx - i, base - 104 + (i * i) / 60, 2, 4, () => legno[4]); globo(cx - 20, base - 74, 9); sagoma(f, cx - 20, base - 92, 32, (y) => 13 * Math.sin((Math.min(31, y + 2) / 33) * Math.PI), (x, y, n) => (Math.abs(n) > 0.86 || y < 3 || y > 28 || (x + 26) % 8 < 1 ? s.muro[4] : 0)); sagoma(f, cx + 5, base - 112, 28, (y) => 4 * Math.sin((y / 28) * Math.PI), (x) => s.tinte[0][x ? 3 : 5]); break;
    case "carta": palo(108, 6, s.travi); campo(f, cx - 26, base - 106, 52, 5, (_x, y) => s.travi[y < 2 ? 5 : 3]); for (const [l, y] of [[-1, 0], [1, 14]]) { campo(f, cx + l * 17, base - 102, 1, y + 4, () => s.travi[1]); sagoma(f, cx + l * 17, base - 98 + y, 30, (v) => 12 * Math.sin(((v + 4) / 38) * Math.PI), (_x, v, n) => (v < 3 || v > 26 ? s.travi[1] : (l < 0 ? luce : s.travi)[lim((v % 6 < 1 ? 3 : 5) - Math.abs(n) * 1.4)])); } break;
    case "canna": palo(96, 7, s.muro); globo(cx, base - 90, 8); sagoma(f, cx, base - 104, 30, (y) => (y < 7 ? 5 + y : 11), (x, y, n) => (y < 7 ? s.tinte[0][3] : Math.abs(n) > 0.86 || y > 26 || y < 9 ? legno[3] : Math.hypot(x, y - 16) > 8 ? toni("16382c 245a40 368058 5ca474 90c898 ccecc4")[2] : 0)); for (const l of [-1, 1]) sagoma(f, cx + l * 7, base - 30, 30, (y) => 3 * Math.sin((y / 30) * Math.PI), () => s.tinte[1][3]); break;
    case "serpe": palo(70, 7, s.pietra); for (let y = 0; y < 76; y++) { const x = Math.sin(y * 0.16) * 8; campo(f, cx + x - 3, base - 78 + y, 7, 1, (u) => s.tinte[1][lim(5 - u * 0.6 - (y % 6 < 2 ? 1 : 0))]); } sagoma(f, cx + 2, base - 90, 14, (y) => 5 + Math.sin((y / 14) * Math.PI) * 4, (x, y) => (Math.abs(x) === 4 && y === 5 ? luce[5] : s.tinte[1][4])); fiamma(f, cx, base - 86, 20, 32, luce); break;
    case "tubo": palo(86, 8, FERRO); for (let i = 0; i < 20; i++) campo(f, cx - 4 + i, base - 90, 2, 8, (_u, v) => s.metallo[lim(5 - v / 2)]); globo(cx + 17, base - 70, 11); campo(f, cx + 8, base - 88, 19, 9, (x, y) => s.metallo[lim(5 - x / 6 - (y > 6 ? 1 : 0))]); ingranaggio(f, cx, base - 40, 9, s.metallo, 2); break;
    case "campana": palo(100, 6, s.travi); for (let i = 0; i < 5; i++) campo(f, cx + 3, base - 98 + i * 13, 20 - i * 2, 11, (x, y) => [s.stoffa, s.tinte[0], ORO, s.tinte[1], s.muro][i][lim(4 - x / 12 - (y > 8 ? 1 : 0))]); sagoma(f, cx, base - 112, 14, (y) => 2 + y * 0.4, (_x, _y, n) => ORO[n < 0 ? 5 : 3]); piede(26, s.pietra); fiamma(f, cx - 11, base - 6, 10, 16, luce); fiamma(f, cx + 11, base - 6, 10, 16, luce); break;
    case "fiore": for (let y = 0; y < 86; y++) campo(f, cx + Math.sin(y / 26) * 8 - 2, base - y, 5, 1, (x) => s.tinte[0][x < 2 ? 4 : 2]); for (const [y, l] of [[30, 1], [50, -1]]) sagoma(f, cx + Math.sin(y / 26) * 8 + l * 10, base - y - 5, 10, (v) => 9 * Math.sin((v / 10) * Math.PI), (_x, v) => s.tinte[0][lim(5 - v / 3)]); globo(cx, base - 84, 10); for (let k = 0; k < 6; k++) { const g = (k / 6) * Math.PI * 2; sagoma(f, cx + Math.cos(g) * 14, base - 89 + Math.sin(g) * 11, 13, (v) => 6 * Math.sin((v / 13) * Math.PI), (_x, v) => s.stoffa[lim(5 - v / 5)]); } globo(cx, base - 83, 8); break;
    case "stella": for (let y = 0; y < 94; y++) campo(f, cx + y * 0.06 - 5, base - y, 6, 1, (x) => s.travi[lim(x < 2 ? 4 : 2)]); for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) { const d = Math.hypot(x, y), a = Math.atan2(y, x), r = 8 + 8 * Math.pow(Math.abs(Math.cos(a * 2)), 5); if (d < r) punto(f, cx + 2 + x, base - 96 + y, luce[lim(5 - d / 4)]); } break;
    case "anima": sagoma(f, cx, base - 20, 20, (y) => 9 + y * 0.35, (_x, y, n) => s.muro[lim((y < 3 ? 5 : 3) - n)]); fiamma(f, cx, base - 40, 30, 52, luce); fiamma(f, cx + 17, base - 26, 9, 16, luce); fiamma(f, cx - 18, base - 58, 7, 13, luce); break;
    default:
      palo(78, 6, FERRO);
      campo(f, cx - 9, base - 98, 18, 24, (x, y) => (y < 4 ? FERRO[2] : x < 2 || x > 15 || y > 21 ? FERRO[1] : luce[lim(5 - Math.hypot(x - 9, y - 13) / 5)]));
      piede(16, roccia);
  }
  contorna(f);
  ombra(f, 14, 5, 3);
  return f;
}

// Disegni delle insegne: boccale, incudine, sacco di monete, ampolla
const MESTIERI = [
  "...........|..#####....|.#######...|.#.....###.|.#.#.#.#.#.|.#.#.#.#.#.|.#.#.#.###.|.#.#.#.#...|.#.....#...|.#######...|...........",
  "...........|.....####..|.....####..|...........|##########.|.#########.|...######..|....####...|....####...|..#######..|..#######..",
  "....###....|.....#.....|....###....|...#####...|..###.###..|.###...###.|.##.###.##.|.###...###.|.####.####.|..#######..|...........",
  "....###....|....#.#....|....#.#....|....#.#....|...#...#...|..#.....#..|.#..#.#..#.|.#########.|.#########.|..#######..|...........",
].map((r) => r.split("|"));

// Insegna di bottega appesa a un braccio, con i colori della città
function insegna(q: number, mestiere: number): Figura {
  const s = STILI[q], f = vuota(66, 118, 108), cx = f.ax, base = f.ay;
  campo(f, cx - 24, base - 100, 6, 100, (x) => s.travi[x < 2 ? 4 : 2]);
  campo(f, cx - 24, base - 96, 48, 5, (_x, y) => s.metallo[y < 2 ? 5 : 3]);
  for (const x of [-6, 16]) campo(f, cx + x, base - 91, 2, 8, () => FERRO[3]);
  campo(f, cx - 14, base - 84, 38, 38, (x, y) => {
    const tondo = s.recinto === "palizzata" || s.tetto === "pagoda", d = Math.hypot(x - 18.5, y - 18.5);
    if (tondo ? d > 19 : (Math.min(x, 37 - x) + Math.min(y, 37 - y) < 5)) return 0;
    if (tondo ? d > 16 : x < 3 || y < 3 || x > 34 || y > 34) return s.metallo[lim(4 - (x + y) / 40)];
    return MESTIERI[mestiere][Math.floor((y - 2) / 3)]?.[Math.floor((x - 2) / 3)] === "#" ? s.metallo[5] : s.stoffa[lim(2.4 - y / 40)];
  });
  contorna(f);
  ombra(f, 13, 4, -14);
  return f;
}

// Gonfalone della regione, ai lati delle porte e della piazza
function gonfalone(q: number): Figura {
  const s = STILI[q], f = vuota(66, 164, 154), cx = f.ax, base = f.ay;
  campo(f, cx - 3, base - 144, 6, 144, (x) => s.travi[x < 2 ? 4 : 2]);
  campo(f, cx - 24, base - 138, 48, 5, (_x, y) => s.metallo[y < 2 ? 5 : 3]);
  sagoma(f, cx, base - 152, 12, (y) => 4 * Math.sin(((y + 1) / 13) * Math.PI), (_x, _y, n) => s.metallo[n < 0 ? 5 : 3]);
  drappo(f, cx, base - 134, 42, 84, s);
  campo(f, cx - 11, base - 6, 22, 7, (_x, y) => s.pietra[y < 2 ? 5 : 2]);
  contorna(f);
  ombra(f, 14, 5, 3);
  return f;
}

// Pozzo di pietra con la tettoia
function pozzo(q: number): Figura {
  const f = vuota(84, 104, 94), cx = f.ax, base = f.ay, s = STILI[q];
  for (const d of [-26, 26]) campo(f, cx + d - 3, base - 70, 6, 52, (x) => legno[x < 2 ? 4 : 2]);
  for (let y = -34; y <= 0; y++) for (let x = -31; x <= 31; x++) {
    const n = x / 31, c = Math.sqrt(1 - n * n) * 10;
    if (y > -10 + c || y < -26 - c) continue;
    punto(f, cx + x, base + y, y < -26 + c && y > -26 - c ? ((x * x) / 576 + ((y + 26) * (y + 26)) / 49 < 1 ? colore("#16283c") : s.pietra[4]) : pietre(x + 90, y + 60, s.pietra, 5, n < 0 ? 1 : -0.6));
  }
  falda(f, cx, base - 92, 76, 30, 10, s, s.tinte[0], 9);
  contorna(f);
  ombra(f, 34, 9, 4);
  return f;
}

// Bancarella del mercato: tenda con i colori della città e la merce tipica del posto
function bancarella(q: number, quale: number): Figura {
  const s = STILI[q], f = vuota(126, 118, 106), cx = f.ax, base = f.ay, a = caso(quale + 1), T = [s.stoffa, s.tinte[0], s.tinte[1]][quale], B = quale === 1 && s.segno ? s.metallo : STILI[0].muro, merce = s.merce.map(toni);
  for (const d of [-50, 50]) campo(f, cx + d - 3, base - 78, 6, 78, (x) => s.travi[x < 2 ? 4 : 2]);
  campo(f, cx - 52, base - 34, 104, 34, (x, y) => legno[lim(y < 8 ? 4 : x % 13 < 1 ? 1 : 2.6 - (y < 11 ? 1 : 0))]);
  for (let i = 0; i < 26; i++) {
    const x = cx - 46 + i * 3.6, y = base - 34 - a() * 5, c = merce[(Math.floor(i / 9) + quale) % 2];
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
  const s = STILI[Math.floor(variante / 4)];
  if (!s.camino) return null;
  const w = Math.round((variante % 4 > 1 ? 252 : 184) * (s.stretta ?? 1)), y = (variante % 4 > 1 ? 98 : 88) + (s.alza ?? 0) + altoTetto(s, w) + 14;
  return { x: (s.tetto === "lamiera" || !(variante % 2) ? 1 : -1) * w * 0.3, y };
}

// Quanto la porta di una casa è spostata dal centro, in pixel disegnati
export function portaCasa(variante: number): number {
  const s = STILI[Math.floor(variante / 4)];
  if (variante % 4 > 1 || s.tetto === "tenda" || s.tetto === "roccia") return 0;
  return (variante % 2 ? 1 : -1) * Math.round(184 * (s.stretta ?? 1)) * 0.2;
}

const QUALI = STILI.map((_s, i) => i);
export const MESTIERI_INSEGNE = MESTIERI.length;

// Edifici per tipo; le varianti seguono l'ordine degli stili
export const EDIFICI = {
  // Per ogni stile: due case piccole e due grandi, con tetti di colore diverso
  casa: QUALI.flatMap((q) => [() => casa(600 + q * 4, q, false, 0), () => casa(601 + q * 4, q, false, 1), () => casa(602 + q * 4, q, true, 0), () => casa(603 + q * 4, q, true, 1)]),
  torre: QUALI.map((q) => () => torre(650 + q, q)),
  // Per ogni stile il pezzo visto di fronte e quello laterale
  mura: QUALI.flatMap((q) => [() => mura(660 + q, q), () => muraLaterali(670 + q, q)]),
  castello: QUALI.map((q) => () => castello(q)),
  tempio: QUALI.map((q) => () => tempio(q)),
  pozzo: QUALI.map((q) => () => pozzo(q)),
  monumento: QUALI.map((q) => () => monumento(q)),
  lampione: QUALI.map((q) => () => lampione(q)),
  gonfalone: QUALI.map((q) => () => gonfalone(q)),
  insegna: QUALI.flatMap((q) => MESTIERI.map((_m, m) => () => insegna(q, m))),
  bancarella: QUALI.flatMap((q) => [0, 1, 2].map((k) => () => bancarella(q, k))),
  arredo: [0, 1, 2, 3, 4].map((q) => () => arredo(q)),
};
