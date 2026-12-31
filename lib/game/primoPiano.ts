// ─────────────────────────────────────────────────────────────
// PRIMO PIANO — figure grandi per gli incontri faccia a faccia:
// il giocatore quasi di profilo, l'altro di fronte
// ─────────────────────────────────────────────────────────────

import { SPECIE, aspettoCompleto, type Aspetto, type Specie } from "../data/aspetto";
import type { CreaturaBattaglia } from "../data/Creature";
import type { Abitante } from "./abitanti";
import { aspettoNpc } from "./abitanti";
import { TERRA as TERRA_CORPO, creaModello, disegnaCorpo } from "./corpo";
import { TERRA as TERRA_CREATURA, creaturaTela, diLato } from "./creature";
import type { Enemy } from "./enemy";
import { posaFermo } from "./eroe";
import { nemicoTela } from "./nemici";
import { inPng, type Tela } from "./pixel";
import { disegnaRitratto } from "./ritratto";

const PROFILO = 1.2;    // rotazione del giocatore in radianti: guarda a destra e mostra solo un pezzo del viso
const SPALLE = 2.45;    // rotazione del giocatore in battaglia: di spalle, girato verso il nemico in alto a destra
const SFIDA = -0.6;      // rotazione della copia di un giocatore: di fronte, girata verso chi la sfida
export const POSE_SPALLE = 8; // disegni del respiro in battaglia
const TESTA = 26;       // righe sotto la cima in cui si misura il centro della testa

const CAMPO = 54, CAMPO_LARGO = 88, CAMPO_LATO = 112; // colonne da inquadrare: un umano, una creatura larga, una di lato
const STORTA = 20;      // colonne di scarto oltre le quali la cima non è la testa
const RIGHE = 88, RIGHE_LARGO = 140; // righe da inquadrare in orizzontale
const LARGA = 80;       // colonne occupate oltre le quali una creatura si inquadra da più lontano
const MUSO = 50;        // colonne della testa di chi è disegnato di lato

// Immagine con le sue misure in pixel: "cima" è la prima riga disegnata, "centro" la colonna in mezzo alla testa, "campo" le colonne e "righe" le righe (in orizzontale) da inquadrare
export type PrimoPiano = { png: string; w: number; h: number; cima: number; centro: number; campo: number; righe: number };

// Misura dove sta la testa e trasforma il disegno in immagine
function inPrimoPiano(t: Tela): PrimoPiano {
  let cima = 0;
  while (cima < t.h - 1 && !t.px.subarray(cima * t.w, (cima + 1) * t.w).some((c) => c)) cima++;
  let somma = 0, quanti = 0;
  for (let y = cima; y < Math.min(t.h, cima + TESTA); y++) for (let x = 0; x < t.w; x++) if (t.px[y * t.w + x]) { somma += x; quanti++; }
  return { png: inPng(t), w: t.w, h: t.h, cima, centro: quanti ? somma / quanti : t.w / 2, campo: CAMPO, righe: RIGHE };
}

// Disegna il giocatore quasi di profilo, girato verso destra
export function giocatoreDiProfilo(specie: Specie, aspetto: Aspetto): PrimoPiano {
  return inPrimoPiano(disegnaCorpo(creaModello(specie, aspetto), PROFILO, posaFermo(specie, 0)));
}

// Inquadra una creatura: quelle larghe da più lontano, quelle di lato sulla testa
export function creaturaDiFronte(t: Tela, lato: boolean): PrimoPiano {
  const p = inPrimoPiano(t), piena = (x: number, y: number) => t.px[y * t.w + x] > 0;
  let da = t.w, a = 0;
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if (piena(x, y)) { da = Math.min(da, x); a = Math.max(a, x); }
  // Un bastone o una coda più alti della testa sposterebbero l'inquadratura: allora si guarda il centro del foglio
  const storta = Math.abs(p.centro - t.w / 2) > STORTA;
  if (!lato) return storta ? { ...p, centro: t.w / 2, campo: CAMPO_LARGO, righe: RIGHE_LARGO } : a - da > LARGA ? { ...p, campo: CAMPO_LARGO, righe: RIGHE_LARGO } : p;
  let cima = 0;
  while (cima < t.h - 1 && !Array.from({ length: MUSO }, (_, i) => da + i).some((x) => piena(x, cima))) cima++;
  return { ...p, cima, centro: da + MUSO / 2, campo: CAMPO_LATO };
}

// Disegna di fronte l'NPC o il nemico incontrato
export function soggettoDiFronte(s: Enemy | Abitante): PrimoPiano {
  if (!("scheda" in s)) return creaturaDiFronte(nemicoTela(s.type), diLato(s.name));
  const { specie, aspetto } = aspettoNpc(s.scheda);
  return inPrimoPiano(disegnaRitratto(specie, aspetto));
}

// Una figura in piedi sul campo: "cima" e "terra" sono le righe della testa e dei piedi
export type InCampo = { png: string; w: number; h: number; cima: number; terra: number };

// Disegna il giocatore di spalle, come lo si vede in battaglia; "k" è il momento del respiro, da 0 a POSE_SPALLE
export function giocatoreDiSpalle(specie: Specie, aspetto: Aspetto, k: number): InCampo {
  const p = inPrimoPiano(disegnaCorpo(creaModello(specie, aspetto), SPALLE, posaFermo(specie, k * 3)));
  return { png: p.png, w: p.w, h: p.h, cima: p.cima, terra: TERRA_CORPO };
}

// Disegna l'avversario di una battaglia: la copia di un giocatore con il suo aspetto, tutti gli altri dal nome
export function avversario(c: Pick<CreaturaBattaglia, "nome" | "copia">): InCampo {
  if (c.copia) {
    const specie = SPECIE[c.copia.id_razza] ?? "umano";
    const p = inPrimoPiano(disegnaCorpo(creaModello(specie, aspettoCompleto(specie, c.copia.aspetto ?? {})), SFIDA, posaFermo(specie, 0)));
    return { png: p.png, w: p.w, h: p.h, cima: p.cima, terra: TERRA_CORPO };
  }
  const p = inPrimoPiano(creaturaTela(c.nome));
  return { png: p.png, w: p.w, h: p.h, cima: p.cima, terra: TERRA_CREATURA };
}
