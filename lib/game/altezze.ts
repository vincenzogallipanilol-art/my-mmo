// ─────────────────────────────────────────────────────────────
// ALTEZZE — quanto è alto il terreno in ogni punto: catene di montagne con creste continue, pendii, valli e passi
// Le misure sono in caselle. Strade, fiumi, coste e città scavano la loro valle, così restano sempre percorribili
// ─────────────────────────────────────────────────────────────

import { regioneAlPunto } from "../data/alyseum";
import { nellAbitato } from "./citta";
import { grana, macchie } from "./natura";
import { UNITA, insediamentoVicino, lontanoDalFiume, lontanoDallaStrada, profondita, quota } from "./rilievo";

const PIANA = 0.12, ALTOPIANO = 15;     // quota da cui il terreno comincia a salire e quanto sale in tutto, senza contare le creste
const PIEDE = 0.24, PIENE = 0.3;        // quota a cui nascono le montagne e quanto dopo sono al massimo
const CRESTA = 14.5, SPALLA = 4.4, COSTE = 2.2; // altezza delle creste principali, dei contrafforti e delle costole di roccia
const SLARGO = 7;                        // caselle in più lasciate ai lati della strada negli slarghi
const PENDIO_NORD = 0.72;               // il versante nord scende piano: chi ci cammina dietro non viene mai nascosto dalla montagna
const INDIETRO = 16;                    // caselle verso nord controllate per addolcire quel versante
const LATO = 16, N = LATO + 1;          // caselle per blocco di altezze tenuto in memoria
const BLOCCHI = 500;
export const RUPE = 0.92;               // pendenza oltre cui non si cammina più: è una parete
export const METRI = 95;                // metri raccontati al giocatore per ogni casella di altezza

// Passaggio morbido da 0 a 1
function dolce(k: number): number {
  k = Math.max(0, Math.min(1, k));
  return k * k * (3 - 2 * k);
}

const DIREZIONI = Array.from({ length: 32 }, (_, i) => [Math.cos((i / 16) * Math.PI), Math.sin((i / 16) * Math.PI)]);

// Rumore a creste: 1 sul filo, che è una linea continua e affilata, 0 lontano
function filo(x: number, y: number, passo: number, seme: number): number {
  const fx = x / passo, fy = y / passo, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
  // Ogni incrocio della griglia tira da una parte diversa: dove le spinte si annullano passa la cresta
  const g = (a: number, b: number) => { const d = DIREZIONI[Math.floor(grana(i + a, j + b, seme) * 32)]; return d[0] * (u - a) + d[1] * (v - b); };
  const p = u * u * u * (u * (u * 6 - 15) + 10), q = v * v * v * (v * (v * 6 - 15) + 10);
  return 1 - Math.min(1, Math.abs((g(0, 0) * (1 - p) + g(1, 0) * p) * (1 - q) + (g(0, 1) * (1 - p) + g(1, 1) * p) * q) * 2.1);
}

// Altezza della pianura e degli altipiani, senza montagne: sale piano verso l'interno
export function fondovalle(x: number, y: number): number {
  return Math.max(0, quota(x, y) - PIANA) * ALTOPIANO;
}

// Quanto spazio c'è per una montagna: poco accanto a strade, acqua e case, che restano in fondo alla valle
function respiro(x: number, y: number): number {
  // Ogni tanto la valle si allarga e lascia posto a prati, rifugi e scoperte
  const strada = lontanoDallaStrada(x, y) - 2.6 - SLARGO * dolce((macchie(x, y, 38, 307) - 0.5) * 3.2);
  if (strada <= 0) return 0;
  const p = profondita(x, y);
  if (p > -0.12) return 0;
  const e = insediamentoVicino(x, y), casa = e ? -nellAbitato(e, x, y) - 5 : Infinity;
  return Math.max(0, Math.min(strada * 1.15, (lontanoDalFiume(x, y) - 2.5) * 1.2, (-p - 0.12) * 14, casa));
}

// Altezza della montagna sopra il fondovalle, prima di addolcire il versante nord
function grezza(x: number, y: number): number {
  const q = quota(x, y), massa = dolce((q - PIEDE) / PIENE);
  if (massa <= 0) return 0;
  // Le linee di cresta serpeggiano per centinaia di caselle; qua e là si abbassano in selle da cui si passa
  const wx = x + (macchie(x, y, 34, 301) - 0.5) * 22, wy = (y + (macchie(x, y, 34, 302) - 0.5) * 22) * 1.2;
  const catena = Math.pow(filo(wx, wy, 88, 303), 1.7), spalla = Math.pow(filo(wx, wy, 34, 304), 1.6), costa = filo(x, y, 13, 306), sella = dolce((macchie(x, y, 44, 305) - 0.16) * 2.4);
  const h = massa * (CRESTA * catena * (0.3 + 0.7 * sella) + SPALLA * spalla * (0.35 + catena) + COSTE * costa * (0.12 + catena * 0.5 + spalla * 0.4) - 1.6);
  return h < 0.05 ? 0 : Math.min(h, respiro(x, y));
}

type Blocco = { alto: Float32Array; monte: Float32Array; mite: number[] }; // altezza totale e sola montagna, a ogni incrocio di caselle; "mite" dice quanto, ai quattro angoli, la quota non porta neve
const blocchi = new Map<number, Blocco>();

const miti = new Map<number, number>();

// Quanto un angolo di blocco sta in una terra dove in quota non nevica: 1 all'interno, meno verso i confini
function mitezza(bc: number, br: number): number {
  const k = br * 4096 + bc;
  let q = miti.get(k);
  if (q === undefined) {
    const punti = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    miti.set(k, (q = punti.filter(([i, j]) => regioneAlPunto(((bc + i) * LATO) / UNITA, ((br + j) * LATO) / UNITA)?.nome === SENZA_NEVE).length / punti.length));
  }
  return q;
}

// Calcola le altezze di un blocco di 16x16 caselle
function creaBlocco(bc: number, br: number): Blocco {
  const x0 = bc * LATO, y0 = br * LATO, alto = new Float32Array(N * N), monte = new Float32Array(N * N), colonna = new Float32Array(N + INDIETRO);
  let piatto = true;
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, -1], [1, -1]]) if (quota(x0 + i * LATO, y0 + j * LATO) > PIEDE) piatto = false;
  for (let i = 0; i < N; i++) {
    if (!piatto) for (let j = 0; j < colonna.length; j++) {
      const h = grezza(x0 + i, y0 + j - INDIETRO);
      colonna[j] = j ? Math.min(h, colonna[j - 1] + PENDIO_NORD) : h;
    }
    for (let j = 0; j < N; j++) {
      const m = piatto ? 0 : colonna[j + INDIETRO];
      monte[j * N + i] = m;
      alto[j * N + i] = m + fondovalle(x0 + i, y0 + j);
    }
  }
  return { alto, monte, mite: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => mitezza(bc + i, br + j)) };
}

// Dà il blocco in cui cade una casella, calcolandolo la prima volta
function blocco(bc: number, br: number): Blocco {
  const k = br * 4096 + bc;
  let b = blocchi.get(k);
  if (b) return b;
  b = creaBlocco(bc, br);
  blocchi.set(k, b);
  if (blocchi.size > BLOCCHI) blocchi.delete(blocchi.keys().next().value!);
  return b;
}

// Legge una delle due misure in un punto qualsiasi, con passaggio graduale tra gli incroci
function leggi(x: number, y: number, cosa: "alto" | "monte"): number {
  const c = Math.floor(x), r = Math.floor(y), bc = Math.floor(c / LATO), br = Math.floor(r / LATO), v = blocco(bc, br)[cosa], i = (r - br * LATO) * N + c - bc * LATO, u = x - c, w = y - r;
  return (v[i] * (1 - u) + v[i + 1] * u) * (1 - w) + (v[i + N] * (1 - u) + v[i + N + 1] * u) * w;
}

// Altezza del suolo in un punto
export function altezza(x: number, y: number): number {
  return leggi(x, y, "alto");
}

// Altezza della sola montagna in un punto: 0 in pianura e nelle valli
export function montagna(x: number, y: number): number {
  return leggi(x, y, "monte");
}

// Pendenza del suolo in un punto: verso est e verso sud
export function pendenza(x: number, y: number): [number, number] {
  return [altezza(x + 0.5, y) - altezza(x - 0.5, y), altezza(x, y + 0.5) - altezza(x, y - 0.5)];
}

const NEVE_DA = 14.5, FREDDO = 11, SFUMA_NEVE = 2.4; // altezza della neve nei climi miti, di quanto scende in quelli gelidi, fascia in cui compare a chiazze
const SENZA_NEVE = "Iron-Bastion";      // qui nevica solo nell'estremo nord ghiacciato

// Quanta neve c'è in un punto, da 0 a 1; "pesi" sono quelli dei biomi (vedi sfuma)
export function innevato(x: number, y: number, pesi: Float32Array): number {
  const h = altezza(x, y);
  if (h < 2 && pesi[11] < 0.1) return 0;
  const bx = x / LATO, by = y / LATO, bc = Math.floor(bx), br = Math.floor(by), m = blocco(bc, br).mite, u = bx - bc, w = by - br;
  const mite = Math.min(1, ((m[0] * (1 - u) + m[1] * u) * (1 - w) + (m[2] * (1 - u) + m[3] * u) * w) * 1.6) * (1 - pesi[11]);
  const gelo = pesi[11] + (pesi[9] + pesi[10]) * 0.45, caldo = pesi[1] + pesi[13] + (pesi[3] + pesi[5] + pesi[7]) * 0.35;
  return dolce((h - NEVE_DA + gelo * FREDDO - caldo * 20 - mite * 30) / SFUMA_NEVE + 0.5);
}

// Dice se una casella è una parete su cui non si cammina
export function rupe(c: number, r: number): boolean {
  const a = altezza(c, r), b = altezza(c + 1, r), d = altezza(c, r + 1), e = altezza(c + 1, r + 1);
  return Math.hypot((b + e - a - d) / 2, (d + e - a - b) / 2) > RUPE;
}
