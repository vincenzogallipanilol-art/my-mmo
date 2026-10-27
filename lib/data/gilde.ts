// ─────────────────────────────────────────────────────────────
// GILDE — dati statici (V1.0)
// I bonus vengono applicati UNA VOLTA al momento dell'iscrizione.
// Non è possibile cambiare gilda in V1.0.
// ─────────────────────────────────────────────────────────────

export type BonusGilda = {
  for?: number;
  int?: number;
  vel?: number;
  res?: number;
  luk?: number;
  hp_max?: number;
  mana_max?: number;
  vigore_max?: number;
};

export type Gilda = {
  id:          string;
  nome:        string;
  emoji:       string;
  colore:      string;
  motto:       string;
  descrizione: string;
  bonus:       BonusGilda;
  bonus_label: string;   // testo leggibile del bonus per la UI
  luogo_id:    string;   // sede della gilda
};

export const GILDE: Gilda[] = [
  {
    id:          "guerrieri",
    nome:        "Gilda dei Guerrieri",
    emoji:       "🗡️",
    colore:      "#D63A3A",
    motto:       "Forza e resistenza sopra tutto",
    descrizione: "La gilda più antica. Forgia guerrieri capaci di resistere a qualsiasi tempesta. Chi entra esce più forte — o non esce.",
    bonus:       { for: 2, res: 1, hp_max: 20 },
    bonus_label: "+2 FOR  +1 RES  +20 HP max",
    luogo_id:    "Loc_0001",
  },
  {
    id:          "maghi",
    nome:        "Gilda dei Maghi",
    emoji:       "🔮",
    colore:      "#9B59B6",
    motto:       "La magia governa il mondo",
    descrizione: "La conoscenza è potere. La Gilda dei Maghi studia le energie primordiali e le concentra in chi merita di portare il titolo di Mago.",
    bonus:       { int: 3, mana_max: 30 },
    bonus_label: "+3 INT  +30 MANA max",
    luogo_id:    "Loc_0009",
  },
  {
    id:          "ladri",
    nome:        "Gilda dei Ladri",
    emoji:       "🦹",
    colore:      "#F39C12",
    motto:       "Velocità e fortuna sono le nostre armi",
    descrizione: "Non chiedono chi sei né da dove vieni. Se sei veloce abbastanza da entrare, sei abbastanza veloce per servire la Gilda.",
    bonus:       { vel: 2, luk: 2 },
    bonus_label: "+2 VEL  +2 LUK",
    luogo_id:    "Loc_0010",
  },
  {
    id:          "mercanti",
    nome:        "Gilda dei Mercanti",
    emoji:       "⚖️",
    colore:      "#2ECC71",
    motto:       "Il commercio è potere",
    descrizione: "Oro, argento, diamanti — la Gilda dei Mercanti controlla le rotte commerciali di tutto il mondo conosciuto. L'iscrizione apre porte che nessuna spada può aprire.",
    bonus:       { luk: 1, for: 1, int: 1 },
    bonus_label: "+1 FOR  +1 INT  +1 LUK",
    luogo_id:    "Loc_0005",
  },
  {
    id:          "ombre",
    nome:        "Gilda delle Ombre",
    emoji:       "🌑",
    colore:      "#4A4A8A",
    motto:       "L'oscurità è la nostra alleata",
    descrizione: "Non ne parla nessuno. Eppure esistono. Si vocifera che i loro agenti abitino ogni città — che ogni ombra possa essere un loro membro. Unirsi significa sparire.",
    bonus:       { luk: 3, vel: 1, vigore_max: 15 },
    bonus_label: "+3 LUK  +1 VEL  +15 VIGORE max",
    luogo_id:    "Loc_0010",
  },
];

export function getGildaById(id: string): Gilda | undefined {
  return GILDE.find(g => g.id === id);
}