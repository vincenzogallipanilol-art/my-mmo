// ─────────────────────────────────────────────────────────────
// CLASSI — modo di combattere scelto alla creazione, salvato nel campo "archetipo"
// Le specializzazioni sono solo annunciate: si sceglieranno in gioco
// ─────────────────────────────────────────────────────────────

import type { Ionicons } from "@expo/vector-icons";

export type IdClasse = "mago" | "mischia" | "distanza";
// Punti che la classe aggiunge alle statistiche: si sommano a video e in battaglia, non cambiano i dati salvati
export type BonusClasse = { for: number; int: number; vel: number; cos: number; luk: number };
export type Classe = { id: IdClasse; nome: string; descrizione: string; icona: keyof typeof Ionicons.glyphMap; specializzazioni?: string[]; bonus?: BonusClasse };

export const CLASSI: Classe[] = [
  { id: "mago", nome: "Mago", icona: "sparkles", descrizione: "Combatte con la magia e gli elementi.", specializzazioni: ["Necromante", "Evocatore", "Attacco", "Difesa", "Cura"], bonus: { for: 0, int: 2, vel: 0, cos: 0, luk: 0 } },
  { id: "mischia", nome: "Corpo a corpo", icona: "shield-half", descrizione: "Affronta il nemico da vicino, con armi e scudo." },
  { id: "distanza", nome: "A distanza", icona: "locate", descrizione: "Colpisce da lontano con archi e armi da lancio." },
];

const NESSUN_BONUS: BonusClasse = { for: 0, int: 0, vel: 0, cos: 0, luk: 0 };

// Restituisce i punti che la classe del personaggio aggiunge alle statistiche
export function getBonusClasse(archetipo: string | null | undefined): BonusClasse {
  return CLASSI.find((c) => c.id === archetipo)?.bonus ?? NESSUN_BONUS;
}

// Scrive il bonus della classe in forma leggibile, per esempio "+2 INT"
export function leggiBonusClasse(classe: Classe): string {
  return Object.entries(classe.bonus ?? {}).filter(([, v]) => v > 0).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join("  ");
}
