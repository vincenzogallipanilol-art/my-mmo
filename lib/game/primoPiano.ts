// ─────────────────────────────────────────────────────────────
// PRIMO PIANO — figure grandi per gli incontri faccia a faccia:
// il giocatore quasi di profilo, l'altro di fronte
// ─────────────────────────────────────────────────────────────

import type { Aspetto, Specie } from "../data/aspetto";
import type { Abitante } from "./abitanti";
import { aspettoNpc } from "./abitanti";
import { TERRA as TERRA_CORPO, creaModello, disegnaCorpo } from "./corpo";
import { TERRA as TERRA_CREATURA, creaturaTela } from "./creature";
import type { Enemy } from "./enemy";
import { posaFermo } from "./eroe";
import { nemicoTela } from "./nemici";
import { inPng, type Tela } from "./pixel";
import { disegnaRitratto } from "./ritratto";

const PROFILO = 1.2;    // rotazione del giocatore in radianti: guarda a destra e mostra solo un pezzo del viso
const SPALLE = 2.45;    // rotazione del giocatore in battaglia: di spalle, girato verso il nemico in alto a destra
export const POSE_SPALLE = 8; // disegni del respiro in battaglia
const TESTA = 26;       // righe sotto la cima in cui si misura il centro della testa

// Immagine con le sue misure in pixel: "cima" è la prima riga disegnata, "centro" la colonna in mezzo alla testa
export type PrimoPiano = { png: string; w: number; h: number; cima: number; centro: number };

// Misura dove sta la testa e trasforma il disegno in immagine
function inPrimoPiano(t: Tela): PrimoPiano {
  let cima = 0;
  while (cima < t.h - 1 && !t.px.subarray(cima * t.w, (cima + 1) * t.w).some((c) => c)) cima++;
  let somma = 0, quanti = 0;
  for (let y = cima; y < Math.min(t.h, cima + TESTA); y++) for (let x = 0; x < t.w; x++) if (t.px[y * t.w + x]) { somma += x; quanti++; }
  return { png: inPng(t), w: t.w, h: t.h, cima, centro: quanti ? somma / quanti : t.w / 2 };
}

// Disegna il giocatore quasi di profilo, girato verso destra
export function giocatoreDiProfilo(specie: Specie, aspetto: Aspetto): PrimoPiano {
  return inPrimoPiano(disegnaCorpo(creaModello(specie, aspetto), PROFILO, posaFermo(specie, 0)));
}

// Disegna di fronte l'NPC o il nemico incontrato
export function soggettoDiFronte(s: Enemy | Abitante): PrimoPiano {
  if (!("scheda" in s)) return inPrimoPiano(nemicoTela(s.type));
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

// Disegna l'avversario di una battaglia dal suo nome
export function avversario(nome: string): InCampo {
  const p = inPrimoPiano(creaturaTela(nome));
  return { png: p.png, w: p.w, h: p.h, cima: p.cima, terra: TERRA_CREATURA };
}
