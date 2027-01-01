import type { Aspetto } from "./aspetto";
import { RAZZE, type Razza } from "./razze";

// ─────────────────────────────────────────────────────────────
// TIPO — shape usata da Battaglia e Home
// ─────────────────────────────────────────────────────────────

export type CreaturaBattaglia = {
  nome: string;
  emoji: string;
  hp_max: number;
  mana_max: number;
  vigore_max: number;
  forza: number;
  costituzione: number;
  velocita: number;
  luk: number;
  copia?: { id_razza: string; aspetto?: Aspetto }; // solo nei duelli: la copia di un altro giocatore, da disegnare come lui
};

// ─────────────────────────────────────────────────────────────
// CONVERSIONE Razza → CreaturaBattaglia
// ─────────────────────────────────────────────────────────────

// Trasforma una razza nell'avversario usato in battaglia
function toCreatura(r: Razza): CreaturaBattaglia {
  return {
    nome:          r.nome,
    emoji:         r.emoji,
    hp_max:        r.hp,
    mana_max:      r.mana,
    vigore_max:    r.vigore,
    forza:         r.for,
    costituzione:  r.cos,
    velocita:      r.vel,
    luk:           r.luk,
  };
}

// ─────────────────────────────────────────────────────────────
// NEMICI DEL MONDO — quelli che si incontrano camminando
// ─────────────────────────────────────────────────────────────

export const NEMICI_MONDO: CreaturaBattaglia[] = [
  { nome: "Bandito",         emoji: "🗡️", hp_max: 45, mana_max: 0,  vigore_max: 50, forza: 7, costituzione: 5, velocita: 9, luk: 5 },
  { nome: "Draugr Inquieto", emoji: "💀", hp_max: 80, mana_max: 10, vigore_max: 60, forza: 9, costituzione: 7, velocita: 5, luk: 3 },
];

// ─────────────────────────────────────────────────────────────
// QUERY
// ─────────────────────────────────────────────────────────────

/**
 * Restituisce tutte le creature associate a un luogo.
 * Filtra RAZZE dove tipo="Nemico"|"Animale" e loc_nascita=luogo_id.
 */
export function getCreaturePerLuogo(luogo_id: string): CreaturaBattaglia[] {
  return RAZZE
    .filter((r) => (r.tipo === "Nemico" || r.tipo === "Animale") && r.loc_nascita === luogo_id && r.apparizione_npc > 0)
    .map(toCreatura);
}

/**
 * Seleziona casualmente una creatura per il luogo dato,
 * pesando la probabilità di apparizione su apparizione_npc.
 * Ritorna null se non ci sono creature configurate per il luogo.
 */
export function sortegiaCreatura(luogo_id: string): CreaturaBattaglia | null {
  let candidati = RAZZE.filter(
    (r) => (r.tipo === "Nemico" || r.tipo === "Animale") && r.loc_nascita === luogo_id && r.apparizione_npc > 0
  );

  if (candidati.length === 0) {
    // Nessuna creatura specifica per questo luogo → pool globale
    console.warn(`[Creature] Nessun nemico per ${luogo_id}. RAZZE totali: ${RAZZE.length}. Uso pool globale.`);
    candidati = RAZZE.filter(
      (r) => (r.tipo === "Nemico" || r.tipo === "Animale") && r.apparizione_npc > 0
    );
  }

  if (candidati.length === 0) {
    console.error(`[Creature] Pool globale vuoto! RAZZE.length=${RAZZE.length}. Tipi presenti: ${[...new Set(RAZZE.map(r=>r.tipo))].join(", ")}`);
    return null;
  }

  console.log(`[Creature] Sorteggio tra ${candidati.length} candidati per ${luogo_id}`);

  const totale = candidati.reduce((sum, r) => sum + r.apparizione_npc, 0);
  let soglia   = Math.random() * totale;

  for (const r of candidati) {
    soglia -= r.apparizione_npc;
    if (soglia <= 0) return toCreatura(r);
  }

  return toCreatura(candidati[candidati.length - 1]);
}

// Riassume in un numero quanto è forte una razza: serve solo a metterle in ordine
export function forzaTotale(r: Razza): number {
  return r.hp * (r.for + r.cos + r.vel);
}

// Boss di un livello: solo nemici, dal più debole al più forte, sempre lo stesso per ogni livello
export function getCreaturaBoss(lv: number): CreaturaBattaglia {
  const mostri = RAZZE.filter((r) => r.tipo === "Nemico").sort((a, b) => forzaTotale(a) - forzaTotale(b) || a.id.localeCompare(b.id));
  const scala = 1 + (lv - 1) * 0.18, base: CreaturaBattaglia = mostri.length
    ? toCreatura(mostri[(lv - 1) % mostri.length])
    : { nome: "Mostro", emoji: "💀", hp_max: 80, mana_max: 20, vigore_max: 60, forza: 10, costituzione: 8, velocita: 9, luk: 4 }; // razze non ancora caricate
  const cresce = (n: number) => Math.round(n * scala);
  return {
    nome: `${base.nome} Boss Lv.${lv}`, emoji: base.emoji,
    hp_max: cresce(base.hp_max), mana_max: cresce(base.mana_max), vigore_max: cresce(base.vigore_max),
    forza: cresce(base.forza), costituzione: cresce(base.costituzione), velocita: cresce(base.velocita), luk: cresce(base.luk),
  };
}

export const PASSO_PREMIO_BOSS = 5; // ogni quanti livelli un boss dà il premio più ricco

// Premio in più per un boss: solo ogni 5 livelli, più alto a ogni traguardo
export function premioBoss(lv: number): { argento: number; diamanti: number } | null {
  return lv % PASSO_PREMIO_BOSS ? null : { argento: lv * 100, diamanti: Math.ceil(lv / 10) };
}

/**
 * Lookup per nome — usato da Battaglia.tsx al mount.
 * Se il nome non corrisponde a nessuna razza NPC, ritorna una creatura generica.
 */
export function getCreaturaByNome(nome: string): CreaturaBattaglia {
  const delMondo = NEMICI_MONDO.find((n) => n.nome === nome);
  if (delMondo) return delMondo;
  const found = RAZZE.find((r) => (r.tipo === "Nemico" || r.tipo === "Animale") && r.nome === nome);
  if (found) return toCreatura(found);

  // Fallback generico se RAZZE non è ancora caricato o il nome non esiste
  return {
    nome:         nome || "Creatura Sconosciuta",
    emoji:        "👾",
    hp_max:       40,
    mana_max:     0,
    vigore_max:   50,
    forza:        8,
    costituzione: 6,
    velocita:     9,
    luk:          3,
  };
}
