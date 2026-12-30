// ─────────────────────────────────────────────────────────────
// PRIMO PIANO — figure grandi per gli incontri faccia a faccia:
// il giocatore quasi di profilo, l'altro di fronte
// ─────────────────────────────────────────────────────────────

import type { Aspetto, Specie } from "../data/aspetto";
import type { Abitante } from "./abitanti";
import { aspettoNpc } from "./abitanti";
import { creaModello, disegnaCorpo } from "./corpo";
import type { Enemy } from "./enemy";
import { posaFermo } from "./eroe";
import { nemicoTela } from "./nemici";
import { inPng, type Tela } from "./pixel";
import { disegnaRitratto } from "./ritratto";

const PROFILO = 1.2;    // rotazione del giocatore in radianti: guarda a destra e mostra solo un pezzo del viso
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
