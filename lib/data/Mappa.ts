import { db } from "../firebase";
import { collection, getDocs, query } from "firebase/firestore";

// ─────────────────────────────────────────────────────────────
// TIPO
// ─────────────────────────────────────────────────────────────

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

// ─────────────────────────────────────────────────────────────
// ARRAY GLOBALE — popolato da fetchMappaFromFirestore
// Fallback hardcoded usato finché Firestore non risponde
// ─────────────────────────────────────────────────────────────

export let LUOGHI: Luogo[] = [
  { id: "Loc_0002", nome: "Mythalia",      tipo: "Città",    livello: "1-10",  safe_zone: true,  meteo: "Sereno",     fazione: "Consiglio dei Saggi",  emoji: "✨", elementi: ["Luce", "Vento"],    corruzione: 5,  fedeli: 72, religione: "Ordine della Luce Eterna" },
  { id: "Loc_0001", nome: "Iron-Bastion",  tipo: "Città",    livello: "1-10",  safe_zone: true,  meteo: "Nevoso",     fazione: "Legione d'Acciaio",    emoji: "🏰", elementi: ["Fuoco", "Terra"],   corruzione: 12, fedeli: 45, religione: "Culto del Martello" },
  { id: "Loc_0009", nome: "Luminalis",     tipo: "Città",    livello: "1-5",   safe_zone: true,  meteo: "Luminoso",   fazione: "Santuario Eterno",     emoji: "💫", elementi: ["Luce"],             corruzione: 2,  fedeli: 95, religione: "Santuario Eterno" },
  { id: "Loc_0003", nome: "Sirusei",       tipo: "Città",    livello: "5-15",  safe_zone: true,  meteo: "Piovoso",    fazione: "Gilda degli Artisti",  emoji: "🎭", elementi: ["Acqua", "Vento"],  corruzione: 8,  fedeli: 30, religione: "N/A" },
  { id: "Loc_0005", nome: "Riva June",     tipo: "Città",    livello: "5-15",  safe_zone: true,  meteo: "Ventoso",    fazione: "Consorzio Mercantile", emoji: "⚓", elementi: ["Acqua", "Tuono"],  corruzione: 20, fedeli: 15, religione: "N/A" },
  { id: "Loc_0007", nome: "Helion-Oasis",  tipo: "Città",    livello: "5-15",  safe_zone: true,  meteo: "Torrido",    fazione: "Tribù del Sole",       emoji: "☀️", elementi: ["Fuoco", "Luce"],  corruzione: 10, fedeli: 80, religione: "Tribù del Sole" },
  { id: "Loc_0017", nome: "Abisso Vesper", tipo: "Dungeon",  livello: "5-15",  safe_zone: false, meteo: "Tempestoso", fazione: "N/A",                  emoji: "🕳️", elementi: ["Ombra"],           corruzione: 60, fedeli: 0,  religione: "N/A" },
  { id: "Loc_0006", nome: "Aethelgard",    tipo: "Città",    livello: "10-20", safe_zone: true,  meteo: "Nebbiolino", fazione: "Ordine della Luce",    emoji: "🌅", elementi: ["Luce", "Terra"],   corruzione: 6,  fedeli: 65, religione: "Ordine della Luce" },
  { id: "Loc_0008", nome: "Xylos-Vam",     tipo: "Città",    livello: "10-20", safe_zone: true,  meteo: "Nebbioloso", fazione: "Unione Ingranaggi",    emoji: "⚙️", elementi: ["Terra", "Tuono"], corruzione: 25, fedeli: 10, religione: "N/A" },
  { id: "Loc_0004", nome: "Nox-Calyx",     tipo: "Città",    livello: "20-30", safe_zone: false, meteo: "Tempestoso", fazione: "Culto dell'Abisso",    emoji: "💀", elementi: ["Ombra", "Fuoco"],  corruzione: 85, fedeli: 90, religione: "Culto dell'Abisso" },
  { id: "Loc_0010", nome: "Obsidian-Bay",  tipo: "Città",    livello: "20-30", safe_zone: false, meteo: "Nebbioso",   fazione: "Sindacato Ombra",      emoji: "🌑", elementi: ["Ombra", "Acqua"],  corruzione: 70, fedeli: 20, religione: "N/A" },
  { id: "Loc_0015", nome: "Drakon-Spire",  tipo: "Montagna", livello: "35-45", safe_zone: false, meteo: "Tempestoso", fazione: "N/A",                  emoji: "🏔️", elementi: ["Fuoco", "Tuono"], corruzione: 40, fedeli: 5,  religione: "N/A" },
  { id: "Loc_0019", nome: "Eclissia",      tipo: "Isola",    livello: "30-45", safe_zone: false, meteo: "Temporale",  fazione: "N/A",                  emoji: "🏝️", elementi: ["Acqua", "Vento"],  corruzione: 35, fedeli: 0,  religione: "N/A" },
  { id: "Loc_0018", nome: "Morgul-Tomb",   tipo: "Dungeon",  livello: "50-65", safe_zone: false, meteo: "Buio",       fazione: "N/A",                  emoji: "⚰️", elementi: ["Ombra"],           corruzione: 95, fedeli: 0,  religione: "N/A" },
  { id: "Loc_0016", nome: "Sylvaris",      tipo: "Foresta",  livello: "60-70", safe_zone: false, meteo: "Nuvoloso",   fazione: "N/A",                  emoji: "🌲", elementi: ["Natura", "Vento"], corruzione: 15, fedeli: 0,  religione: "N/A" },
];

let _mappaCaricata = false;

/**
 * Carica la raccolta "Mappa" da Firestore e sostituisce LUOGHI.
 * Se il fetch fallisce, LUOGHI mantiene i valori hardcoded sopra.
 * Mapping campi Firestore → TypeScript:
 *   doc.id                  → id
 *   nome_luogo              → nome
 *   tipo_luogo              → tipo
 *   livello_consigliato     → livello (numero → stringa)
 *   safe_zone               → safe_zone
 *   meteo_default           → meteo
 *   id_fazione_dominante    → fazione
 *   elemento_luogo (array)  → elementi
 *   tasso_corruzione        → corruzione
 *   tasso_fede              → fedeli
 *   emoji / religione       → non presenti in Firestore, mantiene valori hardcoded
 */
export const fetchMappaFromFirestore = async (): Promise<Luogo[]> => {
  if (_mappaCaricata) return LUOGHI;
  try {
    const snap = await getDocs(query(collection(db, "Mappa")));
    if (snap.empty) {
      console.warn("⚠️ Raccolta Mappa vuota — uso dati locali");
      return LUOGHI;
    }

    const tipiValidi = ["Città", "Montagna", "Foresta", "Dungeon", "Isola"];
    const fetched: Luogo[] = [];

    snap.forEach((doc) => {
      const d = doc.data();

      const tipoRaw = (d.tipo_luogo ?? "Città") as string;
      const tipo = tipiValidi.includes(tipoRaw)
        ? (tipoRaw as Luogo["tipo"])
        : "Città";

      const elementiRaw = d.elemento_luogo ?? [];
      const elementi: string[] = Array.isArray(elementiRaw)
        ? elementiRaw
        : String(elementiRaw).split(",").map((s: string) => s.trim()).filter(Boolean);

      // emoji e religione non sono in Firestore: recupera dal fallback hardcoded
      const fallback = LUOGHI.find((l) => l.id === doc.id);

      fetched.push({
        id:          doc.id,
        nome:        d.nome_luogo              ?? doc.id,
        tipo,
        livello:     String(d.livello_consigliato ?? 1),
        safe_zone:   d.safe_zone === true,
        meteo:       d.meteo_default           ?? "Sereno",
        fazione:     d.id_fazione_dominante    ?? "N/A",
        emoji:       fallback?.emoji           ?? "📍",
        elementi,
        corruzione:  Number(d.tasso_corruzione ?? 0),
        fedeli:      Number(d.tasso_fede       ?? 0),
        religione:   fallback?.religione       ?? "N/A",
      });
    });

    LUOGHI = fetched;
    _mappaCaricata = true;
    console.log(`🗺️ Luoghi caricati: ${LUOGHI.length}`);
    return LUOGHI;
  } catch (error) {
    console.error("Errore fetch Mappa:", error);
    return LUOGHI;
  }
};

// ─────────────────────────────────────────────────────────────
// UTILITY
// ─────────────────────────────────────────────────────────────

export function getLuogoById(id: string): Luogo | undefined {
  return LUOGHI.find((l) => l.id === id);
}

export function minLivello(luogo: Luogo): number {
  return parseInt(luogo.livello.split("-")[0], 10) || 1;
}

export const ELEMENTI_EMOJI: Record<string, string> = {
  Luce:   "☀️",
  Ombra:  "🌑",
  Fuoco:  "🔥",
  Acqua:  "💧",
  Terra:  "🌿",
  Vento:  "🌪️",
};