// ─────────────────────────────────────────────────────────────
// LAVORI — dati statici (V1.0)
// ─────────────────────────────────────────────────────────────

export type TipoLavoro = "attivo" | "passivo";

export type Lavoro = {
  id:               string;
  nome:             string;
  emoji:            string;
  tipo:             TipoLavoro; // attivo = breve, passivo = AFK lungo
  descrizione:      string;
  durata_minuti:    number;
  livello_min:      number;
  paga_argento:     number;
  paga_oro:         number;
  paga_item_id:     string | null; // item consegnato come compenso
  paga_item_qty:    number;
  luogo_id:         string;        // dove si svolge il lavoro
};

export const LAVORI: Lavoro[] = [

  // ── ATTIVI (breve durata, si porta un compenso in valuta) ──────────
  {
    id:            "job_guardia",
    nome:          "Guardia Cittadina",
    emoji:         "🛡️",
    tipo:          "attivo",
    descrizione:   "Pattuglia le mura di Mythalia. Lavoro regolare, paga sicura.",
    durata_minuti: 5,
    livello_min:   1,
    paga_argento:  150,
    paga_oro:      0,
    paga_item_id:  null,
    paga_item_qty: 0,
    luogo_id:      "Loc_0002",
  },
  {
    id:            "job_corriere",
    nome:          "Corriere Postale",
    emoji:         "📜",
    tipo:          "attivo",
    descrizione:   "Consegna lettere e pacchi tra le città. Veloce e discreto.",
    durata_minuti: 10,
    livello_min:   1,
    paga_argento:  280,
    paga_oro:      0,
    paga_item_id:  null,
    paga_item_qty: 0,
    luogo_id:      "Loc_0002",
  },
  {
    id:            "job_pescatore",
    nome:          "Pescatore",
    emoji:         "🎣",
    tipo:          "attivo",
    descrizione:   "Pesca nelle acque di Riva June. Pesce fresco e qualche moneta.",
    durata_minuti: 15,
    livello_min:   1,
    paga_argento:  400,
    paga_oro:      0,
    paga_item_id:  "erba_medicinale", // placeholder — sostituisci con item_pesce quando creato
    paga_item_qty: 1,
    luogo_id:      "Loc_0005",
  },
  {
    id:            "job_mercante",
    nome:          "Assistente Mercante",
    emoji:         "💼",
    tipo:          "attivo",
    descrizione:   "Gestisce scorte e contratti per il Consorzio di Riva June.",
    durata_minuti: 30,
    livello_min:   5,
    paga_argento:  700,
    paga_oro:      0,
    paga_item_id:  null,
    paga_item_qty: 0,
    luogo_id:      "Loc_0005",
  },
  {
    id:            "job_cavaliere",
    nome:          "Cavaliere della Legione",
    emoji:         "⚔️",
    tipo:          "attivo",
    descrizione:   "Scorta carovane per la Legione d'Acciaio. Rischio alto, paga alta.",
    durata_minuti: 20,
    livello_min:   8,
    paga_argento:  0,
    paga_oro:      5,
    paga_item_id:  null,
    paga_item_qty: 0,
    luogo_id:      "Loc_0001",
  },

  // ── PASSIVI (durata AFK lunga, si ottengono materiali) ─────────────
  {
    id:            "job_minatore",
    nome:          "Minatore",
    emoji:         "⛏️",
    tipo:          "passivo",
    descrizione:   "Scava nelle gallerie di Iron-Bastion. Torna dopo 45 minuti.",
    durata_minuti: 45,
    livello_min:   3,
    paga_argento:  0,
    paga_oro:      0,
    paga_item_id:  "minerale_grezzo",
    paga_item_qty: 3,
    luogo_id:      "Loc_0001",
  },
  {
    id:            "job_boscaiolo",
    nome:          "Boscaiolo",
    emoji:         "🪓",
    tipo:          "passivo",
    descrizione:   "Abbatte alberi nella foresta di Mythalia. Torna dopo 60 minuti.",
    durata_minuti: 60,
    livello_min:   2,
    paga_argento:  0,
    paga_oro:      0,
    paga_item_id:  "legno",
    paga_item_qty: 5,
    luogo_id:      "Loc_0002",
  },
  {
    id:            "job_contadino",
    nome:          "Contadino",
    emoji:         "🌾",
    tipo:          "passivo",
    descrizione:   "Coltiva erbe per il santuario di Luminalis. Torna dopo 90 minuti.",
    durata_minuti: 90,
    livello_min:   1,
    paga_argento:  0,
    paga_oro:      0,
    paga_item_id:  "erba_medicinale",
    paga_item_qty: 4,
    luogo_id:      "Loc_0009",
  },
  {
    id:            "job_fabbro",
    nome:          "Aiuto Fabbro",
    emoji:         "🔨",
    tipo:          "passivo",
    descrizione:   "Assiste il fabbro di Xylos-Vam. Ottieni oro puro dopo 2 ore.",
    durata_minuti: 120,
    livello_min:   10,
    paga_argento:  0,
    paga_oro:      3,
    paga_item_id:  "ingranaggio_antico",
    paga_item_qty: 1,
    luogo_id:      "Loc_0008",
  },
];

export function getLavoroById(id: string): Lavoro | undefined {
  return LAVORI.find(l => l.id === id);
}