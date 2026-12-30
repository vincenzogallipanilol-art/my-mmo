// ─────────────────────────────────────────────────────────────
// NATURA — disegna in pixel art alberi, cespugli, rocce, tronchi e fiori del mondo della Home
// Nessuna immagine da scaricare: ogni figura nasce dal codice, con la stessa tavolozza e la stessa luce
// ─────────────────────────────────────────────────────────────

// Una figura pronta: pixel già colorati e punto d'appoggio a terra (ax, ay)
export type Figura = { w: number; h: number; ax: number; ay: number; px: Uint32Array };
type Rampa = number[];
type Lobo = [number, number, number, number]; // centro x, centro y, raggio x, raggio y
type Caso = () => number;

// ── Colori ────────────────────────────────────────────────────

// Converte un colore esadecimale nel formato dei pixel del canvas
export function colore(hex: string, alfa = 255): number {
  const n = parseInt(hex.slice(1), 16);
  return ((alfa << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
}

// Prepara una scala di toni, dal più scuro al più chiaro
export function toni(testo: string): Rampa {
  return testo.split(" ").map((h) => colore("#" + h));
}

const CONTORNO = colore("#15111d");
const OMBRA = colore("#0d0f1c", 96);

export const TAVOLOZZA = {
  erba: toni("1f3329 28432d 325332 3d6336 4c743b 638845"),
  terra: toni("33262a 4a3630 5e4738 735a44 8a6f52 a68a64"),
  lastre: toni("22222f 353c48 46525a 546266 6b7c78 93a897"),
  bordi: toni("2d2629 51473f 71675a 8c8570 a49e84 c6c1a0"),
  foglia: toni("13211f 1b3b2a 28592f 3f7c34 63a03c 98c24e"),
  fogliaScura: toni("111d21 17342e 204d36 2f6b3c 4b8c47 7bb05a"),
  fogliaChiara: toni("1a2a1d 2b4a26 46702c 6b9636 97b944 c9d863"),
  pino: toni("0f1b23 163238 1d4a46 2a6653 438762 74ad79"),
  autunno: toni("2a1720 552726 8a3d27 bd622b dd9138 f3c45c"),
  legno: toni("1c1319 382523 553a2e 74533b 98724c c39d69"),
  roccia: toni("1f1e2b 353742 4d515b 6b7077 8f9592 bfc2b2"),
  rocciaBruna: toni("2a2027 473834 655145 856d59 a88e72 cfb691"),
  rocciaRossa: toni("35141b 5e2522 87392a a95236 c77149 e49a68"),
  neve: toni("5d7590 87a1b6 aec5d3 cddee6 e6eff2 fbfdfd"),
  ghiaccio: toni("2e4560 4d6d8b 7396b0 9cbccd c2dae3 e8f4f6"),
  secca: toni("33241c 5a4028 80603a a5834b c6a665 e2cb8c"),
  acacia: toni("23241a 414223 62652b 868a38 aaae4c cbcd70"),
  giungla: toni("0c1f1a 14382a 1f5a34 33803a 55a33f 86c553"),
  cactus: toni("142a26 1f4636 2f6644 468753 6ea865 a4ca82"),
  canna: toni("26301f 3d4b28 5b6b33 7f8c42 a3a957 c9c77c"),
  fungo: toni("2e131c 6b1f27 a3302c cf4d36 e98a5c f8d9ad"),
};

// ── Strumenti ─────────────────────────────────────────────────

// Crea un generatore di numeri casuali che, a parità di seme, dà sempre gli stessi numeri
export function caso(seme: number): Caso {
  let s = (seme * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Numero casuale fisso per ogni punto intero
export function grana(x: number, y: number, seme = 0): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seme, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Rumore morbido a macchie grandi "passo" pixel, tra 0 e 1
export function macchie(x: number, y: number, passo: number, seme = 0): number {
  const fx = x / passo, fy = y / passo, ix = Math.floor(fx), iy = Math.floor(fy);
  let u = fx - ix, v = fy - iy;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = grana(ix, iy, seme), b = grana(ix + 1, iy, seme), c = grana(ix, iy + 1, seme), d = grana(ix + 1, iy + 1, seme);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Crea una figura vuota con il punto d'appoggio indicato
function vuota(w: number, h: number, ay = h - 8, ax = w >> 1): Figura {
  return { w, h, ax, ay, px: new Uint32Array(w * h) };
}

// Colora un pixel se cade dentro la figura
function punto(f: Figura, x: number, y: number, c: number) {
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && y >= 0 && x < f.w && y < f.h) f.px[y * f.w + x] = c;
}

// Luce di una superficie curva: arriva dall'alto a sinistra, come sui personaggi
function luce(nx: number, ny: number): number {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return Math.max(0, Math.min(1, (-nx * 0.42 - ny * 0.6 + nz * 0.6) * 0.85 + 0.12));
}

// Trasforma la luce (0-1) in uno dei toni della scala
function tono(l: number): number {
  return l < 0.16 ? 0 : l < 0.34 ? 1 : l < 0.53 ? 2 : l < 0.73 ? 3 : l < 0.9 ? 4 : 5;
}

// Aggiunge il contorno scuro attorno alla figura
function contorna(f: Figura) {
  const p = f.px.slice(), { w, h } = f;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (p[i]) continue;
    if ((x > 0 && p[i - 1]) || (x < w - 1 && p[i + 1]) || (y > 0 && p[i - w]) || (y < h - 1 && p[i + w])) f.px[i] = CONTORNO;
  }
}

// Stende l'ombra a terra sotto la figura, spostata verso destra
function ombra(f: Figura, rx: number, ry: number, dx = 4) {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const px = Math.round(f.ax + dx + x), py = Math.round(f.ay + y), i = py * f.w + px;
    if (px < 0 || py < 0 || px >= f.w || py >= f.h || f.px[i]) continue;
    const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
    if (d < 0.8 || (d < 1 && (px + py) % 2 === 0)) f.px[i] = OMBRA;
  }
}

// ── Pezzi di base ─────────────────────────────────────────────

// Disegna un ramo o un tronco: tubo con venature di corteccia, più stretto da un capo se serve
function ramo(f: Figura, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, col: Rampa, seme = 0) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, m = Math.max(r0, r1) + 1;
  // Il lato in luce è quello rivolto verso l'alto a sinistra
  const verso = (-dy / l) * -0.6 + (dx / l) * -0.8 > 0 ? 1 : -1;
  for (let y = Math.floor(Math.min(y0, y1) - m); y <= Math.max(y0, y1) + m; y++) for (let x = Math.floor(Math.min(x0, x1) - m); x <= Math.max(x0, x1) + m; x++) {
    const k = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (l * l)));
    const r = r0 + (r1 - r0) * k;
    if (Math.hypot(x - x0 - dx * k, y - y0 - dy * k) > r) continue;
    const lato = (((x - x0) * -dy + (y - y0) * dx) / l / r) * verso;
    const vena = macchie(lato * r + 60, k * l * 0.16 + seme * 9, 2.2, 5 + seme);
    let t = 2.7 + lato * 1.7 + (vena - 0.5) * 2.4;
    if (vena < 0.24) t = Math.min(t, 1);
    punto(f, x, y, col[Math.max(0, Math.min(5, Math.round(t)))]);
  }
}

// Stampa un ciuffetto di foglie: chiaro in alto, scuro in basso
function ciuffetto(f: Figura, cx: number, cy: number, r: number, t: number, col: Rampa, punta: number) {
  for (let y = -r; y <= r; y++) for (let x = -r - 1; x <= r + 1; x++) {
    // La punta in basso trasforma il tondo in una foglia
    const largo = (r + 0.6) * (y > 0 ? 1 - Math.pow(y / (r + 0.5), 1.6) : Math.sqrt(1 - (y * y) / ((r + 0.4) * (r + 0.4))));
    const q = x - (y > 0 ? y * punta : 0);
    if (Math.abs(q) > largo) continue;
    const bordo = Math.abs(q) > largo - 1;
    let d = 0;
    if (y > 0 && bordo) d = -1; else if (y >= r - 1) d = -1; else if (y < 0 && q < 0.5 && !bordo) d = 1;
    punto(f, cx + x, cy + y, col[Math.max(0, Math.min(5, t + d))]);
  }
}

// Riempie di foglie una serie di lobi, dal fondo al primo piano: è la chioma di alberi e cespugli
function chioma(f: Figura, lobi: Lobo[], col: Rampa, a: Caso, r = 4, passo = 6) {
  const x0 = Math.min(...lobi.map((l) => l[0] - l[2])), x1 = Math.max(...lobi.map((l) => l[0] + l[2]));
  const y0 = Math.min(...lobi.map((l) => l[1] - l[3])), y1 = Math.max(...lobi.map((l) => l[1] + l[3]));
  for (const [cx, cy, rx, ry] of lobi) {
    // Fondo scuro del lobo: si vede solo tra una foglia e l'altra
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) < 0.9) punto(f, cx + x, cy + y, col[1]);
    for (let y = -ry; y <= ry; y += passo * 0.62) for (let x = -rx; x <= rx; x += passo) {
      const px = x + (a() - 0.5) * passo * 1.1, py = y + (a() - 0.5) * passo * 0.7;
      const nx = px / rx, ny = py / ry;
      if (nx * nx + ny * ny > 1) continue;
      const gx = ((cx + px - x0) / (x1 - x0)) * 1.8 - 0.9, gy = ((cy + py - y0) / (y1 - y0)) * 1.8 - 0.9;
      const l = luce(nx, ny) * 0.68 + luce(gx * 0.75, gy * 0.75) * 0.4 - 0.05 + (a() - 0.5) * 0.17;
      ciuffetto(f, cx + px, cy + py, r - (a() < 0.35 ? 1 : 0), Math.max(1, tono(l)), col, (a() - 0.5) * 0.9 + nx * 0.4);
    }
  }
}

// Disegna una foglia lunga e curva con la nervatura chiara: felci ed erba alta
function lama(f: Figura, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, largo: number, col: Rampa, t: number) {
  const n = Math.ceil((Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1)) * 1.5);
  for (let i = 0; i <= n; i++) {
    const k = i / n, q = 1 - k;
    const x = q * q * x0 + 2 * q * k * x1 + k * k * x2, y = q * q * y0 + 2 * q * k * y1 + k * k * y2;
    const tx = 2 * q * (x1 - x0) + 2 * k * (x2 - x1), ty = 2 * q * (y1 - y0) + 2 * k * (y2 - y1), m = Math.hypot(tx, ty) || 1;
    const r = largo * Math.sin(Math.PI * Math.min(1, 0.16 + k * 0.84));
    for (let d = -r; d <= r; d += 0.5) {
      const alto = (tx / m) * d > 0 ? -1 : 1;
      const luce = Math.abs(d) < 0.5 && largo > 1.4 ? 1 : alto > 0 ? 0 : -1;
      punto(f, x - (ty / m) * d, y + (tx / m) * d, col[Math.max(0, Math.min(5, t + luce + (k > 0.55 ? 1 : 0)))]);
    }
  }
}

// Disegna un masso sfaccettato tagliando un solido con piani casuali
function masso(f: Figura, cx: number, cy: number, rx: number, ry: number, col: Rampa, a: Caso) {
  const piani: number[][] = [[0, 1, 0.05, 0.72], [-0.12, -0.62, 0.77, 0.6 + a() * 0.16]];
  for (let i = 0; i < 17; i++) {
    const g = ((i + a() * 0.8) / 17) * Math.PI * 2 * 3, nz = i < 7 ? a() * 0.25 : 0.25 + a() * 0.6, s = Math.sqrt(1 - nz * nz);
    piani.push([Math.cos(g) * s, Math.sin(g) * s, nz, 0.76 + a() * 0.2]);
  }
  const w = Math.ceil(rx) * 2 + 3, h = Math.ceil(ry) * 2 + 3, faccia = new Int8Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = (x - w / 2) / rx, Y = (y - h / 2) / ry;
    if (X * X + Y * Y > 1) continue;
    let z = 9, quale = -1;
    piani.forEach(([nx, ny, nz, d], i) => { const v = (d - nx * X - ny * Y) / (nz || 0.001); if (v < z) { z = v; quale = i; } });
    if (z > 0) faccia[y * w + x] = quale;
  }
  const chiaro = piani.map(([nx, ny, nz]) => Math.max(0.05, Math.min(0.92, (-nx * 0.45 - ny * 0.62 + nz * 0.62) * 0.72 + 0.2)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = faccia[y * w + x];
    if (q < 0) continue;
    const X = Math.round(cx - w / 2 + x), Y = Math.round(cy - h / 2 + y);
    let t = tono(chiaro[q] + (macchie(X, Y, 5, 31) - 0.5) * 0.2 + (grana(X, Y, 3) - 0.5) * 0.05 - (y / h) * 0.1);
    // Spigoli: chiari verso la luce, scuri verso l'ombra
    const sotto = y < h - 1 ? faccia[(y + 1) * w + x] : -1, destra = x < w - 1 ? faccia[y * w + x + 1] : -1;
    const vicino = sotto !== q ? sotto : destra;
    if (vicino >= 0 && vicino !== q) t = chiaro[q] > chiaro[vicino] ? Math.min(5, t + 1) : Math.max(0, t - 1);
    punto(f, X, Y, col[t]);
  }
}

// Copre di muschio la parte alta di ciò che è già disegnato
function muschio(f: Figura, quanto: number, seme: number, y1 = f.h, col = TAVOLOZZA.foglia) {
  const copia = f.px.slice();
  for (let y = 2; y < y1; y++) for (let x = 0; x < f.w; x++) {
    const i = y * f.w + x;
    if (!copia[i] || copia[i] === CONTORNO) continue;
    let cima = 0;
    while (cima < 16 && y - cima > 0 && copia[i - cima * f.w]) cima++;
    const m = macchie(x, y, 9, seme) * 0.75 + macchie(x, y, 3, seme + 1) * 0.25 - cima * 0.022;
    if (m > 1 - quanto) f.px[i] = col[m > 1.08 - quanto ? (grana(x, y) < 0.35 ? 5 : 4) : m > 1.03 - quanto ? 3 : 2];
  }
}

// Sparge fiori o bacche sulle foglie già disegnate
function spargi(f: Figura, quanti: number, a: Caso, tinta: string, bacca: boolean, y1 = f.h) {
  const c = colore(tinta), chiaro = colore("#fff4d6"), scuro = colore("#4a1f2c");
  for (let i = 0, prove = 0; i < quanti && prove < quanti * 20; prove++) {
    const x = Math.floor(a() * f.w), y = Math.floor(a() * y1);
    if ([0, -4, 4].some((d) => { const p = f.px[y * f.w + x + d]; return !p || p === CONTORNO; })) continue;
    if (bacca) {
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [2, 1], [1, 2]]) punto(f, x + dx, y + dy, dx + dy > 2 ? scuro : c);
      punto(f, x, y - 1, chiaro);
    } else {
      for (const [dx, dy] of [[0, -2], [0, -1], [-2, 0], [-1, 0], [1, 0], [2, 0], [0, 1], [0, 2], [-1, -1], [1, 1]]) punto(f, x + dx, y + dy, c);
      punto(f, x, y, colore("#e3a52f"));
    }
    i++;
  }
}

// ── Alberi ────────────────────────────────────────────────────

// Albero frondoso: tronco con radici e chioma a nuvole di foglie
function quercia(seme: number, col: Rampa): Figura {
  const a = caso(seme), f = vuota(168, 186, 172), cx = f.ax, base = f.ay;
  for (const [dx, dy, r] of [[-25, 3, 5], [24, 4, 5], [-13, 7, 5], [12, 8, 5]]) ramo(f, cx + dx * 0.25, base - 10, 7, cx + dx, base + dy, 1.5, TAVOLOZZA.legno, r + dx);
  ramo(f, cx, base - 2, 13, cx + (a() - 0.5) * 6, base - 70, 9, TAVOLOZZA.legno, seme);
  ramo(f, cx, base - 48, 6, cx - 34, base - 82, 4, TAVOLOZZA.legno, 2);
  ramo(f, cx, base - 48, 6, cx + 34, base - 80, 4, TAVOLOZZA.legno, 3);
  // Prima i lobi dietro, poi quelli bassi e per ultimi quelli centrali
  const lobi: Lobo[] = [[0, -140, 34, 26], [-34, -126, 32, 26], [35, -124, 32, 26], [-50, -98, 28, 23], [51, -97, 28, 23], [-26, -78, 29, 20], [28, -77, 29, 20], [0, -72, 26, 18], [-20, -108, 33, 25], [23, -105, 32, 25]];
  chioma(f, lobi.map(([x, y, rx, ry]): Lobo => [cx + x + (a() - 0.5) * 9, base + y + (a() - 0.5) * 7, rx * (0.92 + a() * 0.16), ry * (0.92 + a() * 0.16)]), col, a, 5, 7.5);
  contorna(f);
  ombra(f, 52, 13, 6);
  return f;
}

// Abete: piani di aghi sovrapposti, larghi in basso e a punta in alto
function abete(seme: number, neve = false): Figura {
  const a = caso(seme), f = vuota(122, 196, 184), cx = f.ax, base = f.ay, piani = 7, col = TAVOLOZZA.pino;
  for (const dx of [-17, 16, -6, 8]) ramo(f, cx, base - 10, 5, cx + dx, base + 4 + (Math.abs(dx) < 10 ? 3 : 0), 1.3, TAVOLOZZA.legno, dx);
  ramo(f, cx, base, 8, cx, base - 40, 7, TAVOLOZZA.legno, seme);
  for (let p = 0; p < piani; p++) {
    const k = p / (piani - 1), sotto = base - 18 - k * 124, alto = 48 - k * 14, largo = 51 - k * 38;
    for (let y = 0; y <= alto; y += 3.4) {
      const q = y / alto, mezza = largo * Math.pow(q, 0.85) + 2;
      for (let x = -mezza; x <= mezza; x += 5) {
        const nx = x / (mezza + 1), px = cx + x + (a() - 0.5) * 4, py = sotto - alto + y - nx * nx * 7 * q + (a() - 0.5) * 3;
        const l = 0.16 + q * 0.5 - nx * 0.24 - Math.abs(nx) * 0.08 + k * 0.08 + (a() - 0.5) * 0.18;
        ciuffetto(f, px, py, 4, Math.max(1, tono(l)), col, nx * 1.3);
      }
    }
  }
  if (neve) muschio(f, 0.62, seme, f.h, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, 42, 11, 6);
  return f;
}

// Palma: tronco curvo ad anelli e ciuffo di foglie ricadenti
function palma(seme: number): Figura {
  const a = caso(seme), f = vuota(140, 160, 148), base = f.ay, piega = (a() < 0.5 ? -1 : 1) * (10 + a() * 10), cx = f.ax;
  let x = cx, y = base;
  for (let i = 0; i < 12; i++) {
    const k = (i + 1) / 12, nx = cx + piega * k * k, ny = base - k * 98;
    ramo(f, x, y, 7 - i * 0.28, nx, ny, 6 - i * 0.28, TAVOLOZZA.legno, i);
    for (let d = -6; d <= 6; d++) if (f.px[Math.round(ny) * f.w + Math.round(nx + d)]) punto(f, nx + d, ny, TAVOLOZZA.legno[1]);
    x = nx; y = ny;
  }
  for (const g of [-0.2, -2.94, -0.75, -2.4, -1.25, -1.9, 0.25, 2.9]) {
    const l = 46 + a() * 12, dx = Math.cos(g) * l, dy = Math.sin(g) * l * 0.62;
    for (const o of [3, 0]) lama(f, x, y, x + dx * 0.55, y + dy - 16 + o, x + dx, y + dy + 20 + o, 5, TAVOLOZZA.giungla, o ? 2 : 3);
  }
  for (const [dx, dy] of [[-4, 5], [4, 6], [0, 8]]) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 11) punto(f, x + dx + i, y + dy + j, TAVOLOZZA.legno[i + j < -2 ? 4 : i + j > 2 ? 1 : 2]);
  contorna(f);
  ombra(f, 32, 9, 5);
  return f;
}

// Acacia della savana: tronco obliquo che si apre e chioma piatta a ombrello
function acacia(seme: number, col: Rampa): Figura {
  const a = caso(seme), f = vuota(176, 138, 126), cx = f.ax, base = f.ay, s = a() < 0.5 ? -1 : 1;
  for (const dx of [-13, 13]) ramo(f, cx, base - 6, 5, cx + dx, base + 4, 1.4, TAVOLOZZA.legno, dx);
  ramo(f, cx, base, 7, cx + s * 9, base - 44, 5, TAVOLOZZA.legno, seme);
  ramo(f, cx + s * 9, base - 42, 4.5, cx - 36, base - 84, 2.5, TAVOLOZZA.legno, 1);
  ramo(f, cx + s * 9, base - 42, 4.5, cx + 40, base - 86, 2.5, TAVOLOZZA.legno, 2);
  ramo(f, cx + s * 6, base - 40, 4, cx + 3, base - 92, 2.5, TAVOLOZZA.legno, 3);
  chioma(f, [[-2, -104, 50, 13], [-46, -92, 32, 12], [46, -94, 32, 12], [0, -92, 40, 12]].map(([x, y, rx, ry]): Lobo => [cx + x + (a() - 0.5) * 8, base + y + (a() - 0.5) * 5, rx, ry]), col, a, 4, 6);
  contorna(f);
  ombra(f, 58, 11, 4);
  return f;
}

// Cactus a colonna con i bracci
function cactus(seme: number): Figura {
  const a = caso(seme), f = vuota(72, 100, 90), cx = f.ax, base = f.ay, h = 52 + a() * 18;
  // Disegna un fusto con le costole verticali e qualche spina chiara
  const fusto = (x: number, y0: number, y1: number, r: number) => {
    for (let y = y1 - r; y <= y0; y++) for (let i = -r; i <= r; i++) {
      if (y < y1 && i * i + (y - y1) * (y - y1) > r * r) continue;
      const l = i / r, costola = ((i + 20) % 4) === 0;
      punto(f, x + i, y, TAVOLOZZA.cactus[Math.max(0, Math.min(5, (l < -0.5 ? 4 : l < 0.2 ? 3 : 2) - (costola ? 1 : 0) + (costola && grana(x + i, y, seme) < 0.18 ? 3 : 0)))]);
    }
  };
  for (const l of [-1, 1]) if (a() < 0.85) {
    const y = base - h * (0.35 + a() * 0.25), su = 16 + a() * 14;
    for (let i = 0; i < 15; i++) for (let j = -5; j <= 5; j++) punto(f, cx + l * (6 + i), y + j, TAVOLOZZA.cactus[j < -2 ? 4 : j < 2 ? 3 : 1]);
    fusto(Math.round(cx + l * 20), Math.round(y + 4), Math.round(y - su), 5);
  }
  fusto(cx, base, Math.round(base - h), 8);
  if (a() < 0.6) for (const [dx, dy] of [[-2, 0], [0, -1], [2, 0], [0, 1], [0, 0]]) punto(f, cx + dx, base - h - 8 + dy, colore(dx || dy ? "#e46a8a" : "#f7d264"));
  contorna(f);
  ombra(f, 20, 7, 4);
  return f;
}

// Canne di palude con le spighe scure
function canne(seme: number): Figura {
  const a = caso(seme), f = vuota(48, 62, 56), cx = f.ax, base = f.ay, spighe: number[][] = [];
  for (let i = 0; i < 11; i++) {
    const x = cx + (i - 5) * 3 + (a() - 0.5) * 3, h = 28 + a() * 20, p = (a() - 0.5) * 12;
    lama(f, x, base, x, base - h * 0.6, x + p, base - h, 1, TAVOLOZZA.canna, 2 + (i % 2));
    if (i % 3 === 1) spighe.push([x + p, base - h]);
  }
  for (const [x, y] of spighe) for (let j = 0; j < 9; j++) for (let i = -1; i <= 1; i++) punto(f, x + i, y + j, TAVOLOZZA.legno[i < 0 ? 3 : 2]);
  contorna(f);
  return f;
}

// Monte: grande sperone di roccia che sbarra il passo, con la neve in cima se serve
function monte(seme: number, col: Rampa, neve: number): Figura {
  const a = caso(seme), f = vuota(260, 236, 214), cx = f.ax, base = f.ay;
  for (const [dx, dy, rx, ry] of [[-34, -92, 58, 92], [36, -78, 54, 80], [0, -104, 60, 108], [-66, -40, 40, 44], [68, -36, 38, 40], [-22, -34, 46, 40], [30, -28, 44, 34]]) masso(f, cx + dx + (a() - 0.5) * 12, base + dy, rx * (0.9 + a() * 0.2), ry, col, a);
  for (let i = 0; i < 8; i++) masso(f, cx + a() * 190 - 95, base + a() * 8 - 2, 7 + a() * 9, 6 + a() * 6, col, a);
  if (neve) muschio(f, neve, seme, f.h, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, 112, 20, 8);
  return f;
}

// Albero secco: rami spogli che si dividono
function alberoSecco(seme: number): Figura {
  const a = caso(seme), f = vuota(186, 172, 158), cx = f.ax, base = f.ay;
  // Fa crescere un ramo e i suoi figli, sempre più sottili
  const cresci = (x: number, y: number, angolo: number, lungo: number, r: number, livello: number) => {
    const x1 = x + Math.cos(angolo) * lungo, y1 = y + Math.sin(angolo) * lungo;
    ramo(f, x, y, r, x1, y1, r * 0.66, TAVOLOZZA.legno, livello + Math.round(x));
    if (livello > 3) return;
    for (const l of [-1, 1]) cresci(x1, y1, angolo + l * (0.36 + a() * 0.42), lungo * (0.66 + a() * 0.16), r * 0.62, livello + 1);
    if (livello > 0 && a() < 0.5) cresci((x + x1) / 2, (y + y1) / 2, angolo + (a() < 0.5 ? -1 : 1) * 1.1, lungo * 0.45, r * 0.4, 4);
  };
  for (const dx of [-26, 25, -11, 12]) ramo(f, cx, base - 14, 6, cx + dx, base + 5 + (Math.abs(dx) < 15 ? 4 : 0), 1.3, TAVOLOZZA.legno, dx);
  cresci(cx, base - 2, -Math.PI / 2 + (a() - 0.5) * 0.2, 48, 11, 0);
  muschio(f, 0.22, seme);
  contorna(f);
  ombra(f, 34, 10, 5);
  return f;
}

// ── Sottobosco ────────────────────────────────────────────────

// Cespuglio a più lobi, con eventuali fiori, bacche e sassi alla base
function cespuglio(seme: number, col: Rampa, decoro?: [string, boolean]): Figura {
  const a = caso(seme), f = vuota(82, 66, 54), cx = f.ax, base = f.ay;
  const lobi: Lobo[] = [[-1, -28, 21, 16], [-19, -19, 17, 15], [19, -19, 17, 15], [-9, -11, 17, 12], [11, -11, 17, 12]];
  chioma(f, lobi.map(([x, y, rx, ry]): Lobo => [cx + x + (a() - 0.5) * 6, base + y + (a() - 0.5) * 4, rx * (0.9 + a() * 0.2), ry]), col, a, 4, 6);
  if (decoro) spargi(f, 9, a, decoro[0], decoro[1], base - 4);
  if (a() < 0.4) masso(f, cx + 21, base - 3, 9, 8, TAVOLOZZA.roccia, a);
  contorna(f);
  ombra(f, 33, 9, 3);
  return f;
}

// Felce: foglie lunghe che si aprono a ventaglio
function felce(seme: number, col: Rampa): Figura {
  const a = caso(seme), f = vuota(74, 56, 46), cx = f.ax, base = f.ay;
  const foglie = Array.from({ length: 11 }, (_, i) => -Math.PI * (0.02 + (i / 10) * 0.96)).sort((p, q) => Math.abs(Math.cos(p)) - Math.abs(Math.cos(q)));
  for (const g of foglie) {
    const l = 27 + a() * 7, x = Math.cos(g) * l, y = Math.sin(g) * l;
    lama(f, cx, base - 5, cx + x * 0.45, base + y * 0.9 - 17, cx + x, base + y * 0.95 + Math.abs(Math.cos(g)) * 2, 2.3, col, a() < 0.5 ? 2 : 3);
  }
  contorna(f);
  ombra(f, 27, 7, 2);
  return f;
}

// Ciuffo d'erba alta, con fiorellini se si indica una tinta
function erbaAlta(seme: number, tinta?: string, col = TAVOLOZZA.foglia): Figura {
  const a = caso(seme), f = vuota(34, 28, 23), cx = f.ax, base = f.ay, fiori: number[][] = [];
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 2 + (a() - 0.5) * 2, piega = (i - 4) * 1.7 + (a() - 0.5) * 3, h = 9 + a() * 9 - Math.abs(i - 4);
    lama(f, cx + x, base, cx + x, base - h * 0.6, cx + x + piega, base - h, 0.9, col, 2 + (i % 2));
    if (i % 2 === 0) fiori.push([cx + x + piega, base - h]);
  }
  contorna(f);
  if (tinta) for (const [x, y] of fiori) {
    for (const [dx, dy] of [[0, -2], [0, -1], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, 1], [-1, -1], [1, -1]]) punto(f, x + dx, y + dy, colore(tinta));
    punto(f, x, y, colore("#e3a52f"));
  }
  return f;
}

// Funghi rossi a gruppetto
function funghi(seme: number): Figura {
  const a = caso(seme), f = vuota(40, 32, 26), cx = f.ax, base = f.ay;
  for (const [dx, dy, r] of [[-7, -1, 6], [8, 0, 5], [0, 3, 7]]) {
    const x = cx + dx, y = base + dy;
    ramo(f, x, y, 2, x, y - r - 1, 1.7, TAVOLOZZA.bordi, dx);
    for (let j = -r; j <= 1; j++) for (let i = -r - 1; i <= r + 1; i++) {
      const nx = i / (r + 1), ny = j / r;
      if (nx * nx + ny * ny <= 1) punto(f, x + i, y - r - 1 + j, TAVOLOZZA.fungo[grana(x + (i >> 1), y + (j >> 1), 8) < 0.13 ? 5 : j > 0 ? 1 : Math.max(1, Math.min(4, tono(luce(nx, ny))))]);
    }
  }
  if (a() < 2) contorna(f);
  ombra(f, 15, 5, 2);
  return f;
}

// ── Rocce e legno ─────────────────────────────────────────────

// Gruppo di rocce: massi grandi dietro e sassi piccoli davanti
function rocce(seme: number, col: Rampa, grande: boolean, conMuschio = false): Figura {
  const a = caso(seme), f = grande ? vuota(116, 92, 74) : vuota(70, 56, 44), cx = f.ax, base = f.ay, s = grande ? 1.65 : 1;
  masso(f, cx - 2 * s, base - 15 * s, 21 * s, 21 * s, col, a);
  masso(f, cx + 15 * s, base - 7 * s, 13 * s, 12 * s, col, a);
  masso(f, cx - 16 * s, base - 5 * s, 11 * s, 10 * s, col, a);
  for (let i = 0; i < 4; i++) masso(f, cx + (a() * 50 - 25) * s, base + (1 + a() * 3) * s, (3 + a() * 3) * s, (2.6 + a() * 2) * s, col, a);
  if (conMuschio) muschio(f, 0.42, seme);
  contorna(f);
  ombra(f, 28 * s, 8 * s, 4);
  return f;
}

// Sassolini sparsi, che non bloccano il passo
function sassi(seme: number, col: Rampa): Figura {
  const a = caso(seme), f = vuota(40, 26, 18), cx = f.ax, base = f.ay;
  for (const [dx, dy, r] of [[-9, -2, 6], [6, -3, 8], [0, 3, 4], [14, 3, 3.5]]) masso(f, cx + dx, base + dy, r + a(), r * 0.85, col, a);
  contorna(f);
  ombra(f, 17, 5, 2);
  return f;
}

// Disegna il taglio del legno con gli anelli, oppure la bocca di un tronco cavo
function taglio(f: Figura, cx: number, cy: number, rx: number, ry: number, cavo: boolean) {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const d = Math.hypot(x / rx, y / ry);
    if (d > 1) continue;
    const t = cavo ? (d > 0.8 ? 4 : d > 0.66 ? 2 : 0) : d > 0.86 ? 2 : Math.floor(d * ry * 0.75 + macchie(x + 40, y + 40, 6) * 1.2) % 2 ? 4 : 5;
    punto(f, cx + x, cy + y, TAVOLOZZA.legno[t]);
  }
}

// Tronco caduto, con rami spezzati e muschio; occupa due caselle in larghezza
function tronco(seme: number, cavo: boolean, specchio: boolean): Figura {
  const a = caso(seme), f = vuota(136, 78, 60), cx = f.ax, base = f.ay;
  ramo(f, cx - 22, base - 22, 4, cx - 34, base - 46, 2, TAVOLOZZA.legno, 4);
  ramo(f, cx + 12, base - 22, 4.5, cx + 26, base - 44, 2, TAVOLOZZA.legno, 5);
  ramo(f, cx + 21, base - 36, 2.4, cx + 14, base - 48, 1.2, TAVOLOZZA.legno, 6);
  for (const [dy, l] of [[-9, 8], [-2, 11], [6, 6]]) ramo(f, cx - 46, base - 20 + dy, 4, cx - 50 - l, base - 21 + dy * 1.5, 1.6, TAVOLOZZA.legno, dy + 9);
  ramo(f, cx - 42, base - 20, 14, cx + 42, base - 10, 15, TAVOLOZZA.legno, seme);
  ramo(f, cx - 8, base - 6, 4, cx - 15, base + 8, 1.8, TAVOLOZZA.legno, 7);
  muschio(f, 0.5, seme);
  taglio(f, cx + 47, base - 9, 9, 15, cavo);
  if (a() < 0.7) masso(f, cx - 28, base + 1, 9, 8, TAVOLOZZA.roccia, a);
  chioma(f, [[cx + 18, base + 3, 11, 7]], TAVOLOZZA.foglia, a, 3, 5);
  contorna(f);
  if (specchio) for (let y = 0; y < f.h; y++) f.px.subarray(y * f.w, (y + 1) * f.w).reverse();
  ombra(f, 58, 11, 3);
  return f;
}

// Ceppo tagliato con le radici
function ceppo(seme: number): Figura {
  const f = vuota(72, 60, 46), cx = f.ax, base = f.ay;
  for (const [dx, dy] of [[-26, 0], [26, 1], [-14, 7], [13, 8]]) ramo(f, cx + dx * 0.3, base - 12, 7, cx + dx, base + dy, 1.6, TAVOLOZZA.legno, dx);
  ramo(f, cx, base - 4, 15, cx, base - 20, 13, TAVOLOZZA.legno, seme);
  muschio(f, 0.32, seme);
  taglio(f, cx, base - 27, 14, 8, false);
  contorna(f);
  ombra(f, 28, 9, 3);
  return f;
}

// ── Catalogo ──────────────────────────────────────────────────

const { foglia, fogliaScura, fogliaChiara, autunno, roccia, rocciaBruna, rocciaRossa, secca, giungla, ghiaccio, neve } = TAVOLOZZA;

// Tutte le figure del mondo, divise per tipo; ogni voce è una variante
export const CATALOGO = {
  albero: [() => quercia(1, foglia), () => quercia(2, fogliaScura), () => quercia(3, foglia), () => quercia(4, fogliaScura), () => abete(5), () => abete(6), () => quercia(7, fogliaChiara), () => quercia(8, autunno), () => alberoSecco(9),
    () => palma(101), () => palma(102), () => acacia(103, TAVOLOZZA.acacia), () => acacia(104, TAVOLOZZA.acacia), () => abete(105, true), () => abete(106, true), () => quercia(107, giungla), () => quercia(108, giungla)],
  cespuglio: [() => cespuglio(11, foglia), () => cespuglio(12, fogliaScura, ["#d8433b", true]), () => cespuglio(13, foglia, ["#f3e9da", false]), () => cespuglio(14, fogliaChiara), () => cespuglio(15, fogliaScura, ["#d68ac2", false]), () => cespuglio(16, secca), () => cespuglio(17, giungla, ["#e8743a", false]), () => cespuglio(18, neve)],
  roccia: [() => rocce(21, roccia, false), () => rocce(22, roccia, false, true), () => rocce(23, rocciaBruna, false), () => rocce(24, roccia, false), () => rocce(25, rocciaRossa, false), () => rocce(26, rocciaRossa, false), () => rocce(27, ghiaccio, false)],
  masso: [() => rocce(31, roccia, true, true), () => rocce(32, rocciaBruna, true), () => rocce(33, roccia, true), () => rocce(34, rocciaRossa, true), () => rocce(35, ghiaccio, true)],
  monte: [() => monte(131, roccia, 0), () => monte(132, roccia, 0.35), () => monte(133, rocciaRossa, 0), () => monte(134, roccia, 0.62), () => monte(135, rocciaBruna, 0)],
  cactus: [() => cactus(121), () => cactus(122), () => cactus(123)],
  canne: [() => canne(124), () => canne(125)],
  tronco: [() => tronco(41, false, false), () => tronco(42, true, true), () => tronco(43, true, false)],
  ceppo: [() => ceppo(51)],
  felce: [() => felce(61, foglia), () => felce(62, fogliaScura), () => felce(63, fogliaChiara), () => felce(64, giungla)],
  erba: [() => erbaAlta(71), () => erbaAlta(72), () => erbaAlta(73), () => erbaAlta(77, undefined, secca), () => erbaAlta(78, undefined, secca), () => erbaAlta(79, undefined, TAVOLOZZA.canna)],
  fiori: [() => erbaAlta(74, "#f3e9da"), () => erbaAlta(75, "#e0a43a"), () => erbaAlta(76, "#a98ae0")],
  funghi: [() => funghi(81)],
  sassi: [() => sassi(91, roccia), () => sassi(92, rocciaBruna), () => sassi(93, rocciaRossa), () => sassi(94, ghiaccio)],
};
export type Tipo = keyof typeof CATALOGO;

const pronte = new Map<string, Figura>();

// Restituisce una figura del catalogo; ognuna viene disegnata una volta sola
export function figura(tipo: Tipo, variante: number): Figura {
  const chiave = tipo + variante;
  let f = pronte.get(chiave);
  if (!f) { f = CATALOGO[tipo][variante % CATALOGO[tipo].length](); pronte.set(chiave, f); }
  return f;
}
