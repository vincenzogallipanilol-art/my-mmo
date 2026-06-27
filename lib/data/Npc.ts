import { db } from "../firebase";
import { collection, getDocs, query } from "firebase/firestore";

// ─────────────────────────────────────────────────────────────
// NPC SOCIALI — letti da Firestore (raccolta "Npc")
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
  immagine?: any;
};

// Immagini locali per NPC che le hanno nel progetto.
// Chiave = doc.id in Firestore, valore = require().
const NPC_IMMAGINI_LOCALI: Record<string, any> = {
  npc_elara: require("../../attached_assets/Elara.jpeg"),
};

export let NPCS: NpcRecord[] = [];
let _npcsCaricati = false;

/**
 * Carica la raccolta "Npc" da Firestore e popola NPCS.
 * Mapping campi Firestore → TypeScript:
 *   doc.id              → id
 *   nome                → nome
 *   ruolo               → ruolo
 *   tipo_interazione    → tipo
 *   orario_attivita     → orario
 *   (emoji non presente)→ emoji "🧑"
 *   id_luogo_attuale    → luogo_id
 *   descrizione_social  → dialogo
 */
export const fetchNpcsFromFirestore = async (): Promise<NpcRecord[]> => {
  if (_npcsCaricati) return NPCS;
  try {
    const snap = await getDocs(query(collection(db, "Npc")));
    const fetched: NpcRecord[] = [];

    snap.forEach((doc) => {
      const d = doc.data();
      const id = doc.id;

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

export function getNpcByLuogo(luogo_id: string): NpcRecord[] {
  return NPCS.filter((n) => n.luogo_id === luogo_id);
}

// ─────────────────────────────────────────────────────────────

// Creature nemiche → vedi lib/data/Creature.ts
