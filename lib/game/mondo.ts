// ─────────────────────────────────────────────────────────────
// MONDO — disposizione della mappa percorribile: piazza, sentieri, bosco e ostacoli
// ─────────────────────────────────────────────────────────────

import { caso, macchie, type Tipo } from "./natura";

export const TILE_SIZE = 32;
export const MAP_COLS = 40;
export const MAP_ROWS = 40;
export const CASELLA_PX = 56;                 // pixel disegnati per casella: stessa grana dei personaggi
export const GRANA = CASELLA_PX / TILE_SIZE;  // pixel disegnati per ogni unità del mondo

// Bordi della piazza lastricata, in caselle
export const PIAZZA = { x0: 15.4, y0: 15.4, x1: 24.6, y1: 24.6 };

// Un elemento della mappa: tipo, variante e punto d'appoggio in pixel disegnati
export type Oggetto = { tipo: Tipo; variante: number; x: number; y: number };
export type Mondo = { map: number[][]; oggetti: Oggetto[]; libere: [number, number][] };

// Dice quanto un punto (in caselle) è dentro un sentiero: positivo dentro, negativo fuori
export function nelSentiero(x: number, y: number): number {
  const dx = x - 20, dy = y - 20;
  // I sentieri si stringono fino a sparire prima del bosco ai bordi
  const largo = (d: number) => 1.25 - Math.max(0, d - 12) * 0.32;
  const orizzontale = largo(Math.abs(dx)) - Math.abs(dy - Math.sin(dx * 0.42) * Math.min(2.2, Math.max(0, Math.abs(dx) - 4) * 0.5));
  const verticale = largo(Math.abs(dy)) - Math.abs(dx - Math.sin(dy * 0.38 + 0.6) * Math.min(2.4, Math.max(0, Math.abs(dy) - 4) * 0.5));
  return Math.max(orizzontale, verticale);
}

// Dice quanto un punto (in caselle) è dentro la piazza: positivo dentro, negativo fuori
export function nellaPiazza(x: number, y: number): number {
  return Math.min(x - PIAZZA.x0, PIAZZA.x1 - x, y - PIAZZA.y0, PIAZZA.y1 - y);
}

// Crea la mappa: lo stesso seme dà sempre lo stesso mondo, così il giocatore impara a orientarsi
export function creaMondo(seme = 7): Mondo {
  const a = caso(seme), oggetti: Oggetto[] = [];
  const map = Array.from({ length: MAP_ROWS }, (_, r) => Array.from({ length: MAP_COLS }, (_, c) => (r === 0 || c === 0 || r === MAP_ROWS - 1 || c === MAP_COLS - 1 ? 1 : 0)));

  // Aggiunge un elemento appoggiato al fondo della casella; "largo" sono le caselle che occupa
  const metti = (tipo: Tipo, variante: number, r: number, c: number, largo = 1, mosso = 6) =>
    oggetti.push({ tipo, variante, x: Math.round((c + largo / 2) * CASELLA_PX + (a() - 0.5) * mosso), y: Math.round((r + 0.8) * CASELLA_PX + (a() - 0.5) * mosso) });
  // Sceglie un albero: abeti a nord, frondosi a sud, più rari quelli autunnali e secchi
  const albero = (r: number, c: number) => {
    const q = a(), nord = macchie(c, r, 8, 3) + (20 - r) * 0.012 > 0.58;
    return nord && q < 0.8 ? 4 + Math.floor(a() * 2) : q < 0.84 ? Math.floor(a() * 4) : q < 0.93 ? 6 : q < 0.97 ? 7 : 8;
  };
  // Dice se una casella deve restare sgombra: piazza, sentieri e un margine attorno
  const sgombra = (r: number, c: number) => nelSentiero(c + 0.5, r + 0.5) > -0.75 || nellaPiazza(c + 0.5, r + 0.5) > -0.8;

  // Bosco fitto tutto attorno: non si esce dalla mappa
  for (let i = 0; i < MAP_COLS; i++) {
    for (const [r, c] of [[0, i], [MAP_ROWS - 1, i], [i, 0], [i, MAP_COLS - 1]]) {
      if ((r === 0 || r === MAP_ROWS - 1) && (c === 0 || c === MAP_COLS - 1) && i === 0) continue;
      if ((r + c) % 2 === 0) metti("albero", albero(r, c), r, c, 1, 14); else metti("cespuglio", Math.floor(a() * 5), r, c, 1, 10);
    }
  }

  // Interno: gruppi di alberi dove il bosco è fitto, rocce, tronchi e cespugli nelle radure
  for (let r = 1; r < MAP_ROWS - 1; r++) for (let c = 1; c < MAP_COLS - 1; c++) {
    if (map[r][c] || sgombra(r, c)) continue;
    const fitto = macchie(c, r, 5, 12), q = a(), doppia = c < MAP_COLS - 2 && !map[r][c + 1] && !sgombra(r, c + 1);
    if (q < (fitto > 0.62 ? 0.3 : fitto > 0.45 ? 0.07 : 0.015)) { map[r][c] = 1; metti("albero", albero(r, c), r, c); }
    else if (q > 0.985 && doppia) { map[r][c] = map[r][c + 1] = 1; metti("tronco", Math.floor(a() * 3), r, c, 2); }
    else if (q > 0.972 && doppia) { map[r][c] = map[r][c + 1] = 1; metti("masso", Math.floor(a() * 3), r, c, 2); }
    else if (q > 0.945) { map[r][c] = 1; metti("roccia", Math.floor(a() * 4), r, c); }
    else if (q > 0.9) { map[r][c] = 1; metti("cespuglio", Math.floor(a() * 5), r, c); }
    else if (q > 0.892) { map[r][c] = 1; metti("ceppo", 0, r, c); }
  }

  // Trova tutte le caselle raggiungibili partendo dal centro
  const viste = new Set<number>([(MAP_ROWS / 2) * MAP_COLS + MAP_COLS / 2]), libere: [number, number][] = [];
  for (const n of viste) {
    const r = Math.floor(n / MAP_COLS), c = n % MAP_COLS;
    libere.push([r, c]);
    for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (!map[y][x]) viste.add(y * MAP_COLS + x);
  }

  // Piante basse e sassi che non bloccano il passo; le caselle chiuse dagli ostacoli diventano cespugli
  for (let r = 1; r < MAP_ROWS - 1; r++) for (let c = 1; c < MAP_COLS - 1; c++) {
    if (map[r][c]) continue;
    if (!viste.has(r * MAP_COLS + c)) { map[r][c] = 1; metti("cespuglio", Math.floor(a() * 5), r, c); continue; }
    if (nellaPiazza(c + 0.5, r + 0.5) > -0.6) continue;
    const q = a(), sentiero = nelSentiero(c + 0.5, r + 0.5) > -0.3;
    if (sentiero) { if (q < 0.09) metti("sassi", Math.floor(a() * 2), r, c, 1, 40); continue; }
    if (q < 0.1) metti("felce", Math.floor(a() * 3), r, c, 1, 24);
    else if (q < 0.3) metti("erba", Math.floor(a() * 3), r, c, 1, 36);
    else if (q < 0.42) { const v = Math.floor(macchie(c, r, 6, 40) * 3); metti("fiori", v, r, c, 1, 30); if (a() < 0.6) metti("fiori", v, r, c, 1, 50); }
    else if (q < 0.45) metti("funghi", 0, r, c, 1, 24);
    else if (q < 0.49) metti("sassi", Math.floor(a() * 2), r, c, 1, 30);
  }

  // Dal più lontano al più vicino, così chi sta davanti copre chi sta dietro
  oggetti.sort((p, q) => p.y - q.y);
  return { map, oggetti, libere };
}
