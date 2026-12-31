// ─────────────────────────────────────────────────────────────
// LAVORI — turni offerti dalle bacheche delle città: quanto durano, quanto pagano e in quali regioni si trovano
// ─────────────────────────────────────────────────────────────

export type TipoLavoro = "attivo" | "passivo";
export type StatProva = "for" | "int" | "vel" | "cos" | "luk";

export type Lavoro = {
  id:               string;
  nome:             string;
  emoji:            string;
  tipo:             TipoLavoro;       // attivo = turno breve con prova del dado, passivo = turno lungo (AFK) senza prova
  descrizione:      string;
  durata_minuti:    number;
  livello_min:      number;
  exp:              number;           // esperienza a fine turno
  stat:             StatProva | null; // statistica che aiuta nella prova; null se non c'è prova
  paga_argento:     number;
  paga_oro:         number;
  paga_item_id:     string | null;    // oggetto consegnato come compenso
  paga_item_qty:    number;
  luogo_id:         string;           // luogo d'origine del mestiere
  regioni:          string[];         // regioni le cui bacheche lo offrono
};

export const LAVORI: Lavoro[] = [
  {
    id: "job_guardia", nome: "Guardia Cittadina", emoji: "🛡️", tipo: "attivo",
    descrizione: "Pattuglia le mura e tiene d'occhio le porte. Lavoro regolare, paga sicura.",
    durata_minuti: 5, livello_min: 1, exp: 8, stat: "for",
    paga_argento: 150, paga_oro: 0, paga_item_id: null, paga_item_qty: 0,
    luogo_id: "Loc_0002", regioni: ["Mythalia", "Luminalis", "Karak-Zul", "Zenith-Atra", "Helion-Oasis", "Terre Selvagge", "Nox-Calyx", "Eclissia"],
  },
  {
    id: "job_corriere", nome: "Corriere Postale", emoji: "📜", tipo: "attivo",
    descrizione: "Consegna lettere e pacchi tra le città. Veloce e discreto.",
    durata_minuti: 10, livello_min: 1, exp: 14, stat: "vel",
    paga_argento: 280, paga_oro: 0, paga_item_id: null, paga_item_qty: 0,
    luogo_id: "Loc_0002", regioni: ["Mythalia", "Sirusei", "Aethelgard", "Elowen-Vale", "Terre Selvagge", "Xylos-Vam", "Iron-Bastion"],
  },
  {
    id: "job_pescatore", nome: "Pescatore", emoji: "🎣", tipo: "attivo",
    descrizione: "Getta le reti all'alba e raccoglie le erbe della riva.",
    durata_minuti: 15, livello_min: 1, exp: 20, stat: "luk",
    paga_argento: 400, paga_oro: 0, paga_item_id: "erba_medicinale", paga_item_qty: 1,
    luogo_id: "Loc_0005", regioni: ["Riva June", "Obsidian-Bay", "Sirusei"],
  },
  {
    id: "job_scriba", nome: "Scriba", emoji: "🪶", tipo: "attivo",
    descrizione: "Copia registri e contratti con una grafia ordinata.",
    durata_minuti: 10, livello_min: 1, exp: 15, stat: "int",
    paga_argento: 270, paga_oro: 0, paga_item_id: null, paga_item_qty: 0,
    luogo_id: "Loc_0014", regioni: ["Astrum-Nadir", "Eclissia", "Luminalis", "Sirusei"],
  },
  {
    id: "job_muratore", nome: "Muratore", emoji: "🧱", tipo: "attivo",
    descrizione: "Ripara mura e tetti prima che arrivi il maltempo.",
    durata_minuti: 15, livello_min: 2, exp: 21, stat: "cos",
    paga_argento: 410, paga_oro: 0, paga_item_id: null, paga_item_qty: 0,
    luogo_id: "Loc_0012", regioni: ["Zenith-Atra", "Xylos-Vam", "Astrum-Nadir", "Karak-Zul", "Eclissia", "Obsidian-Bay"],
  },
  {
    id: "job_oste", nome: "Aiuto Oste", emoji: "🍺", tipo: "attivo",
    descrizione: "Serve ai tavoli, ascolta storie e tiene buoni i clienti.",
    durata_minuti: 10, livello_min: 3, exp: 16, stat: "luk",
    paga_argento: 300, paga_oro: 0, paga_item_id: null, paga_item_qty: 0,
    luogo_id: "Loc_0006", regioni: ["Aethelgard", "Riva June", "Iron-Bastion", "Elowen-Vale", "Terre Selvagge", "Helion-Oasis", "Nox-Calyx"],
  },
  {
    id: "job_mercante", nome: "Assistente Mercante", emoji: "💼", tipo: "attivo",
    descrizione: "Gestisce scorte e contratti per il Consorzio.",
    durata_minuti: 30, livello_min: 5, exp: 45, stat: "int",
    paga_argento: 850, paga_oro: 0, paga_item_id: null, paga_item_qty: 0,
    luogo_id: "Loc_0005", regioni: ["Riva June", "Helion-Oasis", "Obsidian-Bay", "Astrum-Nadir"],
  },
  {
    id: "job_cavaliere", nome: "Cavaliere della Legione", emoji: "⚔️", tipo: "attivo",
    descrizione: "Scorta le carovane per la Legione d'Acciaio. Lavoro da veterani.",
    durata_minuti: 20, livello_min: 8, exp: 40, stat: "for",
    paga_argento: 150, paga_oro: 1, paga_item_id: null, paga_item_qty: 0,
    luogo_id: "Loc_0001", regioni: ["Iron-Bastion", "Zenith-Atra", "Mythalia"],
  },
  {
    id: "job_contadino", nome: "Contadino", emoji: "🌾", tipo: "passivo",
    descrizione: "Coltiva i campi e le erbe del santuario.",
    durata_minuti: 90, livello_min: 1, exp: 35, stat: null,
    paga_argento: 250, paga_oro: 0, paga_item_id: "erba_medicinale", paga_item_qty: 4,
    luogo_id: "Loc_0009", regioni: ["Luminalis", "Riva June", "Elowen-Vale", "Terre Selvagge", "Helion-Oasis"],
  },
  {
    id: "job_erborista", nome: "Erborista", emoji: "🌿", tipo: "passivo",
    descrizione: "Cerca radici ed erbe nell'umido e le mette a seccare.",
    durata_minuti: 60, livello_min: 1, exp: 25, stat: null,
    paga_argento: 150, paga_oro: 0, paga_item_id: "erba_medicinale", paga_item_qty: 3,
    luogo_id: "Loc_0004", regioni: ["Nox-Calyx", "Xylos-Vam", "Obsidian-Bay", "Eclissia", "Astrum-Nadir", "Sirusei"],
  },
  {
    id: "job_boscaiolo", nome: "Boscaiolo", emoji: "🪓", tipo: "passivo",
    descrizione: "Abbatte e spacca gli alberi segnati dal guardaboschi.",
    durata_minuti: 60, livello_min: 2, exp: 28, stat: null,
    paga_argento: 150, paga_oro: 0, paga_item_id: "legno", paga_item_qty: 5,
    luogo_id: "Loc_0002", regioni: ["Mythalia", "Aethelgard", "Elowen-Vale", "Xylos-Vam", "Karak-Zul"],
  },
  {
    id: "job_cacciatore", nome: "Cacciatore", emoji: "🏹", tipo: "passivo",
    descrizione: "Segue le tracce per ore e porta le pelli al conciatore.",
    durata_minuti: 75, livello_min: 3, exp: 38, stat: null,
    paga_argento: 200, paga_oro: 0, paga_item_id: "pelle_animale", paga_item_qty: 2,
    luogo_id: "Loc_0007", regioni: ["Helion-Oasis", "Terre Selvagge", "Nox-Calyx", "Zenith-Atra", "Aethelgard"],
  },
  {
    id: "job_minatore", nome: "Minatore", emoji: "⛏️", tipo: "passivo",
    descrizione: "Scava nelle gallerie sotto la montagna.",
    durata_minuti: 45, livello_min: 3, exp: 26, stat: null,
    paga_argento: 120, paga_oro: 0, paga_item_id: "minerale_grezzo", paga_item_qty: 3,
    luogo_id: "Loc_0001", regioni: ["Iron-Bastion", "Karak-Zul", "Astrum-Nadir", "Zenith-Atra"],
  },
  {
    id: "job_fabbro", nome: "Aiuto Fabbro", emoji: "🔨", tipo: "passivo",
    descrizione: "Tiene viva la forgia e recupera pezzi dai vecchi congegni.",
    durata_minuti: 120, livello_min: 10, exp: 80, stat: null,
    paga_argento: 0, paga_oro: 1, paga_item_id: "Itm_0153", paga_item_qty: 1,
    luogo_id: "Loc_0008", regioni: ["Xylos-Vam", "Karak-Zul", "Iron-Bastion"],
  },
];

export type Grado = { nome: string; bonus: number }; // bonus: percentuale in più sulla paga

export const GRADI: Grado[] = [
  { nome: "Apprendista", bonus: 0 },
  { nome: "Garzone",     bonus: 10 },
  { nome: "Esperto",     bonus: 20 },
  { nome: "Maestro",     bonus: 35 },
];

// Turni da completare per arrivare a ogni grado: i lavori lunghi ne chiedono meno
export const TURNI_GRADO: Record<TipoLavoro, number[]> = { attivo: [0, 5, 20, 50], passivo: [0, 3, 10, 25] };

// Argento dato al posto di un materiale che non è ancora tra gli oggetti del gioco
export const VALORE_MATERIALE: Record<string, number> = { erba_medicinale: 35, legno: 40, minerale_grezzo: 70, pelle_animale: 80 };

// Cerca un lavoro dal suo id
export function getLavoroById(id: string): Lavoro | undefined {
  return LAVORI.find((l) => l.id === id);
}
