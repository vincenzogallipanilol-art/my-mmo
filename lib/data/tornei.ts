// ─────────────────────────────────────────────────────────────
// TORNEI — dati statici (V1.0)
// ─────────────────────────────────────────────────────────────

export type TierTorneo = {
  id:            string;
  nome:          string;
  emoji:         string;
  colore:        string;       // colore accent del tier
  livello_min:   number;
  rounds:        number;
  quota_argento: number;       // 0 = gratis
  quota_oro:     number;
  quota_diamanti:number;
  premio_argento:number;
  premio_oro:    number;
  premio_diamanti:number;
  luogo_nemici:  string;       // loc_id da cui pescare le creature
  descrizione:   string;
};

export const TIER_TORNEI: TierTorneo[] = [
  {
    id:             "bronzo",
    nome:           "Torneo di Bronzo",
    emoji:          "🥉",
    colore:         "#CD7F32",
    livello_min:    1,
    rounds:         3,
    quota_argento:  0,
    quota_oro:      0,
    quota_diamanti: 0,
    premio_argento: 500,
    premio_oro:     0,
    premio_diamanti:0,
    luogo_nemici:   "Loc_0002",
    descrizione:    "Aperto a tutti. Tre turni contro le creature di Mythalia.",
  },
  {
    id:             "argento",
    nome:           "Torneo d'Argento",
    emoji:          "🥈",
    colore:         "#C0C0C0",
    livello_min:    5,
    rounds:         5,
    quota_argento:  300,
    quota_oro:      0,
    quota_diamanti: 0,
    premio_argento: 0,
    premio_oro:     80,
    premio_diamanti:0,
    luogo_nemici:   "Loc_0006",
    descrizione:    "Cinque turni. Creature di Aethelgard.",
  },
  {
    id:             "oro",
    nome:           "Torneo d'Oro",
    emoji:          "🥇",
    colore:         "#D4AF37",
    livello_min:    10,
    rounds:         7,
    quota_argento:  0,
    quota_oro:      50,
    quota_diamanti: 0,
    premio_argento: 0,
    premio_oro:     300,
    premio_diamanti:5,
    luogo_nemici:   "Loc_0017",
    descrizione:    "Sette turni. Creature dell'Abisso Vesper.",
  },
  {
    id:             "diamante",
    nome:           "Torneo di Diamante",
    emoji:          "💎",
    colore:         "#74C0FC",
    livello_min:    20,
    rounds:         10,
    quota_argento:  0,
    quota_oro:      150,
    quota_diamanti: 0,
    premio_argento: 0,
    premio_oro:     500,
    premio_diamanti:30,
    luogo_nemici:   "Loc_0004",
    descrizione:    "Dieci turni. Le creature di Nox-Calyx non fanno sconti.",
  },
  {
    id:             "platino",
    nome:           "Torneo di Platino",
    emoji:          "🏆",
    colore:         "#E8E8E8",
    livello_min:    35,
    rounds:         15,
    quota_argento:  0,
    quota_oro:      500,
    quota_diamanti: 10,
    premio_argento: 0,
    premio_oro:     0,
    premio_diamanti:150,
    luogo_nemici:   "Loc_0015",
    descrizione:    "Quindici turni. Solo i migliori sopravvivono a Drakon-Spire.",
  },
];

export function getTierById(id: string): TierTorneo | undefined {
  return TIER_TORNEI.find(t => t.id === id);
}