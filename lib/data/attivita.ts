// ─────────────────────────────────────────────────────────────
// ATTIVITÀ — dove si fanno nel mondo forgia, banca, arena, gilda, lavori e raccolta, e quale schermata aprono
// ─────────────────────────────────────────────────────────────

export type SedeCitta = "fucina" | "banca" | "arena" | "gilda" | "bacheca"; // edifici che si trovano nei centri abitati
export type Attivita = SedeCitta | "raccolta";
export type LuogoRaccolta = "foresta" | "montagna" | "galleria";

// "gesto" è l'icona del pulsante nel mondo, "verbo" ciò che legge chi usa la voce dello schermo
export const ATTIVITA: Record<Attivita, { nome: string; schermata: string; gesto: "hammer" | "cash" | "trophy" | "shield-half" | "document-text" | "leaf"; verbo: string }> = {
  fucina:   { nome: "Fucina", schermata: "/menu-principale/World/Crafting", gesto: "hammer", verbo: "Entra nella" },
  banca:    { nome: "Banca", schermata: "/menu-principale/World/Finanza", gesto: "cash", verbo: "Entra nella" },
  arena:    { nome: "Arena", schermata: "/menu-principale/World/Arena", gesto: "trophy", verbo: "Entra nella" },
  gilda:    { nome: "Sede delle gilde", schermata: "/menu-principale/World/Gilde", gesto: "shield-half", verbo: "Entra nella" },
  bacheca:  { nome: "Bacheca dei lavori", schermata: "/menu-principale/World/Lavoro", gesto: "document-text", verbo: "Leggi la" },
  raccolta: { nome: "Raccolta", schermata: "/menu-principale/World/Farming", gesto: "leaf", verbo: "Raccogli:" },
};

// Edifici che ci sono in un villaggio (0), in una città (1) e in una capitale (2)
export const SEDI_PER_GRANDEZZA: SedeCitta[][] = [["bacheca"], ["bacheca", "fucina", "banca"], ["bacheca", "fucina", "banca", "gilda", "arena"]];

// Nome dei punti di raccolta, secondo dove si trovano
export const NOMI_RACCOLTA: Record<LuogoRaccolta, string> = { foresta: "Legna ed erbe", montagna: "Vena di minerale", galleria: "Vena di cristalli" };
