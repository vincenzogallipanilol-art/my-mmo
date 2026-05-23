import { db } from "../firebase";
import { collection, getDocs, query } from "firebase/firestore";

export type Luogo = {
  id: string;
  nome: string;
  tipo: "Città" | "Montagna" | "Foresta" | "Dungeon" | "Isola";
  livello: string;
  safe_zone: boolean;
  meteo: string;
  fazione: string;
  emoji: string;
  elementi: string[];
  corruzione: number;
  fedeli: number;
  religione: string;
};

export const LUOGHI: Luogo[] = [
  { id: "Loc_0002", nome: "Mythalia",      tipo: "Città",   livello: "1-10",  safe_zone: true,  meteo: "Sereno",    fazione: "Consiglio dei Saggi", emoji: "✨", elementi: ["Luce", "Vento"],     corruzione: 5,  fedeli: 72, religione: "Ordine della Luce Eterna" },
  { id: "Loc_0001", nome: "Iron-Bastion",  tipo: "Città",   livello: "1-10",  safe_zone: true,  meteo: "Nevoso",    fazione: "Legione d'Acciaio",   emoji: "🏰", elementi: ["Fuoco", "Terra"],    corruzione: 12, fedeli: 45, religione: "Culto del Martello" },
  { id: "Loc_0009", nome: "Luminalis",     tipo: "Città",   livello: "1-5",   safe_zone: true,  meteo: "Luminoso",  fazione: "Santuario Eterno",    emoji: "💫", elementi: ["Luce"],              corruzione: 2,  fedeli: 95, religione: "Santuario Eterno" },
  { id: "Loc_0003", nome: "Sirusei",       tipo: "Città",   livello: "5-15",  safe_zone: true,  meteo: "Piovoso",   fazione: "Gilda degli Artisti", emoji: "🎭", elementi: ["Acqua", "Vento"],   corruzione: 8,  fedeli: 30, religione: "N/A" },
  { id: "Loc_0005", nome: "Riva June",     tipo: "Città",   livello: "5-15",  safe_zone: true,  meteo: "Ventoso",   fazione: "Consorzio Mercantile",emoji: "⚓", elementi: ["Acqua", "Tuono"],   corruzione: 20, fedeli: 15, religione: "N/A" },
  { id: "Loc_0007", nome: "Helion-Oasis",  tipo: "Città",   livello: "5-15",  safe_zone: true,  meteo: "Torrido",   fazione: "Tribù del Sole",      emoji: "☀️", elementi: ["Fuoco", "Luce"],   corruzione: 10, fedeli: 80, religione: "Tribù del Sole" },
  { id: "Loc_0017", nome: "Abisso Vesper", tipo: "Dungeon", livello: "5-15",  safe_zone: false, meteo: "Tempestoso",fazione: "N/A",                 emoji: "🕳️", elementi: ["Ombra"],            corruzione: 60, fedeli: 0,  religione: "N/A" },
  { id: "Loc_0006", nome: "Aethelgard",    tipo: "Città",   livello: "10-20", safe_zone: true,  meteo: "Nebbiolino",fazione: "Ordine della Luce",   emoji: "🌅", elementi: ["Luce", "Terra"],    corruzione: 6,  fedeli: 65, religione: "Ordine della Luce" },
  { id: "Loc_0008", nome: "Xylos-Vam",     tipo: "Città",   livello: "10-20", safe_zone: true,  meteo: "Nebbioloso",fazione: "Unione Ingranaggi",   emoji: "⚙️", elementi: ["Terra", "Tuono"],  corruzione: 25, fedeli: 10, religione: "N/A" },
  { id: "Loc_0004", nome: "Nox-Calyx",     tipo: "Città",   livello: "20-30", safe_zone: false, meteo: "Tempestoso",fazione: "Culto dell'Abisso",   emoji: "💀", elementi: ["Ombra", "Fuoco"],   corruzione: 85, fedeli: 90, religione: "Culto dell'Abisso" },
  { id: "Loc_0010", nome: "Obsidian-Bay",  tipo: "Città",   livello: "20-30", safe_zone: false, meteo: "Nebbioso",  fazione: "Sindacato Ombra",     emoji: "🌑", elementi: ["Ombra", "Acqua"],   corruzione: 70, fedeli: 20, religione: "N/A" },
  { id: "Loc_0015", nome: "Drakon-Spire",  tipo: "Montagna",livello: "35-45", safe_zone: false, meteo: "Tempestoso",fazione: "N/A",                 emoji: "🏔️", elementi: ["Fuoco", "Tuono"], corruzione: 40, fedeli: 5,  religione: "N/A" },
  { id: "Loc_0019", nome: "Eclissia",      tipo: "Isola",   livello: "30-45", safe_zone: false, meteo: "Temporale", fazione: "N/A",                 emoji: "🏝️", elementi: ["Acqua", "Vento"],  corruzione: 35, fedeli: 0,  religione: "N/A" },
  { id: "Loc_0018", nome: "Morgul-Tomb",   tipo: "Dungeon", livello: "50-65", safe_zone: false, meteo: "Buio",      fazione: "N/A",                 emoji: "⚰️", elementi: ["Ombra"],            corruzione: 95, fedeli: 0,  religione: "N/A" },
  { id: "Loc_0016", nome: "Sylvaris",      tipo: "Foresta", livello: "60-70", safe_zone: false, meteo: "Nuvoloso",  fazione: "N/A",                 emoji: "🌲", elementi: ["Natura", "Vento"],  corruzione: 15, fedeli: 0,  religione: "N/A" },
];

export function getLuogoById(id: string): Luogo | undefined {
  return LUOGHI.find((l) => l.id === id);
}

export function minLivello(luogo: Luogo): number {
  return parseInt(luogo.livello.split("-")[0], 10) || 1;
}

export type NpcRecord = {
  id: string;
  nome: string;
  ruolo: string;
  tipo: "Negozio" | "Servizio" | "Dialogo" | "Quest";
  orario: string;
  emoji: string;
  luogo_id: string;
  dialogo: string;
  immagine?: any; // asset locale opzionale — vedi NPC_IMMAGINI_LOCALI
};

// ─────────────────────────────────────────────────────────────
// Immagini locali per NPC che le hanno nel progetto.
// Chiave = id NPC (doc.id in Firestore), valore = require().
// Aggiungere qui nuove entry senza toccare il resto del codice.
// ─────────────────────────────────────────────────────────────
const NPC_IMMAGINI_LOCALI: Record<string, any> = {
  npc_elara: require("../../attached_assets/Elara.jpeg"),
};

// ─────────────────────────────────────────────────────────────
// ARRAY GLOBALE — mutable, popolato da fetchNpcsFromFirestore
// ─────────────────────────────────────────────────────────────

export let NPCS: NpcRecord[] = [];

let _npcsCaricati = false;

/**
 * Carica la collection "Npc" da Firestore e popola NPCS.
 * Il flag _npcsCaricati evita fetch duplicati su remount.
 * Mapping campi Firestore → TypeScript (convenzione _NPC):
 *   doc.id       → id
 *   Nome_NPC     → nome
 *   Ruolo_NPC    → ruolo
 *   Tipo_NPC     → tipo
 *   Orario_NPC   → orario
 *   Emoji_NPC    → emoji
 *   ID_Luogo     → luogo_id
 *   Dialogo_NPC  → dialogo
 */
export const fetchNpcsFromFirestore = async (): Promise<NpcRecord[]> => {
  if (_npcsCaricati) return NPCS;
  try {
    const snap = await getDocs(query(collection(db, "Npc")));
    const fetched: NpcRecord[] = [];

    snap.forEach((doc) => {
      const d = doc.data();
      const id = doc.id;

      // Tipo: normalizza a union consentita; fallback "Dialogo"
      const tipoRaw = (d.Tipo_NPC ?? d.tipo ?? "Dialogo") as string;
      const tipoValidi = ["Negozio", "Servizio", "Dialogo", "Quest"];
      const tipo = tipoValidi.includes(tipoRaw)
        ? (tipoRaw as NpcRecord["tipo"])
        : "Dialogo";

      fetched.push({
        id,
        nome:     d.Nome_NPC    ?? d.nome    ?? id,
        ruolo:    d.Ruolo_NPC   ?? d.ruolo   ?? "",
        tipo,
        orario:   d.Orario_NPC  ?? d.orario  ?? "Sempre",
        emoji:    d.Emoji_NPC   ?? d.emoji   ?? "🧑",
        luogo_id: d.ID_Luogo    ?? d.luogo_id ?? "Loc_0002",
        dialogo:  d.Dialogo_NPC ?? d.dialogo ?? "",
        // Inietta l'asset locale se disponibile per questo NPC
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

export const ELEMENTI_EMOJI: Record<string, string> = {
  Luce:    "☀️",
  Ombra:   "🌑",
  Fuoco:   "🔥",
  Acqua:   "💧",
  Terra:   "🌿",
  Vento:   "🌪️",
  Tuono:   "⚡",
  Natura:  "🍃",
};
