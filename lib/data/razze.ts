import { ELEMENTI_BASE } from "./elementi";
import { leggiRaccolta } from "../supabase";

// ─────────────────────────────────────────────────────────────
// TIPO
// ─────────────────────────────────────────────────────────────

export type Razza = {
  id: string;
  nome: string;
  tipo: string;            // Tipo_Razza  (es. "Umanoide", "Bestiale")
  descrizione: string;     // Descrizione_Razza
  elemento: string;        // Elemento_Razza
  for: number;
  int: number;
  vel: number;
  cos: number;             // COS_Razza  (Costituzione = Resistenza)
  luk: number;
  hp: number;
  vigore: number;
  mana: number;
  carico: number;          // non presente in Supabase → default 60
  loc_nascita: string;     // ID_Luogo
  abilita: [string, string, string];
  bonus: string;
  malus: string;
  npc_true: boolean;       // NPC_true
  apparizione_npc: number; // percentuale_Apparizione_NPC
  // Campi esclusivi creature NPC (npc_true === true)
  emoji: string;           // Emoji_Razza
  segno: string;           // segno_zodiacale (solo razze giocabili)
  regione: string;         // regione_razza   (solo razze giocabili)
  completa: boolean;       // false = statistiche non ancora decise: si vede ma non si può creare
};

// ─────────────────────────────────────────────────────────────
// ARRAY GLOBALE — mutable, popolato da fetchRazzeFromSupabase
// ─────────────────────────────────────────────────────────────

export let RAZZE: Razza[] = [];

let _razzeCaricate = false;

/**
 * Carica la collection "Razze" da Supabase e popola RAZZE.
 * Il flag _razzeCaricate evita fetch duplicati su remount.
 * Mapping campi Supabase → TypeScript:
 *   doc.id                      → id
 *   tipo_razza                  → tipo   ("Personaggio" | "Nemico" | "Animale")
 *   nome_razza                  → nome
 *   descrizione_razza           → descrizione
 *   elemento_razza (array)      → elemento (primo elemento)
 *   id_luogo                    → loc_nascita
 *   NPC_true                    → npc_true  (true = razza giocabile, false = nemico)
 *   percentuale_apparizione_npc → apparizione_npc
 *   statistiche.FOR             → for
 *   statistiche.INT             → int
 *   statistiche.VEL             → vel
 *   statistiche.COS             → cos
 *   statistiche.LUK             → luk
 *   statistiche.HP              → hp
 *   statistiche.VIG             → vigore
 *   statistiche.MNA             → mana
 *   abilita (array)             → abilita[0..2]
 *   segno_zodiacale             → segno
 *   regione_razza               → regione
 */
// Carica i dati da Supabase una sola volta e li tiene in memoria
export const fetchRazzeFromSupabase = async (): Promise<Razza[]> => {
  if (_razzeCaricate) return RAZZE;
  try {
    const righe = await leggiRaccolta("Razze");
    const fetched: Razza[] = [];

    righe.forEach((doc) => {
      const d    = doc.dati;
      const stat = d.statistiche ?? {};

      // elemento_razza è un array in Supabase, prendiamo il primo
      const elemento = Array.isArray(d.elemento_razza)
        ? (d.elemento_razza[0] ?? "")
        : (d.elemento_razza ?? "");

      // abilita è un array in Supabase
      const abilita = Array.isArray(d.abilita) ? d.abilita : [];

      fetched.push({
        id:              doc.id,
        nome:            d.nome_razza             ?? doc.id,
        tipo:            d.tipo_razza             ?? "",
        descrizione:     d.descrizione_razza      ?? "",
        elemento,
        loc_nascita:     d.id_luogo               ?? "Loc_0002",
        npc_true:        d.NPC_true === true,
        apparizione_npc: Number(d.percentuale_apparizione_npc ?? 0),
        for:             Number(stat.FOR ?? 1),
        int:             Number(stat.INT ?? 1),
        vel:             Number(stat.VEL ?? 1),
        cos:             Number(stat.COS ?? 1),
        luk:             Number(stat.LUK ?? 1),
        hp:              Number(stat.HP  ?? 50),
        vigore:          Number(stat.VIG ?? 50),
        mana:            Number(stat.MNA ?? 0),
        carico:          60,
        abilita:         [String(abilita[0] ?? ""), String(abilita[1] ?? ""), String(abilita[2] ?? "")] as [string, string, string],
        bonus:           d.bonus_razza  ?? "",
        malus:           d.malus_razza  ?? "",
        // emoji non presente in Supabase — fallback generico
        emoji:           d.emoji_razza ?? "👾",
        segno:           d.segno_zodiacale ?? "",
        regione:         d.regione_razza   ?? "",
        completa:        d.statistiche != null,
      });
    });

    RAZZE = fetched;
    _razzeCaricate = true;
    return RAZZE;
  } catch (error) {
    console.error("Errore fetch Razze:", error);
    return RAZZE; // restituisce l'array corrente (anche se vuoto)
  }
};

// ─────────────────────────────────────────────────────────────
// UTILITY
// ─────────────────────────────────────────────────────────────

// Cerca una razza dal suo ID
export function getRazzaById(id: string): Razza | undefined {
  return RAZZE.find((r) => r.id === id);
}

// Elementi delle razze scritti con un nome diverso da quello degli elementi magici
const ELEMENTI_RAZZA: Record<string, string> = { Aria: "Vento", Ombra: "Oscurità" };

// Restituisce l'elemento di nascita della razza, con segno, simbolo e colore per la scheda dell'eroe
export function getElementoNascita(idRazza: string): { nome: string; segno: string; emoji: string; colore: string } | null {
  const razza = getRazzaById(idRazza);
  if (!razza?.elemento) return null;
  const el = ELEMENTI_BASE.find((e) => e.nome === (ELEMENTI_RAZZA[razza.elemento] ?? razza.elemento));
  return { nome: razza.elemento, segno: razza.segno, emoji: el?.emoji ?? "✨", colore: el?.colore ?? "#D4AF37" };
}

// Cerca una razza dal suo nome
export function getRazzaByNome(nome: string): Razza | undefined {
  return RAZZE.find((r) => r.nome === nome);
}
