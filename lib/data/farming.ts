// ─────────────────────────────────────────────────────────────
// FARMING — materiali raccoglibili con timer AFK reale (V1.0)
// ─────────────────────────────────────────────────────────────

export type MaterialeFarming = {
  id:              string;
  nome:            string;
  emoji:           string;
  descrizione:     string;
  durata_minuti:   number;    // minuti reali per 1 sessione
  qty_min:         number;    // produzione minima per sessione
  qty_max:         number;    // produzione massima (random tra min e max)
  livello_min:     number;
  tipo_luogo:      string;    // tipo richiesto: "Qualsiasi" | "Foresta" | "Montagna" | "Dungeon" | "Città"
  item_id:         string;    // id del materiale nell'inventario (deve esistere in Items Firestore)
};

export const MATERIALI_FARMING: MaterialeFarming[] = [
  {
    id:            "farm_erba",
    nome:          "Erba Medicinale",
    emoji:         "🌿",
    descrizione:   "Cresce ovunque. Utile per pozioni e consegne.",
    durata_minuti: 5,
    qty_min:       1,
    qty_max:       3,
    livello_min:   1,
    tipo_luogo:    "Qualsiasi",
    item_id:       "erba_medicinale",
  },
  {
    id:            "farm_legno",
    nome:          "Legno",
    emoji:         "🪵",
    descrizione:   "Materia prima base per la forgiatura di armi e scudi.",
    durata_minuti: 8,
    qty_min:       2,
    qty_max:       4,
    livello_min:   1,
    tipo_luogo:    "Foresta",
    item_id:       "legno",
  },
  {
    id:            "farm_minerale",
    nome:          "Minerale Grezzo",
    emoji:         "⛰️",
    descrizione:   "Estratto dalle pareti delle cave. Serve per armi e armature.",
    durata_minuti: 12,
    qty_min:       1,
    qty_max:       3,
    livello_min:   3,
    tipo_luogo:    "Montagna",
    item_id:       "minerale_grezzo",
  },
  {
    id:            "farm_pelle",
    nome:          "Pelle Animale",
    emoji:         "🧲",
    descrizione:   "Ottenuta dalle bestie della foresta. Per armature leggere.",
    durata_minuti: 10,
    qty_min:       1,
    qty_max:       2,
    livello_min:   5,
    tipo_luogo:    "Foresta",
    item_id:       "pelle_animale",
  },
  {
    id:            "farm_cristallo",
    nome:          "Cristallo Viola",
    emoji:         "🔮",
    descrizione:   "Cristallizza nelle caverne profonde. Risonanza magica intensa.",
    durata_minuti: 25,
    qty_min:       1,
    qty_max:       1,
    livello_min:   15,
    tipo_luogo:    "Dungeon",
    item_id:       "cristallo_viola",
  },
  {
    id:            "farm_osso",
    nome:          "Osso Antico",
    emoji:         "🦴",
    descrizione:   "Frammenti di creature primordiali. Usato in rituali e crafting avanzato.",
    durata_minuti: 30,
    qty_min:       1,
    qty_max:       1,
    livello_min:   20,
    tipo_luogo:    "Dungeon",
    item_id:       "osso_antico",
  },
  {
    id:            "farm_gemma",
    nome:          "Gemma Oscura",
    emoji:         "⚫",
    descrizione:   "Condensa energia corrotta. Rara e preziosa nei dungeon di alto livello.",
    durata_minuti: 45,
    qty_min:       1,
    qty_max:       1,
    livello_min:   30,
    tipo_luogo:    "Dungeon",
    item_id:       "gemma_oscura",
  },
];

export function getMaterialeById(id: string): MaterialeFarming | undefined {
  return MATERIALI_FARMING.find(m => m.id === id);
}

/** Calcola le unità ottenute in una sessione completata (random tra min e max). */
export function calcolaRaccolto(materiale: MaterialeFarming): number {
  return materiale.qty_min + Math.floor(Math.random() * (materiale.qty_max - materiale.qty_min + 1));
}

/** Minuti rimanenti a una sessione farming attiva. */
export function minutiRimanentiFarming(started_at: number, durata_minuti: number): number {
  const elapsed = (Date.now() - started_at) / 60000;
  return Math.max(0, durata_minuti - elapsed);
}

/** True se la sessione è completata. */
export function farmingCompletato(started_at: number, durata_minuti: number): boolean {
  return minutiRimanentiFarming(started_at, durata_minuti) === 0;
}