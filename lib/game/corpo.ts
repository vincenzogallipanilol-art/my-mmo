// ─────────────────────────────────────────────────────────────
// CORPO — disegna il personaggio del mondo visto da qualunque lato e in qualunque posa
// Le giunture sono punti in tre dimensioni: si ruotano, si proiettano e si rivestono con i pezzi del ritratto
// ─────────────────────────────────────────────────────────────

import { type Aspetto, type Specie, bestiale } from "../data/aspetto";
import {
  type OpzioniForma, type Punto, type Tela, LARGHEZZA, arto, ciocca, contorno, ellisse, luceCurva, pixel, poligono, rampa, rumore, tonoLuce,
} from "./pixel";
import {
  type Lato, type Scena, type Strati, LATI, TAGLI, coloraChioma, disegnaCicatrici, disegnaInchiostri, gioiello, disegnaMotivo, iride, linea, manica, quanto, stratiFigura, tono,
} from "./ritratto";

export const SCALA = 1.16;                                  // quanto è più grande del ritratto, a parità di grana
export const TELA_W = 132, TELA_H = 158, TERRA = 138;       // misure del foglio e altezza dei piedi
const CX = TELA_W / 2;
const INCLINATA = 0.24;                                     // quanto la profondità sposta in basso ciò che è più vicino

// Come sta il personaggio in un certo istante
export type Posa = {
  fase: number;      // punto del passo, da 0 a 1
  corsa: number;     // 0 fermo, 1 a piena velocità
  respiro: number;   // -1..1
  coda: number;      // -1..1, dondolio della coda
  orecchie: [number, number]; // scatto di ogni orecchio, 0..1
  vento: number;     // spostamento di capelli e piume
  sguardo: number;   // rotazione della testa rispetto al corpo
  chiusi: boolean;   // occhi chiusi
  chino?: number;    // 0 dritto, 1 piegato in avanti sul lavoro
  gesti?: [Braccio | null, Braccio | null]; // braccio sinistro e destro mentre si fa qualcosa; null lo lascia pendere
};

export type Strumento = "martello" | "sega" | "mestolo" | "panno" | "scopa" | "libro" | "boccale" | "lancia";
// Angoli in radianti: 0 verso terra, un quarto di giro in avanti, mezzo giro in alto. "piega" è il gomito, "verso" dove punta lo strumento
export type Braccio = { su: number; piega: number; stretto?: number; strumento?: Strumento; verso?: number };

type V = [number, number, number];                          // verso destra, altezza nel ritratto, in avanti
type Pezzo = { d: number; f: () => void };
type Figura = {
  z: Scena; t: Tela; s: Strati; p: Posa; ang: number;
  pr: (v: V, ang?: number, inclina?: number) => Punto;      // dal corpo al foglio
  dep: (v: V, ang?: number) => number;                      // quanto un punto è vicino a chi guarda
  su: (y: number) => number; testa: number;                 // sollevamento a una certa altezza e rotazione della testa
};

const TAU = Math.PI * 2;

// Avvicina gradualmente due valori
function tra(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}

// ── Strumenti ─────────────────────────────────────────────────

// Disegna un arto tra due punti del corpo
function tubo(g: Figura, a: V, ra: number, b: V, rb: number, col: number, o: OpzioniForma = {}) {
  arto(g.t, g.pr(a), ra * SCALA, g.pr(b), rb * SCALA, col, o);
}

// Disegna una ciocca attaccata alla testa, mossa dal vento e dalla corsa
function ciuffo(g: Figura, a: V, c: V, b: V, w: number, col: number, o: OpzioniForma & { punta?: number } = {}) {
  const lungo = Math.min(2.4, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 10), v = g.p.vento * lungo * SCALA, dietro = g.p.corsa * lungo * 1.3;
  const q = g.pr([c[0], c[1], c[2] - dietro * 0.4], g.testa, 0), r = g.pr([b[0], b[1], b[2] - dietro], g.testa, 0);
  ciocca(g.t, g.pr(a, g.testa, 0), [q[0] + v * 0.4, q[1]], [r[0] + v, r[1]], w * SCALA, col, o);
}

// Trova il punto della testa a una certa larghezza e altezza, sul davanti o sul dietro
function sullaTesta(z: Scena, x: number, y: number, fuori = 1, verso = 1): V {
  const ny = Math.max(-1, Math.min(1, (y - z.ty) / z.ry)), r = z.rx * fuori * Math.sqrt(Math.max(0.08, 1 - ny * ny * 0.8));
  return [x, y, verso * Math.sqrt(Math.max(4, r * r - x * x))];
}

// Riveste una superficie rotonda: per ogni riga chiede larghezza, profondità e centro, per ogni punto il colore.
// "colore" riceve posizione laterale, altezza e se il punto sta sul davanti; -1 lascia vuoto
function superficie(
  g: Figura, y0: number, y1: number, ang: (y: number) => number,
  riga: (y: number) => { w: number; d: number; avanti: number } | null,
  colore: (x: number, y: number, davanti: boolean, a: number) => number,
) {
  const alto = Math.round(TERRA + (y0 - g.z.piedi - g.su(y0)) * SCALA), basso = Math.round(TERRA + (y1 - g.z.piedi - g.su(y1)) * SCALA);
  const h = basso - alto + 1, col = new Int16Array(TELA_W * h).fill(-1), luce = new Float32Array(TELA_W * h);
  for (let j = 0; j < h; j++) {
    const y = tra(y0, y1, h > 1 ? j / (h - 1) : 0), r = riga(y);
    if (!r) continue;
    const an = ang(y), c = Math.cos(an), s = Math.sin(an), R = Math.hypot(r.w * c, r.d * s), psi = Math.atan2(r.d * s, r.w * c), centro = CX + r.avanti * s * SCALA;
    for (let x = Math.ceil(centro - R * SCALA); x <= centro + R * SCALA; x++) {
      const u = Math.max(-1, Math.min(1, (x - centro) / SCALA / R)), a = Math.asin(u) - psi, k = colore(r.w * Math.sin(a), y, Math.cos(a) > 0, a);
      if (x < 0 || x >= TELA_W || k < 0) continue;
      col[j * TELA_W + x] = k; luce[j * TELA_W + x] = luceCurva(u * 0.85, ((y - y0) / (y1 - y0 || 1)) * 0.9 - 0.45);
    }
  }
  for (let j = 0; j < h; j++) for (let x = 1; x < TELA_W - 1; x++) {
    const i = j * TELA_W + x, k = col[i];
    if (k < 0) continue;
    const orlo = col[i - 1] < 0 || col[i + 1] < 0 || j === 0 || j === h - 1 || col[i - TELA_W] < 0 || col[i + TELA_W] < 0;
    // I colori sopra 1000 hanno già il loro tono, gli altri lo prendono dalla luce
    pixel(g.t, x, alto + j, k >= 1000 ? k - 1000 : k + (orlo ? 0 : tonoLuce(luce[i])));
  }
}

// Legge un pezzo piatto del ritratto; dove è vuoto cerca il colore più vicino sulla stessa riga
function leggi(px: Uint8Array, x: number, y: number): number {
  const r = Math.round(y) * LARGHEZZA, c = Math.round(x);
  for (let d = 0; d < 8; d++) for (const q of [c - Math.sign(c || 1) * d, c + Math.sign(c || 1) * d]) if (Math.abs(q) < 40 && px[r + 40 + q]) return px[r + 40 + q];
  return 0;
}

// Misura quanto è largo il vestito su una riga, guardando il lato più stretto
function larghezza(px: Uint8Array, y: number): number {
  const r = Math.round(y) * LARGHEZZA + 40;
  let a = 0, b = 0;
  for (let x = 0; x < 40; x++) { if (px[r + x]) a = x; if (px[r - x]) b = x; }
  return Math.min(a, b);
}

// ── Gambe ─────────────────────────────────────────────────────

// Calcola dov'è un piede nel passo: appoggiato scorre indietro, sollevato torna avanti
function piede(p: Posa, gamba: number, l: Lato): { avanti: number; su: number; tacco: number; punta: number } {
  const f = (p.fase + (l > 0 ? 0.5 : 0)) % 1, S = gamba * 1.02 * p.corsa, H = gamba * 0.17 * p.corsa, A = 0.56;
  if (f < A) { const k = f / A; return { avanti: S * (0.5 - k), su: 0, tacco: Math.max(0, k - 0.68) * 9 * p.corsa, punta: Math.max(0, 0.16 - k) * 11 * p.corsa }; }
  const k = (f - A) / (1 - A), m = k * k * (3 - 2 * k);
  return { avanti: S * (m - 0.5), su: H * Math.sin(Math.PI * k), tacco: 2.9 * (1 - k) * p.corsa, punta: 1.8 * k * p.corsa };
}

// Piega una giuntura: dati i due estremi e le due lunghezze trova ginocchio o gomito
function piega(a: V, b: V, l1: number, l2: number, verso: number): V {
  const dy = b[1] - a[1], dz = b[2] - a[2], d = Math.min(l1 + l2 - 0.01, Math.hypot(dy, dz) || 1), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * verso;
  const n = Math.hypot(dy, dz) || 1, uy = dy / n, uz = dz / n;
  return [(a[0] + b[0]) / 2, a[1] + uy * k - uz * h, a[2] + uz * k + uy * h];
}

// Disegna una gamba con pantaloni, calzatura e il piede della specie; restituisce il punto dello stinco
function gamba(g: Figura, l: Lato): Punto {
  const { z } = g, { t, s, anca, piedi, gr, la, a } = z, c = tono(z, "gambe_colore"), sc = tono(z, "piedi_colore", "#6E4526"), m = a.gambe, calz = a.piedi;
  const volpe = s === "simsui" || s === "fennir", pelo: OpzioniForma = { trama: volpe ? 0.2 : 0 }, stretto = tra(1, 0.72, g.p.corsa), q = piede(g.p, piedi - anca, l);
  const xp = l * (la * 0.62 + 0.8) * stretto, H: V = [l * la * 0.52, anca + 1 - g.su(anca), 0], C: V = [xp, piedi - 4.5 - q.su - q.tacco * 0.5, q.avanti];
  const len = Math.abs(C[1] - H[1] + q.su + q.tacco * 0.5) * 0.515, G = piega(H, C, len, len, 1);
  // Punto lungo la gamba: 0 anca, 1 ginocchio, 2 caviglia
  const lungo = (k: number): V => k <= 1 ? [tra(H[0], G[0], k), tra(H[1], G[1], k), tra(H[2], G[2], k)] : [tra(G[0], C[0], k - 1), tra(G[1], C[1], k - 1), tra(G[2], C[2], k - 1)];
  const stinco = g.pr(lungo(1.35));
  // Riveste la gamba da un punto a un altro passando dal ginocchio
  const veste = (da: number, ad: number, r0: number, r1: number, col: number, o: OpzioniForma = {}) => {
    if (ad > 1) tubo(g, lungo(Math.max(1, da)), da >= 1 ? r0 : tra(r0, r1, 0.5), lungo(ad), r1, col, o);
    if (da < 1) tubo(g, lungo(da), r0, lungo(Math.min(1, ad)), ad > 1 ? tra(r0, r1, 0.5) : r1, col, o);
  };
  const tacco: V = [xp + l * 0.6, piedi - 2.6 - q.su - q.tacco, q.avanti - 1.6], punta: V = [xp + l * 0.9, piedi - 2.3 - q.su - q.punta, q.avanti + 3.4];
  if (s === "egitauro") {
    veste(0, 2, gr + 1.8, gr - 1.2, z.pelle2, { trama: 0.4 });
    const b = g.pr([xp, piedi - q.su, q.avanti + 1]), w = 5 * SCALA, h = 5 * SCALA;
    poligono(t, [[b[0] - w * 0.8, b[1] - h], [b[0] + w * 0.8, b[1] - h], [b[0] + w, b[1]], [b[0] - w, b[1]]], rampa(t, "#3B3036"));
    if (m === "brache_corte") veste(0, 0.85, gr + 2.2, gr + 1.8, c);
    return stinco;
  }
  if (s === "aarakocra") {
    const zampa = rampa(t, "#D09A3C");
    tubo(g, lungo(1), 2.3, C, 2, zampa);
    for (const d of [-5, 0, 5]) ciocca(t, g.pr([xp, piedi - 3 - q.su, q.avanti]), g.pr([xp + d * 0.5, piedi - 3 - q.su, q.avanti + 3]), g.pr([xp + d * 0.8, piedi - q.su, q.avanti + 5 - Math.abs(d) * 0.3]), 2.2 * SCALA, zampa);
    veste(0, 1.1, gr + 2, gr - 0.2, z.pelle, { trama: 0.4 });
    if (m === "brache_corte") veste(0, 0.75, gr + 2.3, gr + 1, c);
    return stinco;
  }
  if (s === "batrace") {
    G[0] += l * 3.4;
    veste(0, 2, gr + 1, gr - 1.4, z.pelle);
    tubo(g, [xp, piedi - 2.4 - q.su - q.tacco, q.avanti - 2], 2, [xp + l * 5, piedi - 1.6 - q.su - q.punta, q.avanti + 5], 1.8, z.pelle);
    tubo(g, [xp, piedi - 2.4 - q.su - q.tacco, q.avanti - 2], 2, [xp + l, piedi - 1.6 - q.su - q.punta, q.avanti + 6], 1.8, z.pelle);
    if (m === "brache_corte") veste(0, 0.8, gr + 1.6, gr + 1.4, c);
    if (m === "pantaloni_larghi") veste(0, 1.3, gr + 1.8, gr + 2, c);
    return stinco;
  }
  veste(0, 2, gr + 0.2, gr - 0.9, z.pelle, pelo);
  tubo(g, tacco, gr - 0.4, punta, gr - 0.7, volpe ? z.pelle2 : z.pelle);
  const alto = 2 - (z.anca > 84 ? 5 : 9) / Math.max(8, len);
  if (calz === "fasce") veste(alto, 2, gr - 0.2, gr - 0.3, sc);
  else if (calz === "sandali") tubo(g, [tacco[0], tacco[1] + 1.8, tacco[2] - 0.5], 1, [punta[0], punta[1] + 1.8, punta[2] + 0.5], 1, sc);
  else if (calz === "scarpe") tubo(g, tacco, gr - 0.2, punta, gr - 0.4, sc);
  if (m === "pantaloni") veste(0, 1.82, gr + 0.6, gr, c);
  if (m === "pantaloni_larghi") veste(0, 1.72, gr + 1, gr + 1.8, c);
  if (m === "brache_corte") veste(0, 0.95, gr + 0.8, gr + 0.7, c);
  if (calz === "stivali") {
    veste(alto + 0.42, 2, gr + 0.4, gr, sc); tubo(g, tacco, gr, punta, gr - 0.3, sc);
    // Risvolto dello stivale, di traverso rispetto alla gamba
    const [ax, ay] = g.pr(lungo(alto - 0.12)), [bx, by] = g.pr(lungo(alto + 0.18)), n = Math.hypot(bx - ax, by - ay) || 1, w = (gr + 1) * SCALA, ox = (-(by - ay) / n) * w, oy = ((bx - ax) / n) * w;
    poligono(t, [[ax - ox, ay - oy], [ax + ox, ay + oy], [bx + ox, by + oy], [bx - ox, by - oy]], sc);
  }
  return stinco;
}

// ── Busto ─────────────────────────────────────────────────────

// Trova il colore che prevale ai lati di una riga: è la stoffa che continua sulla schiena
function coloreRetro(px: Uint8Array, y: number, w: number): number {
  const conta = new Map<number, number>(), r = y * LARGHEZZA + 40;
  for (let x = -Math.ceil(w); x <= w; x++) { const c = px[r + x]; if (c > 1 && Math.abs(x) >= w * 0.45 && Math.abs(x) < w - 0.5) { const b = c - ((c - 2) % 6); conta.set(b, (conta.get(b) ?? 0) + 1); } }
  return [...conta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? leggi(px, -Math.max(1, w - 2.4), y);
}

export type Righe = { w: Float32Array; retro: Uint8Array; fine: number };

// Prepara una volta sola le misure del vestito e il colore della schiena, riga per riga
function righeBusto(s: Strati): Righe {
  const w = new Float32Array(120), retro = new Uint8Array(120);
  let fine = 0;
  for (let y = 0; y < 108; y++) { w[y] = larghezza(s.corpo, y); if (w[y]) { fine = y; retro[y] = coloreRetro(s.corpo, y, w[y]); } }
  return { w, retro, fine };
}

// Disegna busto e vesti; davanti usa il ritratto, dietro il colore dei fianchi
function busto(g: Figura, righe: Righe) {
  const { z, p, s } = g, { spalla, anca, ls, la, piedi } = z, grasso = quanto(z, "grasso"), giro = Math.sin(p.fase * TAU) * 0.16 * p.corsa;
  const ang = (y: number) => g.ang + giro * tra(1, -0.7, (y - spalla) / (anca - spalla)), lembo = anca + 3, apertura = Math.abs(piede(p, z.piedi - anca, 1).avanti);
  // Sceglie il colore di un punto: i dettagli tengono il loro tono, la stoffa prende la luce
  const colore = (x: number, y: number, davanti: boolean) => {
    const w = righe.w[Math.round(y)], limite = Math.max(1, w - 2.4), lato = righe.retro[Math.round(y)];
    if (davanti && y > anca + 4 && Math.abs(x) < w - 3 && !s.corpo[Math.round(y) * LARGHEZZA + 40 + Math.round(x)]) return -1; // spacco della veste
    if (!davanti) { const orlo = leggi(s.corpo, -limite, y); return lato ? (orlo === lato ? 1000 + lato : lato) : -1; }
    const c = leggi(s.corpo, Math.max(-limite, Math.min(limite, x)), y);
    if (c < 2) return c ? 1001 : -1;
    const tn = (c - 2) % 6, base = c - tn;
    if (tn === 0 || (base !== lato && w > 4)) return 1000 + c;
    return base;
  };
  const largo = (y: number) => righe.w[Math.round(y)];
  const pancia = (y: number) => Math.max(0, 1 - Math.abs(y - (spalla + anca * 2) / 3) / 9) * grasso * 4;
  if (righe.fine > lembo) {
    // Vesti e gonne girano attorno alle gambe; un lembo stretto pende solo davanti
    const veste = largo(Math.min(righe.fine - 1, lembo + 1)) >= la * 0.85, fondo = righe.fine;
    if (veste) superficie(g, lembo - 1, fondo, ang, (y) => {
      const k = (y - lembo) / (piedi - lembo), w = largo(y);
      return w ? { w, d: Math.max(w * 0.74, tra(la * 0.7, apertura + 4.5, k)), avanti: -p.corsa * k * 1.6 } : null;
    }, colore);
    else if (Math.cos(g.ang) > -0.25) superficie(g, lembo - 1, fondo, () => g.ang, (y) => {
      const w = largo(y); return w ? { w, d: 1.2, avanti: la * 0.8 + p.corsa * ((y - lembo) / Math.max(1, fondo - lembo)) * 3 } : null;
    }, (x, y) => colore(x, y, true));
  }
  superficie(g, spalla - 1, lembo, ang, (y) => {
    const w = largo(y); if (!w) return null;
    return { w: w + 0.4, d: Math.min(w * 0.84, ls * 0.84) + pancia(y), avanti: chinata(g, y) + pancia(y) * 0.5 };
  }, colore);
}

// Dice quanto il corpo si sporge in avanti a una certa altezza, mentre cammina
function chinata(g: Figura, y: number): number {
  return Math.max(0, (g.z.anca - y) / 40) * (2.6 * g.p.corsa + 9 * (g.p.chino ?? 0));
}

// ── Braccia ───────────────────────────────────────────────────

// Calcola spalla, gomito e mano: il braccio va avanti insieme alla gamba opposta
function puntiBraccio(g: Figura, l: Lato): [V, V, V] {
  const { z, p } = g, { ls, spalla, anca, vita, gr } = z, su = g.su(spalla), fuori = Math.max(ls + 3, vita + gr - 1);
  const osc = Math.cos((p.fase + (l > 0 ? 0 : 0.5)) * TAU) * 0.52 * p.corsa, piegato = 0.1 + 0.26 * p.corsa + Math.max(0, osc) * 0.25, av = chinata(g, spalla);
  const h1 = (anca - spalla) / 2 - 1.5, h2 = (anca - spalla) / 2 + 1, apre = tra(1, 0.8, p.corsa), giro = Math.sin(p.fase * TAU) * l * -1.6 * p.corsa;
  const b = g.p.gesti?.[l < 0 ? 0 : 1];
  if (b) {
    // Mentre lavora il braccio segue il gesto, e la mano può avvicinarsi al centro del corpo
    const s: V = [l * (ls - 0.5), spalla + 3.5 - su, av], k: V = [l * tra(ls, fuori, 0.7), s[1] + h1 * Math.cos(b.su), s[2] + h1 * Math.sin(b.su)], n = b.su + b.piega;
    return [s, k, [k[0] * (1 - (b.stretto ?? 0)), k[1] + h2 * Math.cos(n), k[2] + h2 * Math.sin(n)]];
  }
  const a: V = [l * (ls - 0.5), spalla + 3.5 - su, av + giro], q: V = [l * tra(ls, fuori, apre), a[1] + h1 * Math.cos(osc), a[2] + h1 * Math.sin(osc)], n = osc + piegato;
  return [a, q, [l * (tra(ls, fuori, apre) - 0.8 - p.corsa), q[1] + h2 * Math.cos(n), q[2] + h2 * Math.sin(n)]];
}

// Disegna un braccio con manica, guanti, spallaccio e attrezzo
function braccio(g: Figura, l: Lato) {
  const { z } = g, { t, gr, s } = z, [a, q, m] = puntiBraccio(g, l), mn = manica(z), trad = z.a.busto === "tradizionale", mani = tono(z, "mani_colore", "#6E4526");
  const tela = trad && s === "nano" ? z.ferro : trad && (s === "umano" || s === "goblin" || s === "ipopul") ? z.bianco : z.stoffa;
  // Punto lungo il braccio: 0 spalla, 1 gomito, 2 mano
  const lungo = (k: number): V => { const [x, y] = k <= 1 ? [a, q] : [q, m], n = k <= 1 ? k : k - 1; return [tra(x[0], y[0], n), tra(x[1], y[1], n), tra(x[2], y[2], n)]; };
  if (s === "aarakocra") {
    for (let i = 4; i >= 0; i--) { const v = lungo(i / 2.2), w = l * 2; ciuffoCorpo(g, [v[0] + w, v[1], v[2]], [v[0] + w * 2.6, v[1] + 8, v[2] - 3], [v[0] + w * 1.6, v[1] + 17 - i, v[2] - 5], 3.2, i % 2 ? z.pelle : z.chioma, 0.1); }
    tubo(g, a, gr + 1.2, q, gr + 0.4, z.pelle, { trama: 0.4 }); tubo(g, q, gr, m, gr - 1, z.pelle, { trama: 0.4 });
    if (mn !== "nessuna") tubo(g, a, gr + 1.5, lungo(mn === "corta" ? 0.5 : 1), gr + 1, z.stoffa);
    if (z.a.mani !== "nessuno") tubo(g, lungo(1.4), gr, lungo(1.8), gr - 0.6, mani);
    for (const d of [-2, 0, 2]) ciuffoCorpo(g, m, [m[0] + d, m[1] + 3, m[2]], [m[0] + d * 1.4, m[1] + 6, m[2] + 1], 1.7, rampa(t, "#D09A3C"));
    return;
  }
  const pelo = s === "simsui" || s === "fennir" ? 0.25 : 0;
  tubo(g, q, gr - 0.2, m, gr - 0.7, z.pelle, { trama: pelo }); tubo(g, a, gr + 0.7, q, gr, z.pelle, { trama: pelo });
  if (s === "yuanti") tubo(g, lungo(1.15), gr - 0.1, lungo(1.7), gr - 0.4, z.pelle2, { trama: 0.4 });
  if (mn === "corta") tubo(g, a, gr + 1, lungo(0.6), gr + 0.8, tela);
  if (mn === "lunga") tubo(g, q, gr + 0.4, lungo(1.76), gr - 0.2, tela);
  if (mn === "ampia") tubo(g, q, gr + 0.7, lungo(1.72), gr + 1.7, tela);
  if (mn === "lunga" || mn === "ampia") tubo(g, a, gr + 1, q, gr + 0.6, tela);
  if (trad && s === "orco") tubo(g, lungo(1.25), gr + 0.3, lungo(1.65), gr, z.ferro);
  const [mx, my] = g.pr([m[0], m[1] + 1, m[2]]);
  // L'attrezzo passa dietro la mano che lo stringe
  const fa = g.p.gesti?.[l < 0 ? 0 : 1];
  if (fa?.strumento) strumento(g, m, fa.strumento, fa.verso ?? 0);
  else if (!g.p.gesti) attrezzo(g, l, m);
  ellisse(t, mx, my, (gr - 0.1) * SCALA, (gr + 0.2) * SCALA, z.pelle);
  if (s === "batrace") for (const d of [-3, 0, 3]) tubo(g, [m[0], m[1] + 2, m[2]], 1.2, [m[0] + d, m[1] + 6.5, m[2] + 1], 1.4, z.pelle);
  if (z.a.mani === "polsini") tubo(g, lungo(1.3), gr + 0.4, lungo(1.65), gr, mani);
  if (z.a.mani === "fasce") tubo(g, lungo(1.35), gr, m, gr - 0.2, mani);
  if (z.a.mani === "mezzi_guanti") tubo(g, lungo(1.7), gr, [m[0], m[1] + 0.6, m[2]], gr, mani);
  if (trad && (s === "umano" || s === "orco")) {
    const [x, y] = g.pr([a[0] + l, a[1] - 1, a[2]]);
    ellisse(t, x, y, (gr + 1.9) * SCALA, (gr + 0.7) * SCALA, z.ferro);
    if (s === "orco") for (const d of [-2, 3]) ciuffoCorpo(g, [a[0] + l * d, a[1] - 5, a[2]], [a[0] + l * (d + 1), a[1] - 8, a[2]], [a[0] + l * (d + 3), a[1] - 11, a[2]], 2, z.bianco);
  }
}

// Disegna su un braccio cicatrici, tatuaggi, bracciale o anello: così si vedono da ogni lato e seguono il movimento
function segniBraccio(g: Figura, l: Lato) {
  const { z } = g, [a, q, m] = puntiBraccio(g, l), k = manica(z) === "corta" ? 0.72 : 0.5, tipo = z.a.accessorio;
  const alto: V = [tra(a[0], q[0], k), tra(a[1], q[1], k) + 2, tra(a[2], q[2], k)], basso: V = [tra(q[0], m[0], 0.28), tra(q[1], m[1], 0.28), tra(q[2], m[2], 0.28)];
  const punto = g.pr(manica(z) === "corta" ? basso : alto), zona: Scena = { ...z, zone: { braccia: (l < 0 ? [punto, undefined] : [undefined, punto]) as Punto[] } };
  disegnaInchiostri(zona, false); disegnaCicatrici(zona, false);
  if (tipo === "bracciale" && l < 0) {
    // Fascia di metallo attorno al polso, sopra maniche e guanti, con la pietra verso chi guarda
    const v = (n: number): V => [tra(q[0], m[0], n), tra(q[1], m[1], n), tra(q[2], m[2], n)], [x, y] = g.pr(v(0.74));
    const [ax, ay] = g.pr(v(0.6)), [bx, by] = g.pr(v(0.86)), n = Math.hypot(bx - ax, by - ay) || 1, w = (z.gr + 0.3) * SCALA, ox = (-(by - ay) / n) * w, oy = ((bx - ax) / n) * w, sx = ((bx - ax) / n) * 2, sy = ((by - ay) / n) * 2;
    poligono(z.t, [[x - ox - sx, y - oy - sy], [x + ox - sx, y + oy - sy], [x + ox + sx, y + oy + sy], [x - ox + sx, y - oy + sy]], tono(z, "metallo"), { scuro: -0.15 });
    gioiello(z, "gemma_grande", x, y);
  }
  if (tipo === "anello" && l > 0) { const [x, y] = g.pr([m[0], m[1] + 2.5, m[2]]); gioiello(z, "anello_grande", x, y); }
}

// Disegna cicatrici e tatuaggi su una gamba, dove i vestiti la lasciano scoperta
function segniGamba(g: Figura, dove: Punto) {
  const zona: Scena = { ...g.z, zone: { gambe: [dove] } };
  disegnaInchiostri(zona, false); disegnaCicatrici(zona, false);
}

// Disegna collana, spilla o fibbia attorno al busto: davanti il gioiello, dietro la sua chiusura
function gioielliBusto(g: Figura) {
  const { z } = g, { t, spalla, anca, ls, la, vita } = z, tipo = z.a.accessorio, m = tono(z, "metallo"), giro = z.s === "batrace" ? 2.5 : 0;
  // Punto sulla superficie del busto a un certo angolo: 0 è il petto, mezzo giro è la schiena
  const sul = (a: number, y: number, w: number): V => [Math.sin(a) * w, y - g.su(y), Math.cos(a) * Math.min(w, ls) * 0.86 + chinata(g, y)];
  // Disegna un filo di metallo lungo il busto, solo dove guarda chi gioca
  const filo = (da: number, ad: number, y: (a: number) => number, w: (a: number) => number) => {
    let prima: Punto | null = null;
    for (let i = 0; i <= 40; i++) {
      const a = tra(da, ad, i / 40), v = sul(a, y(a), w(a)), p = g.dep([Math.sin(a), 0, Math.cos(a)]) > -0.05 ? g.pr(v) : null;
      if (p && prima) linea({ ...z, t }, prima, p, m + (i % 3 ? 4 : 2));
      prima = p;
    }
  };
  // Mette un gioiello in un punto del busto se è rivolto verso chi guarda
  const metti = (nome: string, a: number, y: number, w: number) => { if (g.dep([Math.sin(a), 0, Math.cos(a)]) > 0.12) { const [x, yy] = g.pr(sul(a, y, w)); gioiello({ ...z, t }, nome, x, yy); } };
  if (tipo === "collana") {
    const alto = spalla + 1 + giro, davanti = spalla + 7 + giro;
    filo(-Math.PI, Math.PI, (a) => tra(alto, davanti, Math.max(0, Math.cos(a)) ** 2), (a) => tra(ls * 0.8, ls * 0.62, Math.max(0, Math.cos(a))));
    metti("pendente_grande", 0, davanti + 2, ls); metti("gemma_grande", Math.PI, spalla + 9, ls);
  } else if (tipo === "spilla") {
    // La catenella passa sopra la spalla e arriva dietro
    filo(-0.65, -Math.PI + 0.65, (a) => spalla + 4 - Math.sin(-a) * 3 + giro * 0.4, () => ls * 0.95);
    metti("spilla_grande", -0.65, spalla + 5 + giro * 0.4, ls); metti("gemma_grande", -Math.PI + 0.65, spalla + 5, ls);
  } else if (tipo === "fibbia") {
    const w = Math.max(la, vita) + 1.6;
    filo(-Math.PI, Math.PI, () => anca - 1, () => w);
    metti("fibbia_grande", 0, anca - 1, w); metti("gemma_grande", Math.PI, anca - 1, w);
  }
}

// Disegna una ciocca attaccata al corpo invece che alla testa
function ciuffoCorpo(g: Figura, a: V, c: V, b: V, w: number, col: number, scuro = 0) {
  const q = g.pr(c), r = g.pr(b), v = g.p.vento * 1.2;
  ciocca(g.t, g.pr(a), [q[0] + v * 0.4, q[1]], [r[0] + v, r[1]], w * SCALA, col, { scuro });
}

// Disegna l'attrezzo in mano: martello dei Nani, chiave dei Goblinidi, pennello dei Simsui
function attrezzo(g: Figura, l: Lato, m: V) {
  const { z } = g, t = g.t, [x, y] = g.pr(m), k = SCALA, c = Math.max(0.45, Math.abs(Math.cos(g.ang)));
  if (z.s === "nano" && l === 1) {
    arto(t, [x + 3 * k, y - 22 * k], 1.7 * k, [x + k, y + 7 * k], 1.7 * k, z.cuoio);
    poligono(t, [[x + (3 - 8 * c) * k, y - 31 * k], [x + (3 + 8 * c) * k, y - 31 * k], [x + (3 + 8 * c) * k, y - 21 * k], [x + (3 - 8 * c) * k, y - 21 * k]], z.ferro);
  } else if (z.s === "goblin" && l === 1) {
    arto(t, [x + 1, y - 8 * k], 1.6 * k, [x + 1, y + 5 * k], 1.6 * k, z.ferro);
    ellisse(t, x + 1, y - 11 * k, 4 * k, 4 * k, z.ferro, {}, (i, j) => !(Math.abs(i - x - 1) < 1.6 && j < y - 10 * k));
  } else if (z.s === "simsui" && l === -1) {
    arto(t, [x - 1, y - 9 * k], 0.9 * k, [x, y + 6 * k], 0.9 * k, z.cuoio);
    ciocca(t, [x - 1, y - 8 * k], [x - 3, y - 12 * k], [x - 1, y - 16 * k], 2.2 * k, z.dett);
  }
}

// Disegna lo strumento di lavoro stretto in mano, puntato verso un angolo
function strumento(g: Figura, m: V, nome: Strumento, verso: number) {
  const { z } = g, t = g.t, c = Math.cos(verso), s = Math.sin(verso), paglia = rampa(t, "#C9A352"), rosso = rampa(t, "#7A2020");
  // Punto a una certa distanza dalla mano lungo lo strumento, e di traverso
  const P = (k: number, lato = 0): V => [m[0], m[1] + 1 + c * k - s * lato, m[2] + s * k + c * lato];
  if (nome === "martello") { tubo(g, P(-4), 1.5, P(14), 1.5, z.cuoio); tubo(g, P(14, -5), 3.8, P(14, 5), 3.8, z.ferro); }
  else if (nome === "sega") { poligono(t, [g.pr(P(1, -3)), g.pr(P(25, -1)), g.pr(P(25, 2)), g.pr(P(1, 5))], z.ferro); tubo(g, P(-3, 1), 2.6, P(1, 1), 2.6, z.cuoio); }
  else if (nome === "mestolo") { tubo(g, P(-8), 1.2, P(22), 1.2, z.cuoio); tubo(g, P(22), 2.4, P(24), 2.4, z.cuoio); }
  else if (nome === "scopa") { tubo(g, P(-22), 1.2, P(12), 1.2, z.cuoio); tubo(g, P(12), 2, P(20), 4.2, paglia, { trama: 0.4 }); }
  else if (nome === "lancia") { tubo(g, [m[0], m[1] + 28, m[2]], 1.2, [m[0], m[1] - 44, m[2]], 1.2, z.cuoio); ciocca(t, g.pr([m[0], m[1] - 42, m[2]]), g.pr([m[0], m[1] - 48, m[2]]), g.pr([m[0], m[1] - 56, m[2]]), 3.4 * SCALA, z.ferro); }
  else if (nome === "boccale") { tubo(g, [m[0], m[1] + 1, m[2] + 3], 3.2, [m[0], m[1] - 5, m[2] + 3], 3.4, z.cuoio); const [x, y] = g.pr([m[0], m[1] - 8, m[2] + 3]); ellisse(t, x, y, 3.8 * SCALA, 2 * SCALA, z.bianco); }
  else if (nome === "libro") { const x0 = m[0] - Math.sign(m[0]) * 7; tubo(g, [x0 - 6, m[1], m[2] + 3], 3.4, [x0 + 6, m[1], m[2] + 3], 3.4, rosso); tubo(g, [x0 - 5, m[1] - 2.5, m[2] + 2.5], 2, [x0 + 5, m[1] - 2.5, m[2] + 2.5], 2, z.bianco); }
  else { const [x, y] = g.pr([m[0], m[1] + 3, m[2] + 1]); ellisse(t, x, y, 5 * SCALA, 3 * SCALA, z.bianco, { trama: 0.2 }); }
}

// ── Schiena: coda, arco e faretra ─────────────────────────────

// Disegna la coda di Simsui e Fennir: parte dalla schiena, si alza e dondola con la punta in ritardo
function coda(g: Figura) {
  const { z, p } = g, { anca, spalla, a, la } = z, f = a.coda === "sottile" ? 0.6 : 1, bassa = a.coda === "raccolta", dietro = -la * 0.6;
  for (const l of a.coda === "doppia" ? LATI : ([0.8] as number[])) {
    const lat = l * 27, d1 = p.coda * 4, d2 = p.coda * 10, d3 = p.coda * 13 + Math.sign(p.coda) * p.coda * p.coda * 3, alto = bassa ? anca - 3 : tra(spalla + 6, spalla + 13, p.corsa), lon = p.corsa * 7, s = g.su(anca);
    const base: V = [lat * 0.3, anca + 1 - s, dietro], uno: V = [lat * 0.7 + d1, anca + 5 - s, dietro - 9], due: V = [lat + d2, tra(anca + 5, alto, 0.52), dietro - 16 - lon * 0.6], tre: V = [lat + d3, alto, dietro - 16 - lon];
    tubo(g, base, 3.8 * f, uno, 6.6 * f, z.pelle, { trama: 0.3 });
    tubo(g, uno, 6.8 * f, due, 7.2 * f, z.pelle, { trama: 0.3 });
    const c = g.pr([tra(due[0], tre[0], 0.6), tra(due[1], tre[1], 0.6), tre[2] - 2]), b = g.pr([tre[0] + p.coda * 4, tre[1] - 9, tre[2] + 5]);
    ciocca(g.t, g.pr(due), c, b, 7 * f * SCALA, z.pelle2, { trama: 0.3 });
  }
}

// Disegna l'arco a tracolla e la faretra degli Ipopul
function arcoEFaretra(g: Figura) {
  const { z } = g, { ls, spalla, anca } = z, legno = tono(z, "arco"), d = -ls * 0.72 - 2, su = g.su(spalla);
  const curva = (k: number): V => [tra(-13, 15, (k + 1) / 2) + (1 - k * k) * 8, tra(spalla - 22, anca + 14, (k + 1) / 2) - su, d - (1 - k * k) * 3];
  linea({ ...z, t: g.t }, g.pr(curva(-1)), g.pr(curva(1)), z.bianco + 3);
  for (let i = -10; i < 10; i++) tubo(g, curva(i / 10), Math.abs(i) < 2 ? 2 : 1.5, curva((i + 1) / 10), 1.5, Math.abs(i) < 2 ? z.cuoio : legno, { bordo: false });
  for (const [i, x] of [-13, -10, -7].entries()) {
    const p: V = [x, spalla - 11 - i - su, d - 1];
    tubo(g, p, 0.7, [x + 3, spalla + 4 - su, d], 0.7, z.cuoio, { bordo: false });
    const [ex, ey] = g.pr(p); ellisse(g.t, ex, ey, 1.7 * SCALA, 3 * SCALA, i === 1 ? z.dett : z.bianco);
  }
  tubo(g, [-9, spalla - 1 - su, d], 4.4, [-2, spalla + 17 - su, d], 3.4, z.cuoio);
}

// ── Testa ─────────────────────────────────────────────────────

// Disegna un orecchio, con lo scatto quando si muove, e restituisce il punto dell'orecchino
function orecchio(g: Figura, l: Lato): V {
  const { z, p } = g, { t, ty, rx, ry, s } = z, dim = quanto(z, "orecchie_dim"), alte = quanto(z, "orecchie_alte") * 2 - 1, x = l * (rx - 1), sc = p.orecchie[l < 0 ? 0 : 1], rosa = rampa(t, "#C98A86");
  // Disegna una punta dell'orecchio nelle tre dimensioni
  const punta = (a: V, c: V, b: V, w: number, col: number, o: OpzioniForma & { punta?: number } = {}) => ciocca(g.t, g.pr(a, g.testa, 0), g.pr(c, g.testa, 0), g.pr(b, g.testa, 0), w * SCALA, col, o);
  const davanti = Math.cos(g.testa) > 0.1;
  if (s === "elfo") {
    const n = 7 + dim * 12; punta([x, ty + 4, 0], [x + l * n * 0.45, ty + 1 - alte * 2, -2], [x + l * n, ty - 5 - alte * 8 + sc * 3, -4], 3.6, z.pelle); return [x + l * 2, ty + 8, 0];
  }
  if (s === "goblin") {
    const n = 9 + dim * 14, su = ty - 5 - alte * 7 + sc * 6;
    punta([x, ty + 2, 0], [x + l * n * 0.5, ty + 1, -3], [x + l * n, su, -6], 5.5, z.pelle);
    if (davanti) punta([x + l * 2, ty + 2, 1], [x + l * n * 0.5, ty + 1, -2], [x + l * n * 0.78, (ty + su) / 2 + 1, -4], 2.4, rosa, { bordo: false });
    return [x + l * n * 0.4, ty + 6, -2];
  }
  if (s === "simsui" || s === "fennir") {
    const q = 0.7 + dim * 1.05, w = 6.2 * (0.7 + q * 0.3), bx = l * rx * 0.6, fuori = l * sc * 4.5, giu = sc * 3.5;
    punta([bx, ty - ry * 0.45, 0], [bx + l * 2 * q + fuori * 0.3, ty - ry - 5 * q, 0], [bx + l * 5 * q + fuori, ty - ry - 9 * q + giu, -1 - sc * 3], w, z.pelle, { punta: 1.5, trama: 0.2 });
    if (davanti) punta([bx + l, ty - ry * 0.5, 2], [bx + l * 2 * q + fuori * 0.3, ty - ry - 3 * q, 2], [bx + l * 4.4 * q + fuori, ty - ry - 6.5 * q + giu, 1 - sc * 3], w * 0.53, s === "fennir" ? rosa : z.pelle2, { punta: 1.5, bordo: false });
    return [bx + l * (w + 0.5), ty - ry - 1, 0];
  }
  if (s === "egitauro") { punta([x, ty + 2, 0], [x + l * 5, ty + 2, -1], [x + l * 9, ty + 6 - sc * 5, -2], 3.4, z.pelle); return [x + l * 5, ty + 6, -1]; }
  if (s === "orco") punta([x, ty + 3, 0], [x + l * 4, ty + 1, -1], [x + l * (4 + dim * 8), ty - 3 - alte * 4 + sc * 2, -3], 3.4, z.pelle);
  else if (s !== "batrace" && s !== "aarakocra") { const [ex, ey] = g.pr([x + l * 0.5, ty + 3, 0], g.testa, 0); ellisse(g.t, ex, ey, 3 * SCALA, 4 * SCALA, z.pelle); }
  return [x + l * 1.5, ty + 7, 0];
}

// Disegna la testa tonda rivestita con il volto; di profilo gli occhi restano un po' verso chi guarda
function volto(g: Figura) {
  const { z, s, p } = g, { ty, rx, ry } = z, an = g.testa - Math.sin(g.testa) * 0.24, px = p.chiusi ? s.visoChiuso : s.viso;
  superficie(g, ty - ry, ty + ry, () => an, (y) => {
    const r = Math.sqrt(Math.max(0.02, 1 - ((y - ty) / ry) ** 2)); return { w: rx * r, d: rx * 0.96 * r, avanti: 0 };
  }, (x, y, davanti) => {
    const c = davanti ? px[Math.round(y) * LARGHEZZA + 40 + Math.round(x)] : 0;
    if (!c) return z.pelle;
    if (c === 1) return 1001;
    const base = c - ((c - 2) % 6), tn = (c - 2) % 6;
    if (base !== z.pelle) return 1000 + c;
    return tn === 1 && Math.abs(x) < rx * 0.6 && y > ty + 1 ? 1000 + c : z.pelle;
  });
}

// Disegna ciò che sporge dal volto: muso, becco, naso a punta
function sporgenze(g: Figura) {
  const { z } = g, { t, s, ty, rx } = z, muso = quanto(z, "muso_dim", 40), k = SCALA, c = Math.cos(g.testa), sn = Math.sin(g.testa), T = (v: V) => g.pr(v, g.testa, 0);
  if (s === "simsui" || s === "fennir") {
    const w = 3.8 + muso * 2.2, h = 3.2 + muso * 2, lato = Math.abs(sn), fuori = rx * 0.72 + (1 + muso * 4) * lato;
    for (const l of LATI) if (g.dep([l * 8, 0, 9], g.testa) > 4) { const [x, y] = T([l * 7.5, ty + 9.3, 9]); ellisse(t, x, y, 4.6 * Math.max(0.55, Math.abs(Math.cos(g.testa + l * 0.7))) * k, 3.4 * k, z.pelle2, { bordo: false }); }
    // Di fronte è un ovale, di profilo si allunga e si assottiglia verso il naso
    const [bx, by] = T([0, ty + 9.4, rx * 0.5]), [mx, my] = T([0, ty + 9 + lato * 0.8, fuori]);
    if (lato > 0.3) arto(t, [bx, by], (h - 0.2) * k, [mx, my], h * 0.78 * k, z.pelle2);
    else ellisse(t, mx, my, w * k, h * k, z.pelle2);
    const nx = mx + sn * h * 0.62 * k, ny = my - (h - 1) * k * (lato > 0.3 ? 0.66 : 1);
    for (const [i, j] of [[-1, 0], [0, 0], [1, 0], [0, 1], [-1, 1]]) pixel(t, nx + i, ny + j, 1);
    if (lato > 0.8) for (let i = 1; i < 5; i++) pixel(t, mx + Math.sign(sn) * (1.5 - i), my + h * 0.3, z.pelle2);
    if (c > 0.3) for (const [i, j] of [[-2, 3], [-1, 4], [0, 3], [1, 4], [2, 3]]) pixel(t, nx + i, ny + j, z.pelle2);
    return;
  }
  if (s === "aarakocra" && z.a.variante !== "volto_umano") {
    const b = tono(z, "becco_colore"), colibri = z.a.variante === "colibri", n = colibri ? 8 + muso * 12 : 5 + muso * 6;
    ciocca(t, T([0, ty + 5, rx * 0.8]), T([0, ty + (colibri ? 6 : 5), rx + n * 0.7]), T([0, ty + (colibri ? 9 : 11) + muso * 5, rx + n]), (colibri ? 2.6 : 3.8 + muso * 2) * k, b);
    const [x, y] = T([0, ty + 6, rx + 1]); pixel(t, x, y, 1); return;
  }
  if (s === "goblin" || (z.a.naso === "a_punta" && !bestiale(s))) {
    const d = quanto(z, "naso_dim"), n = s === "goblin" && z.a.naso === "a_punta" ? 5 + d * 8 : 3 + d * 4;
    ciocca(t, T([0, ty + 3, rx * 0.8]), T([0, ty + 5, rx * 0.9 + n * 0.5]), T([0, ty + 4 + n * 0.75, rx * 0.9 + n * 0.75]), (1.6 + d * 2.2) * k, z.pelle); return;
  }
  if (!bestiale(s) && Math.abs(sn) > 0.35) { const d = quanto(z, "naso_dim"), [x, y] = T([0, ty + 5.6, rx * 0.86 + d * 0.8]); ellisse(t, x, y, (1.4 + d) * k, (1.6 + d) * k, z.pelle); }
}

// Disegna gli occhi sporgenti dei Batraci: prima della cresta quelli dietro, dopo quelli davanti
function occhiRana(g: Figura, davanti: boolean) {
  const { z, p } = g, { t, ty } = z, q = (0.75 + quanto(z, "occhi_dim") * 0.5) * SCALA, perProf = [...LATI].sort((a, b) => g.dep([a * 9, 0, 0], g.testa) - g.dep([b * 9, 0, 0], g.testa));
  for (const l of perProf) {
    if (g.dep([l * 9, 0, 3], g.testa) > 0 !== davanti) continue;
    const [x, y] = g.pr([l * 9, ty - 9, 3], g.testa, 0);
    ellisse(t, x, y, 7 * q, 6.6 * q, z.pelle);
    // Lo sguardo sta a metà tra il davanti e il lato, come nelle rane vere
    const a = Math.sin(g.testa + l * 0.35), vede = Math.cos(g.testa + l * 0.35);
    if (vede < 0.05) continue;
    const ex = x + a * 3.6 * q, w = 4.6 * q * Math.max(0.5, vede);
    if (p.chiusi) { for (let k = -Math.round(w); k <= w; k++) pixel(t, ex + k, y + 2, z.pelle); continue; }
    ellisse(t, ex, y + 0.5, w * 1.09, 4.8 * q, z.bianco + 4, { piatto: true });
    ellisse(t, ex, y + 0.5, w * 0.9, 3.9 * q, iride({ ...z, t: g.t }, l), { bordo: false, scuro: -0.14 });
    if (quanto(z, "opacita", 0) <= 0.6) { const n = Math.round(w * 0.5); for (let k = -n; k <= n; k++) { pixel(t, ex + k, y + 1, 1); if (Math.abs(k) < n) pixel(t, ex + k, y, 1); } pixel(t, ex - n, y - 2, z.bianco + 5); pixel(t, ex - n + 1, y - 2, z.bianco + 5); }
  }
}

// Disegna la barba: attaccata al mento, con le ciocche che pendono in avanti
function barba(g: Figura) {
  const { z } = g, { t, ty, rx, ry } = z, b = String(z.a.barba ?? "nessuna");
  if (z.donna || b === "nessuna" || bestiale(z.s) || z.s === "elfo" || z.s === "goblin" || z.s === "yuanti") return;
  const tinta = z.a.barba_colore && z.a.barba_colore !== "uguale" ? tono(z, "barba_colore") : z.chioma, L = quanto(z, "barba_lunghezza", 35), F = quanto(z, "barba_folta", 60), giu = ty + ry, vede = Math.cos(g.testa) > -0.35;
  const mascella = (x: number, y: number) => y > ty + 10 - Math.max(0, x - 6) * 1.5 && y > ty + 1, folta = b === "curata" || b === "piena" || b === "intrecciata" || b === "doppia_treccia";
  if (folta || b === "incolta" || b === "basette") superficie(g, ty + 1, giu + (folta ? 1 + L * 3 : 0), () => g.testa, (y) => {
    const r = Math.sqrt(Math.max(0.05, 1 - ((y - ty) / (ry + 1 + L * 3)) ** 2)) * (rx + (folta ? F * 0.8 : 0)); return { w: r, d: r * 1.02, avanti: 0 };
  }, (x, y, davanti, a) => {
    const lato = Math.abs(x);
    if (!davanti || Math.cos(a) < 0.12) return -1;
    if (b === "basette") return lato > rx * 0.7 && y < ty + 9 ? tinta : -1;
    if (!mascella(lato, y + (b === "incolta" ? 2 : 0))) return -1;
    if (Math.abs(y - ty - 10) < 0.6 && lato < 3) return 1000 + tinta;
    return b === "incolta" ? (rumore(Math.round(x), Math.round(y)) < 0.25 + F * 0.6 ? 1000 + z.pelle + 1 : -1) : tinta;
  });
  if (!vede) return;
  if (b === "pizzetto") ciuffo(g, [0, giu - 3, rx * 0.75], [0.5, giu + 1 + L * 4, rx * 0.8], [0, giu + 2 + L * 14, rx * 0.7], 1.8 + F * 2, tinta);
  if (b === "piena") for (const l of LATI) for (let i = 3; i >= 0; i--) ciuffo(g, [l * i * 3, ty + 10 - i, rx * 0.7 - i], [l * i * 3, giu, rx * 0.8], [l * i * 1.6, giu + 2 + L * 18 - i * (0.6 + L * 2), rx * 0.7], 2.2 + F * 2, tinta);
  if (b === "intrecciata" || b === "doppia_treccia") for (const d of b === "intrecciata" ? [0] : [-5, 5]) treccia(g, [d, giu + 3, rx * 0.72], 2 + Math.round(L * 5), tinta, 2.4 + F * 1.4);
  if (b === "incolta" || b === "basette" || (b === "pizzetto" && F < 0.5)) return;
  const lungo = b === "baffi_lunghi" ? 8 + L * 5 : 4 + F * 2 + (b === "baffi" ? L * 3 : 1), cala = b === "baffi_lunghi" ? 6 + L * 12 : 2.5;
  for (const l of LATI) if (g.dep([l * lungo, 0, rx * 0.8], g.testa) > 0) ciuffo(g, [l * 0.5, ty + 8.4, rx * 0.97], [l * lungo * 0.8, ty + 7.5, rx * 0.9], [l * lungo, ty + 8 + cala, rx * 0.8], 1.1 + F * 1.2, tinta);
}

// Disegna una treccia che pende da un punto della testa
function treccia(g: Figura, a: V, nodi: number, col: number, r = 3.4) {
  const { z } = g, k = SCALA, v = g.p.vento * 0.25, [x, y] = g.pr(a, g.testa, 0), ind = -Math.sin(g.testa) * g.p.corsa * 0.5;
  for (let i = 0; i < nodi; i++) ellisse(g.t, x + (v + ind) * i, y + i * (r + 0.5) * k, (r - i * 0.12) * k, r * 0.85 * k, col);
  const fx = x + (v + ind) * nodi, fy = y + (nodi * (r + 0.5) - 1) * k;
  poligono(g.t, [[fx - r + 0.5, fy], [fx + r - 0.5, fy], [fx + r - 0.5, fy + 3], [fx - r + 0.5, fy + 3]], z.cuoio);
  ciocca(g.t, [fx, fy + 2], [fx, fy + 5], [fx, fy + 8], r * 0.7 * k, col);
}

// Prepara capelli, creste e cappucci di squame: ogni ciocca sa se sta davanti o dietro la testa
function chioma(g: Figura): Pezzo[] {
  const { z } = g, { t, s, ty, rx, ry, spalla, chioma: h } = z, st = String(z.a.stile), volpe = s === "simsui" || s === "fennir", P: Pezzo[] = [], k = SCALA;
  // Aggiunge una ciocca con la profondità del suo centro
  const metti = (a: V, c: V, b: V, w: number, col = h, o: OpzioniForma & { punta?: number } = {}, extra = 0) => P.push({ d: g.dep([(a[0] + c[0] + b[0]) / 3, 0, (a[2] + c[2] + b[2]) / 3], g.testa) + extra, f: () => ciuffo(g, a, c, b, w, col, o) });
  // Aggiunge una palla di capelli
  const palla = (v: V, w: number, a: number) => P.push({ d: g.dep(v, g.testa), f: () => { const [x, y] = g.pr(v, g.testa, 0); ellisse(t, x, y, w * k, a * k, h); } });
  // Aggiunge la calotta attaccata alla testa, con l'attaccatura che scende verso la nuca
  const calotta = (col: number, fuori: number, fronte: number, lati: number, nuca: number, regola: (x: number, y: number, a: number) => boolean = () => true) => P.push({ d: 0, f: () =>
    superficie(g, ty - ry - fuori, ty + Math.min(ry, nuca + 1), () => g.testa, (y) => {
      const r = Math.sqrt(Math.max(0.03, 1 - ((y - ty + 1) / (ry + fuori)) ** 2)) * (rx + fuori * 0.9); return { w: r, d: r, avanti: 0 };
    }, (x, y, davanti, a) => {
      const c = Math.cos(a), limite = c > 0 ? tra(lati, fronte, Math.min(1, c * 1.5)) : tra(lati, nuca, Math.min(1, -c * 1.8));
      return y - ty < limite && regola(x, y, a) ? col : -1;
    }) });

  if (s === "yuanti" && z.a.cappuccio !== "nessuno") {
    const q = z.a.cappuccio === "stretto" ? 0.72 : 1, c = Math.cos(g.testa), dentro = tono(z, "squame_colore2"), X = (v: number, y: number): Punto => { const n = g.pr([v * q, y, -4], g.testa, 0); return [n[0] + (Math.abs(c) < 0.3 ? Math.sign(v) * 2.5 : 0), n[1]]; };
    P.push({ d: c >= 0 ? -9 : 9, f: () => {
      poligono(t, [X(-9, ty - 13), X(9, ty - 13), X(21, ty - 3), X(23, ty + 5), X(17, ty + 14), X(8, spalla + 6), X(-8, spalla + 6), X(-17, ty + 14), X(-23, ty + 5), X(-21, ty - 3)], z.pelle2);
      if (c > 0.3) for (const l of LATI) poligono(t, [X(l * 11, ty - 6), X(l * 18, ty - 1), X(l * 19.5, ty + 5), X(l * 14, ty + 12), X(l * 8, ty + 14)], dentro, { bordo: false, scuro: 0.15 });
      if (c < -0.3) for (let i = 0; i < 4; i++) linea({ ...z, t }, X(-15 + i, ty - 3 + i * 5), X(15 - i, ty - 3 + i * 5), z.pelle2 + 1);
    } });
  }
  if (s === "yuanti" && st === "calvo") { calotta(z.pelle2, 1.6, -4, 4, 11); return P; }
  if (s === "aarakocra") {
    calotta(z.pelle, 1, -4, 9, 12);
    for (const l of LATI) for (let i = 0; i < 3; i++) metti([l * (rx - 2), ty - 4 + i * 4, 1 - i * 3], [l * (rx + 2), ty + i * 4, -1 - i * 3], [l * (rx + 3 - i), ty + 5 + i * 5, -2 - i * 3], 3, z.pelle, { trama: 0.2 });
    for (let i = -2; i <= 2; i++) metti([i * 5, ty - 2, -rx * 0.8], [i * 5.5, ty + 6, -rx], [i * 5, ty + 15 - Math.abs(i), -rx * 0.8], 3.4, i % 2 ? h : z.pelle, { trama: 0.2 });
  }
  if (st === "nessuno" || st === "calvo") return P;
  if (s === "aarakocra" || s === "batrace") {
    const k0 = 0.5 + quanto(z, "cresta_dim");
    if (s === "batrace") {
      const pinna = st === "pinna", n = pinna ? 3 : 2;
      for (let i = -n; i <= n; i++) metti([0, ty - 9 + (i > 0 ? i : 0), 4 - (i + n) * 2.4], [i * 0.5, ty - 14, 4 - (i + n) * 2.8], [i * (pinna ? 1.6 : 2.4), ty - 11 - (10 - Math.abs(i) * (pinna ? 2 : 3)) * k0, 2 - (i + n) * 3.4], pinna ? 2.8 : 2, h, { punta: pinna ? 4 : 1.9 }, 6);
      return P;
    }
    const n = st === "bassa" ? 5 : 7, alt = ({ alta: 15, ventaglio: 12, all_indietro: 10, bassa: 5 }[st] ?? 12) * k0, sp = st === "all_indietro" ? 12 * k0 : 3;
    for (let i = 0; i < n; i++) {
      const q = (i / (n - 1)) * 2 - 1, ap = st === "ventaglio" ? 20 : st === "alta" ? 9 : 13, av = 5 - i * 2.2;
      metti([q * 7, ty - ry + 5 + Math.abs(q) * 3, av], [q * ap * 0.7, ty - ry - alt * 0.5, av - 2], [q * ap, ty - ry - alt * (1 - Math.abs(q) * 0.45) + 2, av - sp - i], 3.6, i % 2 ? h : z.pelle, { punta: 2.6 }, 8);
    }
    return P;
  }

  const rasati = st === "rasati", lati = st === "rasati_ai_lati", cresta = st === "cresta", corto = rasati || lati || cresta, T = TAGLI[st] ?? TAGLI.corti;
  if (!volpe) calotta(h, corto ? 0.6 : 1.9, -5, corto ? 1 : 3, corto ? 7 : 12, cresta ? (x, y) => rumore(Math.round(x), Math.round(y)) > 0.45 : undefined);
  else if (st !== "corti") calotta(h, 0.8, -8, -5, 4);
  if (rasati || z.a.testa === "cappuccio") return P; // sotto il cappuccio si vede solo l'attaccatura
  if (cresta) {
    for (let i = 6; i >= 0; i--) { const q = i / 6, v = 9 - q * 22; metti([0, ty - ry + 3 + Math.max(0, q - 0.6) * 14, v], [-1, ty - ry - 6 + q * 3, v - 1], [q * 3 - 2, ty - ry - 11 + Math.abs(q - 0.35) * 14, v - 5], 4, h, {}, 7); }
    return P;
  }
  if (lati) { for (let i = 3; i >= 0; i--) metti([4 - i, ty - ry + 1, 4 - i * 4], [-5 - i * 3, ty - ry - 5 + i, 5 - i * 4], [-10 - i * 1.4, ty - 5 + i * 1.5, 6 - i * 4], 4.6, h, {}, 6); return P; }

  // Capelli lunghi: una cortina di ciocche che gira attorno alla nuca
  const cortina = (n: number, da: number, fondo: number, w: number, apre: number, punta: number) => {
    for (let i = 0; i < n; i++) {
      const a = tra(da, TAU - da, i / (n - 1)), sx = Math.sin(a), cz = Math.cos(a);
      metti([sx * rx * 0.75, ty - 5, cz * rx * 0.75], [sx * (rx + apre), ty + 7, cz * (rx + apre * 0.6)], [sx * (rx * 0.78 + apre * 0.6), fondo - (i % 2) * 2, cz * (rx * 0.8)], w, h, { scuro: 0.08, punta });
    }
  };
  if (st === "lunghi" && !volpe) cortina(11, 1.35, spalla + (z.donna ? 15 : 8), 4.8, 3, 2.4);
  if (st === "lunghi" && volpe) cortina(7, 1.5, ty + 17, 3.8, 2, 2);
  if (st === "lisci") cortina(11, 1.45, spalla + 20, 4.6, 1, 4);
  if (st === "caschetto") cortina(9, 1.3, ty + 13, 4.8, 2.6, 5);
  if (st === "corti" || st === "spettinati" || st === "ciuffo_laterale" || st === "doppio_chignon") cortina(volpe ? 5 : 7, 1.7, ty + (volpe ? 7 : 11), 4, 2, 1.9);
  if (st === "trecce_sottili") for (let i = 0; i < 9; i++) { const a = tra(1.3, TAU - 1.3, i / 8), v: V = [Math.sin(a) * rx * 0.95, ty + 2, Math.cos(a) * rx * 0.95]; P.push({ d: g.dep(v, g.testa), f: () => { const [x, y] = g.pr(v, g.testa, 0); for (let j = 0; j < 9; j++) ellisse(t, x + g.p.vento * j * 0.16, y + j * 3 * k, 1.8 * k, 2 * k, h); } }); }
  if (st === "ricci") for (let i = 0; i < 26; i++) {
    const q = i / 25, y = ty - ry - 0.5 + q * 25, a = i * 2.4, r = Math.sqrt(Math.max(0.1, 1 - ((y - ty) / (ry + 8)) ** 2)) * (rx + 1), v: V = [Math.sin(a) * r, y, Math.cos(a) * r];
    if (v[2] > rx * 0.35 && y > ty - 6) continue;
    palla(v, 4.8, 4.4);
  }
  if (st === "raccolti") { palla([0, ty - ry - 2, -7], 5.8, 5.2); metti([0, ty - ry - 3, -8], [5, ty - ry - 6, -14], [6, ty - ry + 8, -15], 3.4); }
  if (st === "coda_alta") for (const d of [0, 3, 6]) metti([0, ty - ry + 1, -7], [4 - d * 0.5, ty - ry - 9 + d, -rx - 7 + d], [5 - d, ty + 13 - d, -rx - 4 + d * 0.4], 4.4);
  if (st === "coda_bassa") for (const d of [0, 3]) metti([0, ty + 5, -rx * 0.85], [4 - d, ty + 10, -rx - 4], [4 - d, spalla + 18 - d, -rx], 4.4);
  if (st === "doppio_chignon") for (const l of LATI) palla([l * 10, ty - ry, -2], 5.6, 5.4);
  if (st === "treccia") { const v: V = [rx * 0.72, ty + 9, -rx * 0.45]; P.push({ d: g.dep(v, g.testa) + 2, f: () => treccia(g, v, 6, h) }); }
  if (st === "doppia_treccia") for (const l of LATI) { const v: V = [l * (rx - 1), ty + 7, -1]; P.push({ d: g.dep(v, g.testa) + 1, f: () => treccia(g, v, 6, h, 3.1) }); }
  if (st === "corona_di_trecce") for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; palla([Math.sin(a) * (rx + 0.5), ty - 7 - Math.cos(a) * 2, Math.cos(a) * (rx + 0.5)], 3.3, 3); }

  // Ciocche davanti alle orecchie e frangia sulla fronte
  if (!volpe && T.lati) for (const l of LATI) metti([l * (rx - 4), ty - 9, 3], [l * (rx + 3), ty - 1, 1], [l * (rx - 0.5), ty + T.lati * (st === "lunghi" || st === "lisci" ? 0.9 : 1), -1], T.spessore ?? 3.4, h, { punta: st === "caschetto" || st === "lisci" ? 5 : 1.9 });
  if (st === "spettinati") for (const [x, y, dx, dy, v] of [[-10, -5, -8, -3, 0], [10, -5, 9, -3, 0], [-8, -10, -8, -7, 2], [8, -10, 9, -6, 2], [-3, -12, -5, -8, 3], [4, -12, 4, -8, 3], [0, -10, 0, -6, -8], [-7, -5, -5, -4, -10], [7, -5, 5, -4, -10]]) {
    const giu = volpe ? 2 : 0; metti([x * 0.8, ty + y + giu, v], [x + dx * 0.4, ty + y + dy + giu, v * 1.2], [x + dx, ty + y + dy * 0.8 + giu, v * 1.6], volpe ? 3.4 : 4.6);
  }
  const F = (x: number, y: number) => sullaTesta(z, x, y, 1.1), cima: V = [0, ty - ry + 1, 2];
  if (T.frangia === "indietro") { for (const l of LATI) for (let i = 2; i >= 0; i--) metti([l * 0.5, ty - ry + 0.5, 6], F(l * (5 + i * 2.5), ty - ry + 2), F(l * (4 + i * 3.6), ty - 5 + i * 1.6), 3.4); }
  else if (T.frangia === "laterale") { for (let i = 4; i >= 0; i--) metti([7 - i * 0.6, ty - ry + 1, 4], F(1 - i * 3, ty - ry + 1), F(-1 - i * 2.8, ty - 3 + i * 1.2), 3.9); metti([6, ty - ry + 1, 4], F(11, ty - ry + 4), F(12, ty - 2), 3.6); }
  else if (T.frangia === "dritta") { for (let i = -3; i <= 3; i++) metti([i * 2.2, ty - ry + 1, 4], F(i * 3.6, ty - ry + 3), F(i * 3.7, ty - 1.5), 3, h, { punta: 6 }); }
  else for (const [i, [x, y]] of (T.frangia === "corta" ? [[-9, -4], [-5, -5], [0, -6], [5, -5], [9, -4]] : [[-11, 1], [-7, -2], [-2, -3], [3, -4], [8, -2], [11, 1]]).entries()) metti([x * 0.45 + 1, cima[1], cima[2]], F(x * 1.05, ty - ry + 3), F(x - (i % 2), ty + y - (volpe ? 1 : 0)), 3.9);
  return P;
}

// Prepara le corna: a spirale girano di lato, le altre salgono
function corna(g: Figura): Pezzo[] {
  const { z } = g, { t, ty, rx, ry } = z, m = z.a.corna;
  if (!m || m === "nessuna") return [];
  const osso = tono(z, "corna_colore"), q = 0.55 + quanto(z, "corna_dim", 60) * 0.65;
  return LATI.map((l) => {
    const x = l * 6, y = ty - ry + 2, T = (v: V) => g.pr(v, g.testa, 0);
    return { d: g.dep([l * 12, 0, 0], g.testa) + 3, f: () => {
      if (m === "dritte") ciocca(t, T([x, y, 2]), T([x + l * 2 * q, y - 9 * q, 0]), T([x + l * 7 * q, y - 17 * q, -4]), 3.8 * SCALA, osso);
      else if (m === "corte") ciocca(t, T([x, y, 2]), T([x + l * 2, y - 4 * q, 1]), T([x + l * 4 * q, y - 9 * q, 0]), 3.4 * SCALA, osso);
      else if (m === "curve") ciocca(t, T([x, y, 3]), T([x + l * 8 * q, y - 18 * q, -5]), T([x + l * 16 * q, y + 1, -12]), 4.2 * SCALA, osso);
      else {
        const ox = l * (rx + 1), oy = ty - (z.s === "fennir" ? 1 : 4);
        for (let i = 0; i <= 15; i++) { const an = -2.2 + i * 0.36, r = (8.5 - i * 0.36) * q, w = (3.6 - i * 0.14) * q * SCALA, [ex, ey] = T([ox + l * Math.cos(an) * r * 0.75, oy + Math.sin(an) * r, -Math.cos(an) * r * 0.75]); ellisse(t, ex, ey, w, w, osso, { bordo: i % 2 === 0 }); }
      }
    } };
  });
}

// Disegna bandana, cappuccio o cappello
function copricapo(g: Figura) {
  const { z } = g, { t, ty, rx, ry, spalla } = z, m = z.a.testa, k = SCALA;
  if (!m || m === "nessuno") return;
  const c = tono(z, "testa_colore");
  if (m === "bandana") {
    // Ai Batraci copre tutta la testa fino agli occhi, che le stanno sopra; agli altri cinge la fronte
    const rana = z.s === "batrace", y = rana ? ty - 2 : ty - 5, tondo = (r: number) => ({ w: r, d: r, avanti: 0 });
    if (rana) superficie(g, ty - ry - 1, y, () => g.testa, (v) => tondo((rx + 1.2) * Math.sqrt(Math.max(0.05, 1 - ((v - ty) / (ry + 1.2)) ** 2))), () => c);
    superficie(g, y - (rana ? 2 : 4), y + 1, () => g.testa, () => tondo(rx + 1.6), (_x, v) => (rana && v < y - 0.6 ? 1000 + c + 4 : c));
    if (Math.cos(g.testa) < 0.8) for (const d of [0, 3]) ciuffo(g, [0, y - 1, -rx], [3 + d, y + d, -rx - 4], [5 - d, y + 10 + d, -rx - 4], 3, c);
  } else if (m === "cappuccio") {
    superficie(g, ty - ry - 5, spalla + 3, () => g.testa, (y) => { const n = (y - ty + 1) / (ry + 5), r = (rx + 4.5) * Math.sqrt(Math.max(0.12, 1 - Math.min(0.9, n * n))); return { w: r, d: r, avanti: -1 }; },
      (_, y, davanti, a) => (davanti && (Math.atan2(Math.sin(a), Math.cos(a)) / 1.08) ** 2 + ((y - ty - 3) / (ry - 1.5)) ** 2 < 1 ? -1 : c));
  } else {
    const [x, y] = g.pr([0, ty - ry, 0], g.testa, 0);
    ellisse(t, x, y + k, (rx - 2) * k, 8 * k, c, { trama: 0.25 }, (_, j) => j < y + 5 * k);
    ellisse(t, x, y + 5 * k, (rx + 9) * k, 4.6 * k, c, { trama: 0.3 });
    linea({ ...z, t }, [x - (rx - 4) * k, y + 2 * k], [x + (rx - 4) * k, y + 2 * k], z.cuoio + 2, 2);
  }
}

// ── Composizione ──────────────────────────────────────────────

export type Modello = { s: Strati; righe: Righe };

// Prepara una volta sola ciò che non cambia da un fotogramma all'altro
export function creaModello(specie: Specie, aspetto: Aspetto): Modello {
  const s = stratiFigura(specie, aspetto);
  return { s, righe: righeBusto(s) };
}

// Disegna la figura girata dell'angolo dato: 0 guarda chi gioca, un quarto di giro guarda a destra
export function disegnaCorpo(m: Modello, ang: number, p: Posa): Tela {
  const base = m.s.z, t: Tela = { w: TELA_W, h: TELA_H, px: new Uint8Array(TELA_W * TELA_H), colori: base.t.colori, rampe: base.t.rampe }, z: Scena = { ...base, t }, { anca, spalla, piedi, ty, rx } = z;
  const salto = p.corsa * 0.75 * -Math.cos(p.fase * 2 * TAU) - p.corsa * 0.6;
  const g: Figura = {
    z, t, s: m.s, p, ang, testa: ang + p.sguardo,
    su: (y) => (y > anca + 3 ? 0 : salto + Math.max(0, Math.min(1, (anca - y) / (anca - spalla))) * p.respiro * 0.9),
    pr: (v, a = ang, inclina = INCLINATA) => {
      const c = Math.cos(a), s = Math.sin(a), testa = inclina === 0;
      const cx = CX + (testa ? chinata(g, ty) * Math.sin(ang) * SCALA : 0), su = testa ? g.su(spalla) : 0;
      return [cx + (v[0] * c + v[2] * s) * SCALA, TERRA + (v[1] - piedi - su + (-v[0] * s + v[2] * c) * inclina) * SCALA];
    },
    dep: (v, a = ang) => -v[0] * Math.sin(a) + v[2] * Math.cos(a),
  };
  const cos = Math.cos(ang), sin = Math.sin(ang), voltato = cos < -0.05;
  const schiena = () => { if (z.s === "simsui" || z.s === "fennir") coda(g); if (z.s === "ipopul") arcoEFaretra(g); };
  const capelli = [...chioma(g), ...corna(g)], orecchini: V[] = [], perProfondita = (a: Pezzo, b: Pezzo) => a.d - b.d;

  if (!voltato) schiena();
  const lontano: Lato = sin > 0 ? 1 : -1, vicino = -lontano as Lato, profilo = Math.abs(sin) > 0.3;
  if (!voltato) for (const c of capelli.filter((x) => x.d < -4).sort(perProfondita)) c.f();
  if (profilo) { braccio(g, lontano); segniBraccio(g, lontano); }
  const ordine = (l: Lato) => g.dep([l * z.la * 0.5, 0, piede(p, piedi - anca, l).avanti * 0.4]);
  for (const l of [...LATI].sort((a, b) => ordine(a) - ordine(b))) segniGamba(g, gamba(g, l));
  busto(g, m.righe);
  if (!profilo) { braccio(g, lontano); segniBraccio(g, lontano); }
  braccio(g, vicino); segniBraccio(g, vicino);
  if (voltato) { gioielliBusto(g); schiena(); }

  // Testa: prima ciò che sta dietro, poi il volto, poi ciò che sta davanti
  {
    const a = g.pr([0, spalla - 5, 0], g.testa, 0), b = g.pr([0, spalla, 0], g.testa, 0);
    arto(t, a, 4 * SCALA, b, (4.6 + quanto(z, "muscoli") * 1.2) * SCALA, z.pelle);
    const [cxTesta] = a, prima = capelli.filter((x) => x.d < 0 && (voltato || x.d >= -4)).sort(perProfondita), dopo = capelli.filter((x) => x.d >= 0).sort(perProfondita);
    const dietro = Math.cos(g.testa) < -0.15, vicine = (l: Lato) => g.dep([l * rx, 0, 0], g.testa) > rx * 0.3, alte = z.s === "simsui" || z.s === "fennir" || (["umano", "nano", "yuanti", "ipopul"].includes(z.s) && ["lunghi", "lisci", "caschetto", "ricci"].includes(String(z.a.stile)));
    for (const c of prima) c.f();
    if (dietro) sporgenze(g);
    for (const l of LATI) if (!vicine(l)) orecchini[l < 0 ? 0 : 1] = orecchio(g, l);
    spostata(g, cxTesta, () => volto(g));
    if (z.s === "batrace") { ellissePancia(g); spostata(g, cxTesta, () => copricapo(g)); occhiRana(g, false); }
    if (!dietro) sporgenze(g);
    spostata(g, cxTesta, () => barba(g));
    if (alte) for (const l of LATI) if (vicine(l)) orecchini[l < 0 ? 0 : 1] = orecchio(g, l);
    for (const c of dopo) c.d === 0 ? spostata(g, cxTesta, c.f) : c.f();
    if (z.s === "batrace") occhiRana(g, true);
    if (!alte) for (const l of LATI) if (vicine(l)) orecchini[l < 0 ? 0 : 1] = orecchio(g, l);
    if (z.s === "elfo" && z.a.testa !== "cappuccio") for (const l of LATI) if (!vicine(l) && !dietro && g.dep([l * rx, 0, 0], g.testa) > -4) orecchio(g, l);
    if (z.s !== "batrace") spostata(g, cxTesta, () => copricapo(g));
    if (!voltato) gioielliBusto(g);
    gioielliTesta(g, orecchini);
  }

  const zm: Scena = { ...z, cx: CX, ty: Math.round(g.pr([0, ty, 0], ang, 0)[1]), rx: rx * SCALA, ry: z.ry * SCALA, piedi: TERRA, anca: TERRA + (anca - piedi) * SCALA, ls: z.ls * SCALA };
  disegnaMotivo(zm);
  coloraChioma(zm);
  contorno(t);
  return t;
}

// Sposta di lato ciò che disegna la funzione, per seguire la testa quando il corpo si china
function spostata(g: Figura, cx: number, disegna: () => void) {
  const dx = Math.round(cx - CX);
  if (!dx) { disegna(); return; }
  const vero = g.t.px, foglio = new Uint8Array(vero.length);
  g.t.px = foglio; disegna(); g.t.px = vero;
  for (let y = 0; y < TELA_H; y++) for (let x = Math.max(0, dx); x < Math.min(TELA_W, TELA_W + dx); x++) { const c = foglio[y * TELA_W + x - dx]; if (c) vero[y * TELA_W + x] = c; }
}

// Schiarisce la gola dei Batraci, visibile solo sul davanti
function ellissePancia(g: Figura) {
  const { z } = g;
  if (Math.cos(g.testa) < 0) return;
  const [x, y] = g.pr([0, z.ty + 10, z.rx * 0.45], g.testa, 0);
  ellisse(g.t, x, y, 11 * SCALA * Math.max(0.45, Math.cos(g.testa)), 3.6 * SCALA, z.pelle2, { bordo: false });
}

// Disegna orecchini e diadema del segno: il diadema gira attorno alla testa e ha una pietra anche dietro
function gioielliTesta(g: Figura, orecchini: V[]) {
  const { z } = g, { t, ty, rx } = z, tipo = z.a.accessorio, m = tono(z, "metallo");
  if (tipo === "orecchino" || tipo === "due_orecchini") for (const l of tipo === "orecchino" ? ([1] as Lato[]) : LATI) {
    const v = orecchini[l < 0 ? 0 : 1];
    if (!v || g.dep([l * rx, 0, 0], g.testa) < -4) continue;
    const [x, y] = g.pr(v, g.testa, 0); gioiello(z, "orecchino_grande", x + l * Math.cos(g.testa), y + 2);
  }
  if (tipo !== "diadema") return;
  const y0 = z.a.testa === "bandana" ? ty - 9 : ty - 5, r = rx * Math.sqrt(1 - ((y0 - ty) / z.ry) ** 2) + (z.s === "batrace" ? 1.2 : 2.4);
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * TAU, v: V = [Math.sin(a) * r, y0, Math.cos(a) * r];
    if (g.dep(v, g.testa) < 0) continue;
    const [x, y] = g.pr(v, g.testa, 0); pixel(t, x, y, m + 4); pixel(t, x, y + 1, m + 2);
  }
  for (const [d, nome] of [[r, "gemma_grande"], [-r, "gemma"]] as [number, string][]) if (g.dep([0, 0, d], g.testa) > 2) { const [x, y] = g.pr([0, y0, d], g.testa, 0); gioiello(z, nome, x, y); }
}
