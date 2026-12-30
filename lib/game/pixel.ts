// ─────────────────────────────────────────────────────────────
// PIXEL — piccolo motore per disegnare in pixel art e ottenere un'immagine PNG
// Nessuna dipendenza da React: funziona uguale su web e telefono
// ─────────────────────────────────────────────────────────────

export const LARGHEZZA = 80;
export const ALTEZZA = 108;

export type Tela = { w: number; h: number; px: Uint8Array; colori: number[][]; rampe: Map<string, number> };
type Campo = (x: number, y: number) => number; // luce 0..1, oppure -1 se il punto è fuori dalla forma
type Riquadro = [number, number, number, number];
export type OpzioniForma = { bordo?: boolean; trama?: number; scuro?: number; piatto?: boolean }; // "piatto" colora tutto con un solo tono
export type Punto = [number, number];

// Crea una tela vuota, di norma grande quanto un ritratto; il colore 0 è trasparente, l'1 è il contorno esterno
export function nuovaTela(w = LARGHEZZA, h = ALTEZZA): Tela {
  return { w, h, px: new Uint8Array(w * h), colori: [[0, 0, 0], [12, 9, 14]], rampe: new Map() };
}

// Converte un colore esadecimale in rosso, verde e blu
function daHex(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

// Mescola due colori
function mescola(a: number[], b: number[], q: number): number[] {
  return a.map((v, i) => Math.round(v + (b[i] - v) * q));
}

// Mescola due colori esadecimali: "q" 0 dà il primo, 1 il secondo
export function mescolaHex(a: string, b: string, q: number): string {
  return "#" + mescola(daHex(a), daHex(b), q).map((v) => v.toString(16).padStart(2, "0")).join("");
}

// Prepara i 6 toni di un colore (contorno, ombre, base, luci) e restituisce l'indice del primo.
// "uso" tiene separati i toni di parti diverse che hanno lo stesso colore
export function rampa(t: Tela, hex: string, uso = ""): number {
  const nota = t.rampe.get(uso + hex);
  if (nota !== undefined) return nota;
  const base = daHex(hex);
  const ombra = [34, 18, 44];
  const luce = [255, 240, 200];
  const inizio = t.colori.length;
  t.colori.push(
    mescola(base, [22, 12, 24], 0.8), mescola(base, ombra, 0.56), mescola(base, ombra, 0.28),
    base, mescola(base, luce, 0.24), mescola(base, luce, 0.5),
  );
  t.rampe.set(uso + hex, inizio);
  return inizio;
}

// Numero pseudo-casuale fisso per ogni punto: serve per pelo, piume e scaglie
export function rumore(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// Calcola la luce di una superficie curva illuminata dall'alto a sinistra
export function luceCurva(nx: number, ny: number): number {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return Math.max(0, Math.min(1, (-nx * 0.42 - ny * 0.55 + nz * 0.62) * 0.8 + 0.14));
}

// Colora un singolo pixel con un indice della tavolozza
export function pixel(t: Tela, x: number, y: number, colore: number) {
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && y >= 0 && x < t.w && y < t.h) t.px[y * t.w + x] = colore;
}

// Sceglie il tono di un colore (1-5) in base alla luce che riceve
export function tonoLuce(l: number): number {
  return l < 0.2 ? 1 : l < 0.44 ? 2 : l < 0.74 ? 3 : l < 0.9 ? 4 : 5;
}

// Disegna una forma qualsiasi: ombreggia l'interno e scurisce il bordo
export function forma(t: Tela, campo: Campo, r: Riquadro, col: number, o: OpzioniForma = {}) {
  const x0 = Math.floor(r[0]) - 1, y0 = Math.floor(r[1]) - 1;
  const w = Math.ceil(r[2]) + 2 - x0, h = Math.ceil(r[3]) + 2 - y0;
  const v = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v[y * w + x] = campo(x + x0, y + y0);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (v[i] < 0) continue;
    const orlo = v[i - 1] < 0 || v[i + 1] < 0 || v[i - w] < 0 || v[i + w] < 0;
    let l = v[i] - (o.scuro ?? 0);
    if (o.trama) l += (rumore(x + x0, (y + y0) >> 1) - 0.5) * o.trama;
    const tono = o.piatto || (orlo && o.bordo !== false) ? 0 : tonoLuce(l);
    pixel(t, x + x0, y + y0, col + tono);
  }
}

// Disegna un'ellisse, tagliabile con una condizione
export function ellisse(t: Tela, cx: number, cy: number, rx: number, ry: number, col: number, o: OpzioniForma = {}, dentro?: (x: number, y: number) => boolean) {
  forma(t, (x, y) => {
    const nx = (x - cx) / rx, ny = (y - cy) / ry;
    return nx * nx + ny * ny > 1 || (dentro && !dentro(x, y)) ? -1 : luceCurva(nx, ny);
  }, [cx - rx, cy - ry, cx + rx, cy + ry], col, o);
}

// Disegna un arto: un tubo che può restringersi da un capo all'altro
export function arto(t: Tela, a: Punto, ra: number, b: Punto, rb: number, col: number, o: OpzioniForma = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, m = Math.max(ra, rb);
  forma(t, (x, y) => {
    const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2));
    const r = ra + (rb - ra) * k;
    const nx = (x - a[0] - dx * k) / r, ny = (y - a[1] - dy * k) / r;
    return nx * nx + ny * ny > 1 ? -1 : luceCurva(nx, ny);
  }, [Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m], col, o);
}

// Dice se un punto è dentro un poligono
function dentroPoligono(p: Punto[], x: number, y: number): boolean {
  let d = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) d = !d;
  }
  return d;
}

// Disegna un poligono ombreggiato come un cilindro (busto, vesti, corazze)
export function poligono(t: Tela, p: Punto[], col: number, o: OpzioniForma = {}) {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  forma(t, (x, y) => dentroPoligono(p, x + 0.01, y + 0.01)
    ? luceCurva(((x - x0) / (x1 - x0 || 1)) * 1.7 - 0.85, ((y - y0) / (y1 - y0 || 1)) * 0.7 - 0.35) : -1,
    [x0, y0, x1, y1], col, o);
}

// Disegna una ciocca curva a punta: capelli, piume, ciuffi, corna, artigli
export function ciocca(t: Tela, a: Punto, c: Punto, b: Punto, spessore: number, col: number, o: OpzioniForma & { punta?: number } = {}) {
  // Un campione almeno ogni mezzo pixel, così le punte sottili non si spezzano
  const N = Math.max(16, Math.ceil((Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(b[0] - c[0], b[1] - c[1])) * 1.6)), asse: number[][] = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N, q = 1 - k;
    const x = q * q * a[0] + 2 * q * k * c[0] + k * k * b[0], y = q * q * a[1] + 2 * q * k * c[1] + k * k * b[1];
    const tx = 2 * q * (c[0] - a[0]) + 2 * k * (b[0] - c[0]), ty = 2 * q * (c[1] - a[1]) + 2 * k * (b[1] - c[1]);
    const n = Math.hypot(tx, ty) || 1;
    asse.push([x, y, -ty / n, tx / n, Math.max(0.6, spessore * (1 - Math.pow(k, o.punta ?? 1.9)))]);
  }
  // Ogni campione segna solo i pixel che ha vicino: per ciascuno resta quello più vicino all'asse
  const x0 = Math.floor(Math.min(a[0], b[0], c[0]) - spessore) - 1, y0 = Math.floor(Math.min(a[1], b[1], c[1]) - spessore) - 1;
  const w = Math.ceil(Math.max(a[0], b[0], c[0]) + spessore) + 2 - x0, h = Math.ceil(Math.max(a[1], b[1], c[1]) + spessore) + 2 - y0;
  const vicino = new Float64Array(w * h).fill(9), quale = new Uint16Array(w * h);
  for (let i = 0; i <= N; i++) {
    const [sx, sy, , , r] = asse[i], x1 = Math.min(x0 + w - 1, Math.floor(sx + r)), y1 = Math.min(y0 + h - 1, Math.floor(sy + r));
    for (let y = Math.max(y0, Math.ceil(sy - r)); y <= y1; y++) for (let x = Math.max(x0, Math.ceil(sx - r)); x <= x1; x++) {
      const d = Math.sqrt((x - sx) * (x - sx) + (y - sy) * (y - sy)) / r, n = (y - y0) * w + x - x0;
      if (d < vicino[n]) { vicino[n] = d; quale[n] = i; }
    }
  }
  forma(t, (x, y) => {
    const n = (y - y0) * w + x - x0;
    if (vicino[n] > 1) return -1;
    const s = asse[quale[n]], k = quale[n] / N, lato = ((x - s[0]) * s[2] + (y - s[1]) * s[3]) / s[4];
    const versoLuce = asse[0][2] * -0.6 + asse[0][3] * -0.8 > 0 ? lato : -lato;
    return 0.6 + versoLuce * 0.26 + Math.exp(-((k - 0.38) ** 2) * 22) * 0.2 - k * 0.2;
  }, [Math.min(a[0], b[0], c[0]) - spessore, Math.min(a[1], b[1], c[1]) - spessore, Math.max(a[0], b[0], c[0]) + spessore, Math.max(a[1], b[1], c[1]) + spessore], col, o);
}

// Stampa un piccolo disegno fatto di caratteri; ogni carattere corrisponde a un colore
export function timbro(t: Tela, righe: string[], x: number, y: number, colori: Record<string, number>, specchio = false) {
  righe.forEach((riga, j) => [...riga].forEach((c, i) => {
    if (colori[c] !== undefined) pixel(t, x + (specchio ? riga.length - 1 - i : i), y + j, colori[c]);
  }));
}

// Aggiunge il contorno nero attorno a tutta la figura
export function contorno(t: Tela) {
  const p = t.px.slice(), { w, h } = t;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (p[i]) continue;
    if ((x > 0 && p[i - 1]) || (x < w - 1 && p[i + 1]) || p[i - w] || p[i + w]) t.px[i] = 1;
  }
}

// ── Creazione del PNG ─────────────────────────────────────────
const TAB_CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

// Scrive un numero su 4 byte
function quattroByte(n: number): number[] {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}

// Costruisce un blocco del file PNG con il suo codice di controllo
function blocco(tipo: string, dati: number[]): number[] {
  const corpo = [...tipo].map((c) => c.charCodeAt(0)).concat(dati);
  let crc = 0xffffffff;
  for (const b of corpo) crc = TAB_CRC[(crc ^ b) & 255] ^ (crc >>> 8);
  return quattroByte(dati.length).concat(corpo, quattroByte((crc ^ 0xffffffff) >>> 0));
}

// Converte i byte in testo base64
function base64(b: number[]): string {
  let s = "";
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    s += ALFABETO[n >> 18] + ALFABETO[(n >> 12) & 63] + (i + 1 < b.length ? ALFABETO[(n >> 6) & 63] : "=") + (i + 2 < b.length ? ALFABETO[n & 63] : "=");
  }
  return s;
}

// Trasforma la tela in un'immagine PNG pronta per il componente Image; "scala" ingrandisce i pixel
export function inPng(t: Tela, scala = 1): string {
  const w = t.w * scala, h = t.h * scala, grezzi: number[] = [];
  for (let y = 0; y < h; y++) {
    grezzi.push(0);
    const riga = Math.floor(y / scala) * t.w;
    for (let x = 0; x < w; x++) grezzi.push(t.px[riga + Math.floor(x / scala)]);
  }
  const zip = [0x78, 0x01];
  for (let i = 0; i < grezzi.length; i += 65535) {
    const pezzo = grezzi.slice(i, i + 65535), n = pezzo.length;
    zip.push(i + 65535 >= grezzi.length ? 1 : 0, n & 255, n >> 8, ~n & 255, (~n >> 8) & 255);
    for (const b of pezzo) zip.push(b);
  }
  let a = 1, b = 0;
  for (const g of grezzi) { a = (a + g) % 65521; b = (b + a) % 65521; }
  zip.push(...quattroByte(((b << 16) | a) >>> 0));
  return "data:image/png;base64," + base64([137, 80, 78, 71, 13, 10, 26, 10].concat(
    blocco("IHDR", [...quattroByte(w), ...quattroByte(h), 8, 3, 0, 0, 0]),
    blocco("PLTE", t.colori.flat()), blocco("tRNS", [0]), blocco("IDAT", zip), blocco("IEND", []),
  ));
}
