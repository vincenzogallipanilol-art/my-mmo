import { db } from "../firebase";
import { collection, getDocs, query } from "firebase/firestore";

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
  res: number;             // COS_Razza  (Costituzione = Resistenza)
  luk: number;
  hp: number;
  vigore: number;
  mana: number;
  carico: number;          // non presente in Firestore → default 60
  loc_nascita: string;     // ID_Luogo
  abilita: [string, string, string];
  bonus: string;
  malus: string;
  npc_true: boolean;       // NPC_true
  apparizione_npc: number; // %Apparizione_NPC
};

// ─────────────────────────────────────────────────────────────
// ARRAY GLOBALE — mutable, popolato da fetchRazzeFromFirestore
// ─────────────────────────────────────────────────────────────

export let RAZZE: Razza[] = [];

let _razzeCaricate = false;

/**
 * Carica la collection "Razze" da Firestore e popola RAZZE.
 * Il flag _razzeCaricate evita fetch duplicati su remount.
 * Mapping campi Firestore → TypeScript:
 *   Id_Razza         → id          (usato come doc.id)
 *   Tipo_Razza       → tipo
 *   Nome_Razza       → nome
 *   Descrizione_Razza→ descrizione
 *   Elemento_Razza   → elemento
 *   ID_Luogo         → loc_nascita
 *   NPC_true         → npc_true
 *   %Apparizione_NPC → apparizione_npc
 *   FOR_Razza        → for
 *   INT_Razza        → int
 *   VEL_Razza        → vel
 *   COS_Razza        → res
 *   LUK_Razza        → luk
 *   HP_Razza         → hp
 *   VIG_Razza        → vigore
 *   MNA_Razza        → mana
 *   Abilità1_Razza   → abilita[0]
 *   Abilità2_Razza   → abilita[1]
 *   Abilità3_Razza   → abilita[2]
 *   Bonus_Razza      → bonus
 *   Malus_Razza      → malus
 */
export const fetchRazzeFromFirestore = async (): Promise<Razza[]> => {
  if (_razzeCaricate) return RAZZE;
  try {
    const snap = await getDocs(query(collection(db, "Razze")));
    const fetched: Razza[] = [];

    snap.forEach((doc) => {
      const d = doc.data();

      const ab1 = d["Abilità1_Razza"] ?? d["Abilita1_Razza"] ?? d["Abilità_1_Razza"] ?? "";
      const ab2 = d["Abilità2_Razza"] ?? d["Abilita2_Razza"] ?? d["Abilità_2_Razza"] ?? "";
      const ab3 = d["Abilità3_Razza"] ?? d["Abilita3_Razza"] ?? d["Abilità_3_Razza"] ?? "";

      fetched.push({
        id:              doc.id,
        nome:            d.Nome_Razza            ?? doc.id,
        tipo:            d.Tipo_Razza            ?? "",
        descrizione:     d.Descrizione_Razza     ?? "",
        elemento:        d.Elemento_Razza        ?? "",
        loc_nascita:     d.ID_Luogo              ?? "Loc_0002",
        npc_true:        d.NPC_true === true || d.NPC_true === 1 || d.NPC_true === "1",
        apparizione_npc: Number(d["%Apparizione_NPC"] ?? d.Apparizione_NPC ?? 0),
        for:             Number(d.FOR_Razza  ?? 1),
        int:             Number(d.INT_Razza  ?? 1),
        vel:             Number(d.VEL_Razza  ?? 1),
        res:             Number(d.COS_Razza  ?? 1),   // COS → res
        luk:             Number(d.LUK_Razza  ?? 1),
        hp:              Number(d.HP_Razza   ?? 50),
        vigore:          Number(d.VIG_Razza  ?? 50),
        mana:            Number(d.MNA_Razza  ?? 50),
        carico:          Number(d.Carico_Razza ?? d.Carico ?? 60),
        abilita:         [String(ab1), String(ab2), String(ab3)] as [string, string, string],
        bonus:           d.Bonus_Razza  ?? "",
        malus:           d.Malus_Razza  ?? "",
      });
    });

    RAZZE = fetched;
    _razzeCaricate = true;
    console.log(`🧬 Razze caricate: ${RAZZE.length}`);
    return RAZZE;
  } catch (error) {
    console.error("Errore fetch Razze:", error);
    return RAZZE; // restituisce l'array corrente (anche se vuoto)
  }
};

// ─────────────────────────────────────────────────────────────
// UTILITY
// ─────────────────────────────────────────────────────────────

export function getRazzaById(id: string): Razza | undefined {
  return RAZZE.find((r) => r.id === id);
}
