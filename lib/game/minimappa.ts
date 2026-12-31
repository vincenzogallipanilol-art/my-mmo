// ─────────────────────────────────────────────────────────────
// MINIMAPPA — disegna dall'alto il terreno attorno all'eroe, a tessere calcolate una alla volta
// Le posizioni sono in caselle; il Nord è sempre in alto, come nel mondo
// ─────────────────────────────────────────────────────────────

import * as rilievo from "./rilievo";

const { BASSO, BIOMI, profondita, quota, sfuma } = rilievo;
// Le strade arrivano con il nuovo rilievo del mondo: finché la funzione non c'è, non si disegnano
const nellaStrada = (rilievo as { nellaStrada?: (x: number, y: number) => number }).nellaStrada;

export const LATO_VISTO = 200;  // caselle mostrate da un bordo all'altro
const GRANA = 2;                // caselle per ogni punto disegnato
const PUNTI = 24;               // punti per lato di una tessera
const TESSERA = GRANA * PUNTI;  // caselle per lato di una tessera
const MAX_TESSERE = 120;        // oltre, si buttano le più vecchie

// Colore medio di ogni bioma, nello stesso ordine del rilievo (0 è il mare)
const COLORI = [
  [198, 187, 146], [178, 86, 56], [170, 159, 134], [143, 126, 62], [76, 116, 59], [95, 142, 58], [73, 126, 68],
  [51, 111, 54], [52, 103, 66], [73, 108, 75], [122, 119, 88], [215, 228, 236], [66, 92, 58], [157, 95, 56],
];
const PROFONDA = [38, 78, 112], BASSA = [92, 152, 172], CIMA = [196, 192, 184], STRADA = [205, 178, 128];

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
      const h = quota(x, y), luce = 1 + Math.max(-0.35, Math.min(0.35, (h - quota(x - 10, y - 10)) * 4));
      c = mescola(c, CIMA, Math.max(0, h - 0.35)).map((v) => v * luce);
      if (nellaStrada && nellaStrada(x, y) > 0) c = STRADA;
    }
    const n = (j * PUNTI + i) * 4;
    img.data[n] = c[0]; img.data[n + 1] = c[1]; img.data[n + 2] = c[2]; img.data[n + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return tela;
}

// Prepara la minimappa su una tela; la funzione restituita la ridisegna attorno a un punto, solo se serve
export function creaMinimappa(tela: HTMLCanvasElement): (x: number, y: number) => void {
  const ctx = tela.getContext("2d")!, tessere = new Map<string, HTMLCanvasElement>();
  let ultimoX = NaN, ultimoY = NaN, completa = false, versione = rilievo.statoPonti.versione;

  return (x, y) => {
    if (versione !== rilievo.statoPonti.versione) { versione = rilievo.statoPonti.versione; tessere.clear(); completa = false; }
    if (completa && Math.abs(x - ultimoX) < 0.5 && Math.abs(y - ultimoY) < 0.5) return;
    ultimoX = x; ultimoY = y; completa = true;
    const S = tela.width, k = S / LATO_VISTO, x0 = x - LATO_VISTO / 2, y0 = y - LATO_VISTO / 2, lato = Math.ceil(TESSERA * k) + 1;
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
