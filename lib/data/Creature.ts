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
};

// ─────────────────────────────────────────────────────────────
// CONVERSIONE Razza → CreaturaBattaglia
// ─────────────────────────────────────────────────────────────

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

/**
 * Genera un boss dinamico da un livello boss.
 * Deterministico: stesso livello → stessa razza.
 */
export function getCreaturaBoss(lv: number): CreaturaBattaglia {
  if (RAZZE.length === 0) {
    // RAZZE non ancora caricate: fallback
    const scala = 1 + (lv - 1) * 0.18;
    return {
      nome:         `Boss Lv.${lv}`,
      emoji:        "💀",
      hp_max:       Math.round(80  * scala),
      mana_max:     Math.round(20  * scala),
      vigore_max:   Math.round(60  * scala),
      forza:        Math.round(10  * scala),
      costituzione: Math.round(8   * scala),
      velocita:     Math.round(9   * scala),
      luk:          Math.round(4   * scala),
    };
  }
  const idx   = (lv * 7 + 13) % RAZZE.length;
  const razza = RAZZE[idx];
  const scala = 1 + (lv - 1) * 0.18;
  return {
    nome:         `${razza.nome} Boss Lv.${lv}`,
    emoji:        razza.emoji || "💀",
    hp_max:       Math.round((razza.hp     || 50) * scala),
    mana_max:     Math.round((razza.mana   || 10) * scala),
    vigore_max:   Math.round((razza.vigore || 40) * scala),
    forza:        Math.round((razza.for    || 5)  * scala),
    costituzione: Math.round((razza.cos    || 5)  * scala),
    velocita:     Math.round((razza.vel    || 5)  * scala),
    luk:          Math.round((razza.luk    || 3)  * scala),
  };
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