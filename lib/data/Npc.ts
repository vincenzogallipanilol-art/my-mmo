import { leggiRaccolta } from "../supabase";
import type { Passo } from "../game/routine";
import type { Aspetto } from "./aspetto";

// ─────────────────────────────────────────────────────────────
// NPC SOCIALI — letti da Supabase (raccolta "Npc")
// ─────────────────────────────────────────────────────────────

export type NpcRecord = {
  id: string;
  nome: string;
  ruolo: string;
  tipo: "Negozio" | "Servizio" | "Dialogo" | "Quest";
  orario: string;
  emoji: string;
  luogo_id: string;
  dialogo: string;
  id_razza?: string;  // razza con cui viene disegnato nel mondo
  id_quest?: string;  // nome con cui le missioni lo chiamano, se diverso da id
  titolo?: string;    // es. "Re di Mythalia": se c'è, si legge al posto del ruolo
  sesso?: string;     // "maschio" o "femmina"; se manca si ricava dal nome
  aspetto?: Aspetto;  // aspetto scelto nel pannello admin; se manca nasce da razza e ruolo
  casa?: string;      // casa del pannello in cui abita
  lavoro?: string;    // casa del pannello in cui lavora
  gesto?: string;     // cosa fa mentre lavora; se manca dipende dal posto
  routine?: Passo[];  // la sua giornata; se manca è quella tipica del mestiere
  vende?: string[];   // id degli oggetti che vende
  compra?: string[];  // categorie di oggetti che compra
  immagine?: any;
};

// Immagini locali per NPC che le hanno nel progetto.
// Chiave = doc.id in Supabase, valore = require().
const NPC_IMMAGINI_LOCALI: Record<string, any> = {
  npc_elara: require("../../attached_assets/Elara.jpeg"),
};

export let NPCS: NpcRecord[] = [];
let _npcsCaricati = false;

/**
 * Carica la raccolta "Npc" da Supabase e popola NPCS.
 * Mapping campi Supabase → TypeScript:
 *   doc.id              → id
 *   nome                → nome
 *   ruolo               → ruolo
 *   tipo_interazione    → tipo
 *   orario_attivita     → orario
 *   (emoji non presente)→ emoji "🧑"
 *   id_luogo_attuale    → luogo_id
 *   descrizione_social  → dialogo
 *   id_razza            → id_razza
 *   titolo, sesso, aspetto, casa, lavoro, gesto, routine, vende, compra → stessi nomi
 *   visibile = false    → il personaggio non entra in gioco
 */
// Carica i dati da Supabase una sola volta e li tiene in memoria
export const fetchNpcsFromSupabase = async (): Promise<NpcRecord[]> => {
  if (_npcsCaricati) return NPCS;
  try {
    const righe = await leggiRaccolta("Npc");
    const fetched: NpcRecord[] = [];

    righe.forEach((doc) => {
      const d = doc.dati;
      const id = doc.id;
      if (d.visibile === false) return;

      const tipoRaw = (d.tipo_interazione ?? "Dialogo") as string;
      const tipoValidi = ["Negozio", "Servizio", "Dialogo", "Quest"];
      const tipo = tipoValidi.includes(tipoRaw)
        ? (tipoRaw as NpcRecord["tipo"])
        : "Dialogo";

      fetched.push({
        id,
        nome:     d.nome                ?? id,
        ruolo:    d.ruolo               ?? "",
        tipo,
        orario:   d.orario_attivita     ?? "Sempre",
        emoji:    d.emoji               ?? "🧑",
        luogo_id: d.id_luogo_attuale    ?? "Loc_0002",
        dialogo:  d.descrizione_social  ?? "",
        id_razza: d.id_razza,
        titolo:   d.titolo   || undefined,
        sesso:    d.sesso    || undefined,
        aspetto:  d.aspetto  ?? undefined,
        casa:     d.casa     || undefined,
        lavoro:   d.lavoro   || undefined,
        gesto:    d.gesto    || undefined,
        routine:  Array.isArray(d.routine) ? d.routine : undefined,
        vende:    Array.isArray(d.vende)   ? d.vende   : undefined,
        compra:   Array.isArray(d.compra)  ? d.compra  : undefined,
        ...(NPC_IMMAGINI_LOCALI[id] ? { immagine: NPC_IMMAGINI_LOCALI[id] } : {}),
      });
    });

    NPCS = fetched;
    _npcsCaricati = true;
    console.log(`🗣️ NPC caricati: ${NPCS.length}`);
    return NPCS;
  } catch (error) {
    console.error("Errore fetch NPC:", error);
    return NPCS;
  }
};

// Restituisce gli NPC che si trovano in un luogo
export function getNpcByLuogo(luogo_id: string): NpcRecord[] {
  return NPCS.filter((n) => n.luogo_id === luogo_id);
}

// ─────────────────────────────────────────────────────────────

// Creature nemiche → vedi lib/data/Creature.ts
