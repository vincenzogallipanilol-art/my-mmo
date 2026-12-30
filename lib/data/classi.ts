// ─────────────────────────────────────────────────────────────
// CLASSI — modo di combattere scelto alla creazione, salvato nel campo "archetipo"
// Le specializzazioni sono solo annunciate: si sceglieranno in gioco
// ─────────────────────────────────────────────────────────────

import type { Ionicons } from "@expo/vector-icons";

export type IdClasse = "mago" | "mischia" | "distanza";
export type Classe = { id: IdClasse; nome: string; descrizione: string; icona: keyof typeof Ionicons.glyphMap; specializzazioni?: string[] };

export const CLASSI: Classe[] = [
  { id: "mago", nome: "Mago", icona: "sparkles", descrizione: "Combatte con la magia e gli elementi.", specializzazioni: ["Necromante", "Evocatore", "Attacco", "Difesa", "Cura"] },
  { id: "mischia", nome: "Corpo a corpo", icona: "shield-half", descrizione: "Affronta il nemico da vicino, con armi e scudo." },
  { id: "distanza", nome: "A distanza", icona: "locate", descrizione: "Colpisce da lontano con archi e armi da lancio." },
];
