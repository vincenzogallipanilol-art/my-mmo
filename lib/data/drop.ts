// ─────────────────────────────────────────────────────────────
// DROP CAMMINANDO — ogni 5 passi due tiri indipendenti, con pesi diversi per ogni luogo
// Tiro 1: evento principale (oggetto, exp, moneta, materiale o niente; la somma fa 100)
// Tiro 2: ricompensa passiva (exp e moneta, ognuna con la sua probabilità)
// ─────────────────────────────────────────────────────────────

import { ITEMS } from "./items";
import { minLivello, type Luogo } from "./Mappa";
import { itemTrovabili } from "@/components/Condivisi/Formulario";

export const PASSI_PER_TIRO = 5;

const PROB_ORO     = 10;  // su 100 monete trovate: 10 volte oro, 90 volte argento
const BASE_ARGENTO = 10;
const BASE_ORO     = 1;

// Tutti i valori sono percentuali; nel tiro 1 quello che manca a 100 è "niente"
type Pesi = {
  item: number; exp: number; moneta: number; materiale: number; // tiro 1
  expPassiva: number; monetaPassiva: number;                    // tiro 2
};

const PESI_BASE: Pesi = { item: 5, exp: 10, moneta: 10, materiale: 3, expPassiva: 45, monetaPassiva: 40 };

export const PESI_LUOGO: Record<string, Pesi> = {
  Loc_0001: { item: 5, exp: 10, moneta: 10, materiale: 5, expPassiva: 45, monetaPassiva: 40 }, // Iron-Bastion: miniere e fucine
  Loc_0002: PESI_BASE,                                                                         // Mythalia: città di partenza
  Loc_0003: { item: 5, exp: 10, moneta: 11, materiale: 3, expPassiva: 40, monetaPassiva: 45 }, // Sirusei: arti e commerci
  Loc_0004: { item: 5, exp: 14, moneta: 8,  materiale: 4, expPassiva: 50, monetaPassiva: 30 }, // Nox-Calyx: pericolosa, più exp
  Loc_0005: { item: 5, exp: 8,  moneta: 16, materiale: 3, expPassiva: 30, monetaPassiva: 50 }, // Riva June: mercantile, più denaro
  Loc_0006: { item: 5, exp: 12, moneta: 10, materiale: 3, expPassiva: 48, monetaPassiva: 38 }, // Aethelgard: capitale della magia
  Loc_0007: { item: 5, exp: 9,  moneta: 12, materiale: 4, expPassiva: 40, monetaPassiva: 45 }, // Helion-Oasis: carovane del deserto
  Loc_0008: { item: 5, exp: 9,  moneta: 10, materiale: 7, expPassiva: 42, monetaPassiva: 40 }, // Xylos-Vam: patria dei fabbri
  Loc_0009: { item: 4, exp: 13, moneta: 9,  materiale: 3, expPassiva: 48, monetaPassiva: 35 }, // Luminalis: luogo sacro
  Loc_0010: { item: 7, exp: 8,  moneta: 14, materiale: 3, expPassiva: 35, monetaPassiva: 45 }, // Obsidian-Bay: porto di merci rare
  Loc_0011: { item: 5, exp: 9,  moneta: 10, materiale: 8, expPassiva: 40, monetaPassiva: 42 }, // Karak-Zul: ricca di metalli
  Loc_0012: { item: 4, exp: 14, moneta: 8,  materiale: 3, expPassiva: 50, monetaPassiva: 30 }, // Zenith-Atra: addestramento degli Oratori
  Loc_0013: { item: 4, exp: 9,  moneta: 10, materiale: 8, expPassiva: 42, monetaPassiva: 40 }, // Elowen-Vale: cucina e alchimia
  Loc_0014: { item: 6, exp: 14, moneta: 8,  materiale: 4, expPassiva: 50, monetaPassiva: 30 }, // Astrum-Nadir: studio di rune e poteri
  Loc_0015: { item: 7, exp: 13, moneta: 8,  materiale: 5, expPassiva: 48, monetaPassiva: 33 }, // Drakon-Spire: regno dei draghi
  Loc_0016: { item: 5, exp: 11, moneta: 8,  materiale: 9, expPassiva: 47, monetaPassiva: 33 }, // Sylvaris: erbologia e caccia
  Loc_0017: { item: 8, exp: 11, moneta: 9,  materiale: 4, expPassiva: 46, monetaPassiva: 35 }, // Abisso Vesper: collezioni sommerse
  Loc_0018: { item: 8, exp: 14, moneta: 7,  materiale: 4, expPassiva: 50, monetaPassiva: 30 }, // Morgul-Tomb: tombe ad alto rischio
  Loc_0019: { item: 8, exp: 13, moneta: 7,  materiale: 4, expPassiva: 50, monetaPassiva: 30 }, // Eclissia: isola dei boss
  Loc_0020: { item: 9, exp: 11, moneta: 10, materiale: 3, expPassiva: 45, monetaPassiva: 40 }, // Labirinthia: evento della domenica
};

// Materiali che si possono trovare, presi dagli oggetti già nel gioco: pietra focaia, erba curativa, ferro, acciaio,
// pelle di lupo, gemma, essenza di fuoco, osso antico, scaglia di drago, cristallo arcano, polvere di stelle,
// ingranaggio, mithril, pietra lunare, essenza di vuoto, ferro celeste
export const MATERIALI = [
  "Itm_0125", "Itm_0126", "Itm_0127", "Itm_0132", "Itm_0133", "Itm_0135", "Itm_0137", "Itm_0139",
  "Itm_0143", "Itm_0148", "Itm_0150", "Itm_0153", "Itm_0158", "Itm_0160", "Itm_0175", "Itm_0180",
];

export type Drop = { exp: number; argento: number; oro: number; oggetti: string[] };

// Dice se un evento con quella percentuale si verifica
function esce(percentuale: number): boolean {
  return Math.random() * 100 < percentuale;
}

// Pesca un elemento a caso; null se l'elenco è vuoto
function aCaso<T>(elenco: T[]): T | null {
  return elenco.length > 0 ? elenco[Math.floor(Math.random() * elenco.length)] : null;
}

// Arrotonda senza perdere i decimali: 1,12 dà 1 moneta e 12 volte su 100 ne dà 2
function arrotondaMonete(quantita: number): number {
  const intere = Math.floor(quantita);
  return intere + (Math.random() < quantita - intere ? 1 : 0);
}

// Moltiplicatore delle monete per il livello del giocatore: livello 12 = 1,12
export function moltiplicatoreMonete(livello: number): number {
  return 1 + Math.max(1, livello) / 100;
}

// Moltiplicatore dell'exp per il livello consigliato del luogo: livello 1 = 1, livello 20 = 1,38, livello 60 = 2,18
export function moltiplicatoreLuogo(luogo?: Luogo): number {
  return luogo ? 1 + (minLivello(luogo) - 1) / 50 : 1;
}

// Aggiunge una moneta al drop: argento 90 volte su 100, oro 10
function aggiungiMoneta(drop: Drop, livello: number) {
  const m = moltiplicatoreMonete(livello);
  if (esce(PROB_ORO)) drop.oro += arrotondaMonete(BASE_ORO * m);
  else drop.argento += arrotondaMonete(BASE_ARGENTO * m);
}

// Aggiunge exp al drop: da 1 al livello del giocatore, aumentato nei luoghi di livello alto
function aggiungiExp(drop: Drop, livello: number, luogo?: Luogo) {
  const massimo = Math.max(1, Math.round(livello * moltiplicatoreLuogo(luogo)));
  drop.exp += 1 + Math.floor(Math.random() * massimo);
}

// Esegue i due tiri e restituisce tutto quello che è stato trovato
export function tiraDrop(idLuogo: string, luogo: Luogo | undefined, livello: number): Drop {
  const pesi = PESI_LUOGO[idLuogo] ?? PESI_BASE;
  const drop: Drop = { exp: 0, argento: 0, oro: 0, oggetti: [] };

  // Tiro 1 — evento principale: un solo risultato
  const tiro = Math.random() * 100;
  const finoItem = pesi.item, finoExp = finoItem + pesi.exp, finoMoneta = finoExp + pesi.moneta, finoMateriale = finoMoneta + pesi.materiale;
  if (tiro < finoItem) {
    const item = aCaso(itemTrovabili(livello));
    if (item) drop.oggetti.push(item.id);
  } else if (tiro < finoExp) {
    aggiungiExp(drop, livello, luogo);
  } else if (tiro < finoMoneta) {
    aggiungiMoneta(drop, livello);
  } else if (tiro < finoMateriale) {
    const materiale = aCaso(ITEMS.filter((i) => MATERIALI.includes(i.id) && i.livello_min <= livello));
    if (materiale) drop.oggetti.push(materiale.id);
  }

  // Tiro 2 — ricompensa passiva: exp e moneta possono uscire anche insieme
  if (esce(pesi.expPassiva)) aggiungiExp(drop, livello, luogo);
  if (esce(pesi.monetaPassiva)) aggiungiMoneta(drop, livello);
  return drop;
}
