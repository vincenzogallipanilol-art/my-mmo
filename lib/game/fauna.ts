// ─────────────────────────────────────────────────────────────
// FAUNA — decide quale nemico o animale vive in una tana del mondo.
// Luoghi, statistiche e percentuali di apparizione arrivano dalla raccolta Razze (foglio My_MMO_Complete)
// ─────────────────────────────────────────────────────────────

import { luoghiVisibili, regioneAlPunto } from "../data/alyseum";
import { RAZZE, type Razza } from "../data/razze";
import { CREATURA } from "./enemy";
import { TILE_SIZE, ZONA, type Tana } from "./mondo";
import { UNITA } from "./rilievo";

const TERRITORIO = 24;   // unità della mappa attorno a dungeon, monti e foreste in cui vivono le loro creature
const VAGABONDI = 0.2;   // parte delle tane che resta a banditi e draugr dove ci sono anche altre creature
const DAL_MARE = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]; // dove cercare la costa, in zone

// Creature che vivono solo nell'acqua: si incontrano dalla riva o nell'acqua bassa
const ACQUATICHE = new Set(["Squalo Bianco", "Kraken Minore"]);

// Dice se un tipo di nemico si muove solo nell'acqua
export function acquatico(tipo: string): boolean {
  return tipo.startsWith(CREATURA) && ACQUATICHE.has(tipo.slice(CREATURA.length));
}

// Trova di chi è un territorio (in caselle): prima i luoghi speciali, poi la regione; dal mare vale la costa vicina
export function territorio(x: number, y: number): string | null {
  const ax = x / UNITA, ay = y / UNITA, passo = ZONA / UNITA;
  const speciali = luoghiVisibili().map((l) => ({ id: l.id, d: Math.hypot(l.x - ax, l.y - ay) })).filter((l) => l.d < TERRITORIO).sort((a, b) => a.d - b.d);
  if (speciali.length) return speciali[0].id;
  for (const [i, j] of DAL_MARE) {
    const regione = regioneAlPunto(ax + i * passo, ay + j * passo);
    if (regione) return regione.id;
  }
  return null;
}

// Elenca le creature di un luogo, di terra o d'acqua
export function creatureDelLuogo(id: string | null, acqua: boolean): Razza[] {
  return RAZZE.filter((r) => (r.tipo === "Nemico" || r.tipo === "Animale") && r.loc_nascita === id && r.apparizione_npc > 0 && ACQUATICHE.has(r.nome) === acqua);
}

// Sorteggia chi abita una tana quando l'eroe si avvicina; null se lì non vive nessuno. "sorte" va da 0 a 1
export function abitanteDellaTana(t: Tana, sorte = Math.random()): string | null {
  const candidati = creatureDelLuogo(territorio(t.x / TILE_SIZE, t.y / TILE_SIZE), t.acqua);
  if (!candidati.length || (!t.acqua && sorte < VAGABONDI)) return t.acqua ? null : t.tipo;
  // Più è alta la percentuale di apparizione nel foglio, più spesso si incontra
  let tiro = (t.acqua ? sorte : (sorte - VAGABONDI) / (1 - VAGABONDI)) * candidati.reduce((somma, r) => somma + r.apparizione_npc, 0);
  const scelta = candidati.find((r) => (tiro -= r.apparizione_npc) < 0) ?? candidati[candidati.length - 1];
  return CREATURA + scelta.nome;
}

