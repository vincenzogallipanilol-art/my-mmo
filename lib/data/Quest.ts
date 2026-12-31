import { leggiRaccolta } from "../supabase";
import { QUEST_CITTA } from "./gentiCitta";
import { QUEST_RAZZA } from "./questRazza";

// ─────────────────────────────────────────────────────────────
// TIPI
// ─────────────────────────────────────────────────────────────

export type TipoObiettivo =
  | "uccidi"      // Sconfiggi N creature (target = nome_razza o "_qualsiasi_")
  | "parla"       // Parla con NPC (target = npc_id)
  | "consegna"    // Consegna N item a npc_consegna (target = item_id)
  | "raggiungi"   // Raggiungi un luogo (target = loc_id)
  | "raccogli"    // Accumula N item senza consegnarli (target = item_id)
  | "sopravvivi"; // Sopravvivi a N combattimenti (target = "_qualsiasi_")

export type Quest = {
  id: string;
  titolo: string;
  tipo: "Principale" | "Secondaria" | "Giornaliera";
  lore: string;               // testo narrativo espandibile
  descrizione: string;        // testo breve sulla card
  npc_assegnatore: string | null; // null = sempre visibile senza sblocco
  npc_consegna: string;           // id NPC a cui consegnare per riscuotere
  luogo_assegnatore: string;      // loc_id dove si trova npc_assegnatore
  obiettivo_tipo: TipoObiettivo;
  obiettivo_target: string;       // nome creatura / npc_id / item_id / loc_id / "_qualsiasi_"
  obiettivo_quantita: number;     // 1 per parla/raggiungi
  obiettivo_testo: string;        // testo display (es. "Sconfiggi i Lupi")
  premio_exp: number;
  premio_oro: number;
  premio_item: string | null;     // item_id premio opzionale
  premio_diamanti: number;
  cooldown_ore: number;           // 0 = non ripetibile, 24 = giornaliera
  livello_min: number;
  razze_abilitate: string[] | null; // null = tutte le razze
  ordine_catena: number;          // 0 = standalone, 1,2,3... = sequenza in catena
  id_catena: string | null;
  attiva: boolean;
  sblocca_npc?: string;           // NPC le cui missioni si aprono riscuotendo questa (lib/data/accoglienza.ts)
  dopo?: string;                  // missione da chiudere prima che questa compaia
  vicino_a?: string;              // NPC vicino a cui compaiono le creature da sconfiggere
};

// ─────────────────────────────────────────────────────────────
// COSTANTI UI
// ─────────────────────────────────────────────────────────────

export const TIPO_BADGE: Record<Quest["tipo"], string> = {
  Principale:  "#D4AF37",
  Giornaliera: "#4ECDC4",
  Secondaria:  "#95A5A6",
};

export const OBIETTIVO_ICONA: Record<TipoObiettivo, string> = {
  uccidi:     "⚔️",
  parla:      "💬",
  consegna:   "📦",
  raggiungi:  "📍",
  raccogli:   "🌿",
  sopravvivi: "🛡️",
};

// ─────────────────────────────────────────────────────────────
// ARRAY GLOBALE — popolato da fetchQuestsFromSupabase
// ─────────────────────────────────────────────────────────────

export let QUESTS: Quest[] = [];
let _questsCaricate = false;

// Carica i dati da Supabase una sola volta e li tiene in memoria
export const fetchQuestsFromSupabase = async (): Promise<Quest[]> => {
  if (_questsCaricate) return QUESTS;
  try {
    const righe = await leggiRaccolta("Quests");
    const fetched: Quest[] = [];

    righe.forEach((doc) => {
      const d = doc.dati;
      fetched.push({
        id:                 doc.id,
        titolo:             d.titolo             ?? doc.id,
        tipo:               d.tipo               ?? "Secondaria",
        lore:               d.lore               ?? "",
        descrizione:        d.descrizione        ?? "",
        npc_assegnatore:    d.npc_assegnatore    ?? null,
        npc_consegna:       d.npc_consegna       ?? "",
        luogo_assegnatore:  d.luogo_assegnatore  ?? "",
        obiettivo_tipo:     d.obiettivo_tipo     ?? "parla",
        obiettivo_target:   d.obiettivo_target   ?? "",
        obiettivo_quantita: Number(d.obiettivo_quantita ?? 1),
        obiettivo_testo:    d.obiettivo_testo    ?? "",
        premio_exp:         Number(d.premio_exp       ?? 0),
        premio_oro:         Number(d.premio_oro       ?? 0),
        premio_item:        d.premio_item             ?? null,
        premio_diamanti:    Number(d.premio_diamanti  ?? 0),
        cooldown_ore:       Number(d.cooldown_ore     ?? 0),
        livello_min:        Number(d.livello_min      ?? 1),
        razze_abilitate:    Array.isArray(d.razze_abilitate) ? d.razze_abilitate : null,
        ordine_catena:      Number(d.ordine_catena    ?? 0),
        id_catena:          d.id_catena               ?? null,
        attiva:             d.attiva !== false,
      });
    });

    fetched.push(...QUEST_RAZZA, ...QUEST_CITTA);

    // ordina: Principale → Secondaria → Giornaliera, poi per ordine_catena
    const ordTipo: Record<Quest["tipo"], number> = { Principale: 0, Secondaria: 1, Giornaliera: 2 };
    fetched.sort((a, b) => {
      const dt = ordTipo[a.tipo] - ordTipo[b.tipo];
      return dt !== 0 ? dt : a.ordine_catena - b.ordine_catena;
    });

    QUESTS = fetched.filter(q => q.attiva);
    _questsCaricate = true;
    console.log(`📜 Quest caricate: ${QUESTS.length}`);
    return QUESTS;
  } catch (error) {
    console.error("Errore fetch Quests:", error);
    return QUESTS;
  }
};

// ─────────────────────────────────────────────────────────────
// UTILITY
// ─────────────────────────────────────────────────────────────

export function getQuestById(id: string): Quest | undefined {
  return QUESTS.find(q => q.id === id);
}

/**
 * Ritorna le quest visibili/accettabili dal personaggio.
 * Criteri:
 *  - non già attiva
 *  - non già completata (se cooldown_ore === 0)
 *  - livello_min soddisfatto
 *  - razza abilitata (null = tutti)
 *  - npc_assegnatore visitato (o null = sempre disponibile)
 */
export function getQuestDisponibili(
  questsAll: Quest[],
  npc_parlati: string[],
  id_razza: string,
  livello: number,
  quest_attive: string[],
  quest_completate: string[]
): Quest[] {
  return questsAll.filter(q => {
    if (quest_attive.includes(q.id)) return false;
    if (q.cooldown_ore === 0 && quest_completate.includes(q.id)) return false;
    if (q.dopo && !quest_completate.includes(q.dopo)) return false;
    if (q.livello_min > livello) return false;
    if (q.razze_abilitate && !q.razze_abilitate.includes(id_razza)) return false;
    if (q.npc_assegnatore && !npc_parlati.includes(q.npc_assegnatore)) return false;
    return true;
  });
}