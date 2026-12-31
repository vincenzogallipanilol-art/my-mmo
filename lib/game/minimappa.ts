// ─────────────────────────────────────────────────────────────
// MINIMAPPA — disegna dall'alto il terreno attorno all'eroe, a tessere calcolate una alla volta
// Le posizioni sono in caselle; il Nord è sempre in alto, come nel mondo
// ─────────────────────────────────────────────────────────────

import { altezza, innevato, montagna } from "./altezze";
import { ALTO, LARGO, esplora, sotterraneo, statoSotto, type Sotterraneo } from "./sotterraneo";
import { BASSO, BIOMI, nellaStrada, profondita, sfuma, statoPonti } from "./rilievo";

export const LATI_VISTI = [120, 200, 360]; // caselle mostrate da un bordo all'altro a ogni ingrandimento
const LATI_SOTTO = [36, 56, 84]; // lo stesso dentro una galleria
const GRANA = 2;                // caselle per ogni punto disegnato
const PUNTI = 24;               // punti per lato di una tessera
const TESSERA = GRANA * PUNTI;  // caselle per lato di una tessera
const MAX_TESSERE = 200;        // oltre, si buttano le più vecchie

// Caselle mostrate a un certo ingrandimento, in superficie o sotto terra
export function latoVisto(ingrandimento: number): number {
  return (sotterraneo() ? LATI_SOTTO : LATI_VISTI)[ingrandimento];
}

// Colore medio di ogni bioma, nello stesso ordine del rilievo (0 è il mare)
const COLORI = [
  [198, 187, 146], [178, 86, 56], [170, 159, 134], [143, 126, 62], [76, 116, 59], [95, 142, 58], [73, 126, 68],
  [51, 111, 54], [52, 103, 66], [73, 108, 75], [122, 119, 88], [215, 228, 236], [66, 92, 58], [157, 95, 56],
];
const PROFONDA = [38, 78, 112], BASSA = [92, 152, 172], STRADA = [205, 178, 128];

// Colori delle montagne secondo l'altezza, in caselle: pendio, roccia, roccia alta
const QUOTE: [number, number[]][] = [[2, [0, 0, 0]], [6, [148, 132, 92]], [11, [150, 118, 88]], [16, [128, 116, 112]], [24, [170, 164, 162]]];
const BIANCO = [240, 246, 250];

// Colore del suolo a una certa altezza: in basso resta quello del territorio, salendo diventa terra e poi pietra
function coloreQuota(base: number[], h: number): number[] {
  if (h <= QUOTE[0][0]) return base;
  for (let i = 1; i < QUOTE.length; i++) {
    const [h0, c0] = QUOTE[i - 1], [h1, c1] = QUOTE[i];
    if (h < h1) return mescola(i === 1 ? base : c0, c1, (h - h0) / (h1 - h0));
  }
  return QUOTE[QUOTE.length - 1][1];
}

// Mescola due colori: k 0 dà il primo, 1 il secondo
function mescola(a: number[], b: number[], k: number): number[] {
  return a.map((v, i) => v + (b[i] - v) * k);
}

// Calcola una tessera di terreno: acqua, colori dei biomi e rilievi con la luce da nord-ovest
function creaTessera(colonna: number, riga: number): HTMLCanvasElement {
  const tela = document.createElement("canvas");
  tela.width = tela.height = PUNTI;
  const ctx = tela.getContext("2d")!, img = ctx.createImageData(PUNTI, PUNTI), pesi = new Float32Array(BIOMI);
  for (let j = 0; j < PUNTI; j++) for (let i = 0; i < PUNTI; i++) {
    const x = colonna * TESSERA + (i + 0.5) * GRANA, y = riga * TESSERA + (j + 0.5) * GRANA, acqua = profondita(x, y);
    let c: number[];
    if (acqua > 0) c = acqua > BASSO ? PROFONDA : BASSA;
    else {
      sfuma(x, y, pesi);
      c = [0, 0, 0];
      for (let b = 1; b < BIOMI; b++) if (pesi[b]) for (let k = 0; k < 3; k++) c[k] += COLORI[b][k] * pesi[b];
      const h = altezza(x, y), luce = 1 + Math.max(-0.5, Math.min(0.45, (h - altezza(x - 2, y - 2)) * 0.26));
      c = mescola(coloreQuota(c, h * 0.5 + montagna(x, y) * 0.9), BIANCO, innevato(x, y, pesi) * 0.9).map((v) => v * luce);
      if (nellaStrada(x, y) > 0) c = STRADA;
    }
    const n = (j * PUNTI + i) * 4;
    img.data[n] = c[0]; img.data[n + 1] = c[1]; img.data[n + 2] = c[2]; img.data[n + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return tela;
}

// Disegna la pianta della galleria: solo le parti già viste
function disegnaPianta(ctx: CanvasRenderingContext2D, s: Sotterraneo, x0: number, y0: number, k: number) {
  ctx.fillStyle = "#0B0B12";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let r = 0; r < ALTO; r++) for (let c = 0; c < LARGO; c++) {
    const i = r * LARGO + c;
    if (!s.esplorate[i]) continue;
    ctx.fillStyle = s.suolo[i] ? "#9A8A70" : "#33313C";
    ctx.fillRect(Math.floor((s.c0 + c - x0) * k), Math.floor((s.r0 + r - y0) * k), Math.ceil(k) + 1, Math.ceil(k) + 1);
  }
}

// Prepara la minimappa su una tela; la funzione restituita la ridisegna attorno a un punto, solo se serve; "lato" sono le caselle da mostrare
export function creaMinimappa(tela: HTMLCanvasElement): (x: number, y: number, lato: number) => void {
  const ctx = tela.getContext("2d")!, tessere = new Map<string, HTMLCanvasElement>();
  let ultimoX = NaN, ultimoY = NaN, ultimoLato = 0, completa = false, versione = statoPonti.versione, sotto = statoSotto.versione;

  return (x, y, LATO_VISTO) => {
    if (versione !== statoPonti.versione) { versione = statoPonti.versione; tessere.clear(); completa = false; }
    if (sotto !== statoSotto.versione) { sotto = statoSotto.versione; completa = false; }
    const galleria = sotterraneo();
    if (galleria && esplora(galleria, x, y)) completa = false;
    if (completa && LATO_VISTO === ultimoLato && Math.abs(x - ultimoX) < 0.5 && Math.abs(y - ultimoY) < 0.5) return;
    ultimoX = x; ultimoY = y; ultimoLato = LATO_VISTO; completa = true;
    const S = tela.width, k = S / LATO_VISTO, x0 = x - LATO_VISTO / 2, y0 = y - LATO_VISTO / 2, lato = Math.ceil(TESSERA * k) + 1;
    if (galleria) return disegnaPianta(ctx, galleria, x0, y0, k);
    const mancanti: [number, number, number][] = [];
    ctx.clearRect(0, 0, S, S);
    for (let r = Math.floor(y0 / TESSERA); r * TESSERA < y0 + LATO_VISTO; r++) for (let c = Math.floor(x0 / TESSERA); c * TESSERA < x0 + LATO_VISTO; c++) {
      const t = tessere.get(c + "," + r);
      if (t) ctx.drawImage(t, Math.floor((c * TESSERA - x0) * k), Math.floor((r * TESSERA - y0) * k), lato, lato);
      else mancanti.push([Math.hypot((c + 0.5) * TESSERA - x, (r + 0.5) * TESSERA - y), c, r]);
    }
    if (mancanti.length === 0) return;
    // Una sola tessera per volta, dalla più vicina: il gioco resta fluido
    const [, c, r] = mancanti.sort((a, b) => a[0] - b[0])[0];
    tessere.set(c + "," + r, creaTessera(c, r));
    if (tessere.size > MAX_TESSERE) tessere.delete(tessere.keys().next().value!);
    completa = false;
  };
}
