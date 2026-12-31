// ─────────────────────────────────────────────────────────────
// CAMPO — disegna in pixel art lo sfondo della battaglia: il bioma in cui ci si trova oppure l'arena
// Usa gli stessi colori, alberi e piante del mondo percorribile
// ─────────────────────────────────────────────────────────────

import { figura } from "./figure";
import { coloriGrotta } from "./grotte";
import { sotterraneo } from "./sotterraneo";
import { NATURA } from "./mondo";
import { TAVOLOZZA, caso, colore, grana, macchie, tono, toni, vuota, type Figura, type Rampa } from "./natura";
import { inPng, nuovaTela } from "./pixel";
import { BIOMI, UNITA, sfuma } from "./rilievo";
import { COLORI } from "./terreno";

export const ARENA = -1;        // sfondo dell'arena al posto di un bioma
export const GROTTA = -2;       // sfondo di una galleria: vale quella in cui ci si trova
const ORIZZONTE = 0.4;          // altezza a cui finisce il cielo

// Dove poggiano i piedi dei due avversari, in parti della scena
export const POSTI = { nemico: { x: 0.73, y: 0.56 }, giocatore: { x: 0.26, y: 0.93 } };

// Cielo di ogni bioma, dall'alto verso l'orizzonte
const CIELI: { [b: number]: string } = {
  1: "4a2a3e 7a3f44 a85e4c d08a5c ecb878", 2: "3c4460 5c6480 868ca0 b0b0b4 d4ccc0", 3: "4a3a50 7c5458 b07c5c d8a868 f0d088",
  7: "16302e 24483e 3c6650 5c8464 84a47c", 9: "1e2c40 32485a 4c6872 70888a 98a8a0", 10: "34405a 505e78 747f94 9ca2ac c4c2bc",
  11: "3a5276 5c7a9c 86a4be b2cad8 dceaee", 12: "1c2a2c 2e4040 48584e 66745e 889074", 13: "4a2a3e 7a3f44 a85e4c d08a5c ecb878",
};
const CIELO = "20304e 365070 54768e 7e9ea6 b0c2b4";

// Mescola due colori già pronti: "q" 0 dà il primo, 1 il secondo
function sfumaColore(a: number, b: number, q: number): number {
  let c = 0xff000000;
  for (const s of [0, 8, 16]) c |= Math.round(((a >> s) & 255) * (1 - q) + ((b >> s) & 255) * q) << s;
  return c >>> 0;
}

// Copia una figura sullo sfondo con i piedi nel punto dato; "nebbia" la avvicina al colore dell'aria
function posa(f: Figura, g: Figura, x: number, y: number, nebbia = 0, aria = 0) {
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
    const c = g.px[j * g.w + i], px = x - g.ax + i, py = y - g.ay + j;
    if (!c || px < 0 || py < 0 || px >= f.w || py >= f.h) continue;
    const alfa = c >>> 24, k = py * f.w + px, pieno = alfa < 255 ? sfumaColore(f.px[k], c, alfa / 255) : c;
    f.px[k] = nebbia ? sfumaColore(pieno, aria, nebbia) : pieno;
  }
}

// Disegna il cielo a fasce che si fondono punto per punto
function cielo(f: Figura, fino: number, r: Rampa) {
  for (let y = 0; y < fino; y++) for (let x = 0; x < f.w; x++) {
    const nuvola = Math.max(0, macchie(x, y * 3.2, 46, 31) - 0.56) * 2.6 * (1 - y / fino);
    const k = Math.min(r.length - 1, (y / fino) * (r.length - 1) + nuvola + (((x + y) % 2) - 0.5) * 0.5);
    f.px[y * f.w + x] = r[Math.max(0, Math.round(k))];
  }
}

// Disegna una fila di alture lontane
function alture(f: Figura, base: number, alte: number, passo: number, col: number, seme: number) {
  for (let x = 0; x < f.w; x++) {
    const h = alte * (0.25 + macchie(x, 0, passo, seme) * 0.6 + macchie(x, 0, passo / 5, seme + 1) * 0.15);
    for (let y = Math.max(0, Math.round(base - h)); y < base; y++) f.px[y * f.w + x] = col;
  }
}

// Disegna il suolo: le macchie si allargano verso chi guarda e chi combatte sta su uno spiazzo
function suolo(f: Figura, da: number, erba: Rampa, terra: Rampa, chiazze: number) {
  for (let y = da; y < f.h; y++) {
    const k = (y - da) / (f.h - da), p = 0.45 + k * 0.9;
    for (let x = 0; x < f.w; x++) {
      const u = (x - f.w / 2) / p + 500, v = (y / p) * 2.1 + 300;
      let spiazzo = 0;
      for (const [q, w, h] of [[POSTI.nemico, 0.27, 0.062], [POSTI.giocatore, 0.32, 0.085]] as const) {
        const d = Math.hypot((x / f.w - q.x) / w, (y / f.h - q.y + 0.012) / h) + (macchie(x, y * 2, 9, 47) - 0.5) * 0.26;
        spiazzo = Math.max(spiazzo, d < 0.93 ? 2 : d < 1.03 ? 1 : 0);
      }
      const luce = 0.3 + macchie(u, v, 26, 41) * 0.26 + macchie(u, v, 7, 42) * 0.2 + (grana(x, y, 43) - 0.5) * 0.18 - Math.max(0, k - 0.75) * 0.5;
      const nuda = macchie(u, v, 34, 44) < chiazze;
      f.px[y * f.w + x] = spiazzo === 1 ? terra[1] : spiazzo === 2 ? terra[Math.min(4, tono(luce + 0.14))] : (nuda ? terra : erba)[Math.min(4, tono(luce))];
    }
  }
}

// Disegna le mura dell'arena con archi, stendardi e torce
function mura(f: Figura, fino: number) {
  const p = TAVOLOZZA.lastre, rosso = toni("3a1218 5e1a22 86262c a83a38"), fuoco = toni("a83a1e e0701e ffb83a fff0a0");
  for (let y = 0; y < fino; y++) for (let x = 0; x < f.w; x++) {
    const riga = Math.floor(y / 11), sx = x + (riga % 2) * 12, giunto = y % 11 === 0 || sx % 24 === 0;
    f.px[y * f.w + x] = giunto ? p[0] : p[Math.min(3, 1 + Math.floor(grana(Math.floor(sx / 24), riga, 51) * 1.7 + (y % 11 === 1 ? 0.8 : 0)))];
  }
  const passo = Math.max(64, Math.round(f.w / 4));
  for (let cx = passo >> 1; cx < f.w + passo; cx += passo) {
    // Arco buio
    for (let y = Math.round(fino * 0.42); y < fino; y++) for (let x = -19; x <= 19; x++) {
      const cima = fino * 0.42 + 19 - Math.sqrt(361 - x * x), dentro = Math.abs(x) < 16 && y > cima + 4;
      if (y >= cima && cx + x >= 0 && cx + x < f.w) f.px[y * f.w + cx + x] = dentro ? colore(y > fino - 9 ? "#17131f" : "#0c0a12") : p[(x + y) % 6 === 0 ? 2 : 4];
    }
    // Stendardo e torcia tra un arco e l'altro
    const sx = cx + (passo >> 1);
    for (let y = 8; y < fino * 0.52; y++) for (let x = -9; x <= 9; x++) if (sx + x >= 0 && sx + x < f.w && y < fino * 0.52 - Math.abs(Math.abs(x) - 4.5)) f.px[y * f.w + sx + x] = Math.abs(x) === 9 || y < 10 ? colore("#c9a84c") : Math.abs(x) + Math.abs(y - fino * 0.27) < 6 ? colore("#e8c97a") : rosso[1 + Math.floor(macchie(x + sx, y, 6, 52) * 2.4)];
    const ty = Math.round(fino * 0.74);
    for (let y = -26; y < 26; y++) for (let x = -26; x <= 26; x++) {
      const d = Math.hypot(x, y) / 26, i = (ty + y) * f.w + sx + x;
      if (d < 1 && sx + x >= 0 && sx + x < f.w && ty + y >= 0 && ty + y < fino) f.px[i] = sfumaColore(f.px[i], fuoco[1], (1 - d) * 0.42);
    }
    for (let y = -11; y < 13; y++) for (let x = -5; x <= 5; x++) {
      if (sx + x < 0 || sx + x >= f.w) continue;
      const i = (ty + y) * f.w + sx + x, q = Math.abs(x) + Math.max(0, -y) * 0.42 + Math.max(0, y) * 0.9;
      if (y >= 3 && Math.abs(x) <= (y < 6 ? 3 : 1)) f.px[i] = TAVOLOZZA.legno[3];
      else if (y < 4 && q < 4.8) f.px[i] = fuoco[q < 1.4 ? 3 : q < 2.8 ? 2 : q < 4 ? 1 : 0];
    }
  }
}

// Trasforma lo sfondo in un'immagine; se i colori sono troppi li arrotonda finché bastano
function inImmagine(f: Figura): string {
  for (const passo of [1, 4, 8, 16, 32]) {
    const t = nuovaTela(f.w, f.h), noti = new Map<number, number>();
    let i = 0;
    for (; i < f.px.length; i++) {
      const c = f.px[i], [r, g, b] = [c & 255, (c >> 8) & 255, (c >> 16) & 255].map((v) => Math.min(255, Math.round(v / passo) * passo)), k = (r << 16) | (g << 8) | b;
      let n = noti.get(k);
      if (n === undefined) {
        if (t.colori.length > 255) break;
        n = t.colori.length; t.colori.push([r, g, b]); noti.set(k, n);
      }
      t.px[i] = n;
    }
    if (i === f.px.length) return inPng(t);
  }
  return "";
}

// Dice in quale bioma cade un punto della mappa, in unità di Alyseum
export function biomaDi(punto?: { x: number; y: number }): number {
  if (!punto) return 4;
  const pesi = new Float32Array(BIOMI);
  sfuma(punto.x * UNITA, punto.y * UNITA, pesi);
  return pesi.indexOf(Math.max(...pesi));
}

// Disegna lo sfondo della battaglia grande w x h pixel; "bioma" può essere ARENA o GROTTA
export function sfondoBattaglia(bioma: number, w: number, h: number): string {
  const f = vuota(w, h), y0 = Math.round(h * ORIZZONTE), a = caso(bioma * 31 + 7);
  if (bioma === ARENA) {
    mura(f, y0);
    suolo(f, y0, toni("4a3a2e 6a5440 8a7054 a68a68 bfa47e d6bf98"), toni("3a2c26 5a4638 7a624c 98805f b09874 c8b08c"), 0.18);
    return inImmagine(f);
  }
  if (bioma === GROTTA) {
    // Parete della galleria con le sue torce
    const tema = sotterraneo()?.tema ?? 0, [pavimento, pietra] = coloriGrotta(tema), giunta = figura("parete", 0).w - 2;
    f.px.fill(pietra[0]);
    for (let x = giunta >> 1, i = 0; x < w + giunta; x += giunta, i++) for (const y of [y0 - 118, y0]) posa(f, figura("parete", tema * 4 + ((i * 3 + (y === y0 ? 0 : 1)) % 4)), x, y);
    suolo(f, y0, pavimento, pietra, 0.2);
    for (let x = Math.round(w * 0.12); x < w; x += Math.round(w * 0.38)) posa(f, figura("torcia", tema), x, y0 - 6);
    return inImmagine(f);
  }
  const n = NATURA[bioma] ?? NATURA[4], [erba, terra, quante] = COLORI[bioma] ?? COLORI[4], r = toni(CIELI[bioma] ?? CIELO), aria = r[3], e = toni(erba), fitto = n.fitto > 0.12;
  cielo(f, y0, r);
  alture(f, y0, h * 0.24, 70, sfumaColore(e[1], r[3], 0.72), 61);
  alture(f, y0, h * 0.13, 34, sfumaColore(e[1], r[3], 0.46), 63);
  suolo(f, y0, e, toni(terra), 0.24 + quante * 0.4);
  // Due file di alberi: quella dietro si perde nella foschia
  for (const [giu, nebbia, passo] of [[2, 0.5, 34], [9, 0.16, 58]] as const) {
    for (let x = -10; x < w + 20; x += passo * (0.7 + a() * 0.6)) if (a() < (fitto ? 0.92 : 0.25)) posa(f, figura("albero", n.alberi[Math.floor(a() * n.alberi.length)]), Math.round(x), y0 + giu + Math.round(a() * 5), nebbia, aria);
  }
  // Cespugli e rocce in fondo, erba e sassi più avanti: chi combatte resta sempre ben visibile
  const alte = n.ostacoli.filter(([t]) => t !== "tronco" && t !== "ceppo"), basse = n.bassi.filter(([t]) => t !== "canne" && t !== "felce");
  const punti = Array.from({ length: Math.round((w * h) / 3400) }, () => ({ x: a() * w, y: y0 + 12 + a() * (h - y0 - 12) })).sort((p, q) => p.y - q.y);
  for (const { x, y } of punti) {
    const dentro = (q: { x: number; y: number }, l: number, s: number) => Math.hypot((x / w - q.x) / l, (y / h - q.y) / s) < 1;
    if (dentro(POSTI.nemico, 0.3, 0.1) || dentro(POSTI.giocatore, 0.36, 0.13)) continue;
    const elenco = y < y0 + h * 0.09 && x < w * 0.62 ? alte : basse, [tipo, varianti] = elenco[Math.floor(a() * elenco.length)] ?? ["sassi", [0]];
    posa(f, figura(tipo, varianti[Math.floor(a() * varianti.length)]), Math.round(x), Math.round(y));
  }
  return inImmagine(f);
}
