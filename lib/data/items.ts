import { leggiRaccolta } from "../supabase";
import { leggiEffetto } from "../logic/pozioni";

// --- TIPI E COSTANTI ---

export type RaritaKey = 
  | "Rovinato" 
  | "Comune" 
  | "Insolito" 
  | "Raro" 
  | "Eletto" 
  | "Nobile" 
  | "Epico" 
  | "Leggendario" 
  | "Etereo" 
  | "Ancestrale";

export const RARITA_COLOR: Record<RaritaKey, string> = {
  Rovinato:    "#708090",
  Comune:      "#BDC3C7",
  Insolito:    "#2ECC71",
  Raro:        "#CD7F32",  // bronzo (era di Eletto)
  Eletto:      "#CC2222",  // rosso
  Nobile:      "#1E90FF",  // blu acceso
  Epico:       "#9B59B6",
  Leggendario: "#F1C40F",
  Etereo:      "#B9F2FF",
  Ancestrale:  "#E0E0E0",
};

export type SlotEquip =
  | "SLOT_ARMA"
  | "SLOT_ELMO"
  | "SLOT_CORAZZA"
  | "SLOT_GUANTI"
  | "SLOT_GAMBALI"
  | "SLOT_STIVALI"
  | "SLOT_SCUDO"
  | "SLOT_ANELLO"
  | "SLOT_COLLANA"
  | "SLOT_CONSUMABILE"
  | "SLOT_MAGIA"
  | "SLOT_ZAINO";

export type Item = {
  id: string;
  nome: string;
  categoria: string;   // Categoria_item dal CSV: "ARMA", "SCUDO", "ELMO", "CORAZZA", "GUANTI", "GAMBALI", "STIVALI", "ANELLO", "COLLANA", "CONSUMABILE", "COLLEZIONABILE", "UTILITA'"
  rarita: RaritaKey;
  descrizione: string;
  prezzo_oro: number;
  prezzo_argento: number;
  prezzo_diamanti: number;
  livello_min: number;
  immagine: string;
  slot_equip: SlotEquip; // Slot_item dal CSV: "SLOT_ARMA", "SLOT_SCUDO", "SLOT_ELMO", ecc.
  slot_item: SlotEquip;

  bonus_for: number;
  bonus_cos: number;
  bonus_vel: number;
  bonus_int: number;
  bonus_luk: number;
  bonus_res: number;
  bonus_hp: number;
  bonus_man: number;
  bonus_vig: number;
  bonus_exp: number;

  cura_hp: number;
  recupero_mana: number;
  recupero_vigore: number;

  consumabile: boolean;
  emoji: string;
  effetto: string;
  tipo_mano: "1H" | "2H" | string;
  tipo_uso?: string;
  iniziale?: boolean;  // vestito di partenza: non si trova nei negozi e si vende a monete d'oro
};

export type ItemInventario = {
  id_item: string;
  quantita: number;
  assicurato: boolean;
};

// ── Icona base per categoria (stile slot equipaggiamento) ──────────────────
export const CATEGORIA_ICON: Record<string, string> = {
  ARMA:           "🗡️",
  SCUDO:          "🛡️",
  ELMO:           "🪖",
  CORAZZA:        "🦺",
  GUANTI:         "🧤",
  GAMBALI:        "🦵",
  STIVALI:        "👢",
  ANELLO:         "💍",
  COLLANA:        "📿",
  CONSUMABILE:    "🧪",
  COLLEZIONABILE: "💎",
  "UTILITA'":     "🔧",
  UTILITA:        "🔧",
};

/** Restituisce l'icona base della categoria; fallback 📦 */
export function getCategoriaIcon(categoria: string): string {
  return CATEGORIA_ICON[categoria.toUpperCase().trim()] ?? "📦";
}

// Parole nel nome che danno un'icona più precisa di quella della categoria: vince la prima trovata
const ICONE_NOME: [RegExp, string][] = [
  [/\b(arco|balestra)\b/, "🏹"], [/\bascia\b/, "🪓"], [/\bbastone\b/, "🪄"], [/\b(martello|mazza)\b/, "🔨"], [/\blancia\b/, "🔱"],
  [/\b(grimorio|libro)\b/, "📖"], [/\b(sfera|globo)\b/, "🔮"], [/\bcuore\b/, "❤️"], [/\bdiario\b/, "📔"],
  [/\bspada\b/, "🗡️"], [/\bcandela\b/, "🕯️"], [/\blanterna\b/, "🏮"], [/\berba\b/, "🌿"], [/\bchiave\b/, "🗝️"],
  [/\bmappa\b/, "🗺️"], [/\bpergamena\b/, "📜"], [/\bpiuma\b/, "🪶"], [/\blingotto\b/, "🧱"], [/\bborsa\b/, "💰"], [/\bmoneta\b/, "🪙"],
  [/\b(osso|ossa)\b/, "🦴"], [/\bcranio\b/, "💀"], [/\bdente\b/, "🦷"], [/\buovo\b/, "🥚"], [/\bcorno\b/, "📯"], [/\bartiglio\b/, "🐾"],
  [/\bscaglia\b/, "🐉"], [/\bpelle\b/, "🐺"], [/\bmantello\b/, "🧥"], [/\bocchiali\b/, "🥽"], [/\bmedaglione\b/, "🏅"],
  [/\borologio\b/, "⌚"], [/\btelescopio\b/, "🔭"], [/\bcompasso\b/, "🧭"], [/\bingranaggio\b/, "⚙️"], [/\bscacchiere\b/, "♟️"],
  [/\b(carillon|arpa)\b/, "🎵"], [/\bbambola\b/, "🧸"], [/\bstatunetta\b/, "🗿"], [/\bmodellino\b/, "🏰"], [/\bsigillo\b/, "🔖"],
  [/\bspecchio\b/, "🪞"], [/\brosa\b/, "🌹"], [/\bboccale\b/, "🍺"], [/\bcalice\b/, "🏆"], [/\bmurales\b/, "🖼️"], [/\bportale\b/, "🌀"],
  [/\bferro\b/, "🔩"], [/\bstelle\b/, "✨"], [/\bfuoco\b/, "🔥"], [/\bvuoto\b/, "🌌"], [/\blacrima\b/, "💧"], [/\bfiala\b/, "🧪"],
  [/\bpietra\b/, "🪨"], [/\bpane\b/, "🍞"], [/\bacqua\b/, "💧"], [/\bbalsamo\b/, "🧴"],
];
// Lo stesso per i vestiti, dove parole come "ferro" o "drago" indicano solo il materiale
const ICONE_VESTITI: Record<string, [RegExp, string][]> = {
  ELMO:    [[/\b(corona|tiara|diadema)\b/, "👑"], [/\b(maschera|volto)\b/, "🎭"], [/\b(cappuccio|cappello|copricapo|cuffia|bandana|fascia|cercine)\b/, "🧢"]],
  CORAZZA: [[/\b(tunica|veste|camicia|abito|casacca|farsetto|gubba)\b/, "👕"], [/\b(mantello|manto|giacca|gilet)\b/, "🧥"]],
  GAMBALI: [[/\b(pantaloni|braghe|brache|calze|gonna|gonnellino)\b/, "👖"]],
  STIVALI: [[/\bsandali\b/, "🩴"], [/\bscarpe\b/, "👞"]],
};
const CATEGORIE_CON_NOME = ["ARMA", "COLLEZIONABILE", "CONSUMABILE", "UTILITA'", "UTILITA"];

/** Restituisce l'icona di un oggetto: quella nel database, poi quella del nome, poi quella della categoria */
export function getIconaItem(item: { nome?: string; categoria?: string; emoji?: string }): string {
  if (item.emoji) return item.emoji;
  const categoria = (item.categoria ?? "").toUpperCase().trim(), nome = (item.nome ?? "").toLowerCase();
  const trovata = (CATEGORIE_CON_NOME.includes(categoria) ? ICONE_NOME : ICONE_VESTITI[categoria])?.find(([parola]) => parola.test(nome));
  return trovata?.[1] ?? getCategoriaIcon(categoria);
}

// --- LOGICA DI CARICAMENTO ---

export let ITEMS: Item[] = [];

// Flag: impedisce duplicazioni se fetchItemsFromSupabase viene richiamata
// più volte (cambio schermata, remount, ecc.)
let _itemsCaricati = false;

// Carica i dati da Supabase una sola volta e li tiene in memoria
export const fetchItemsFromSupabase = async (): Promise<Item[]> => {
  if (_itemsCaricati) return ITEMS;
  try {
    const righe = await leggiRaccolta("Items");

    const fetchedItems: Item[] = [];
    righe.forEach((doc) => {
      const d = doc.dati;
      const consumabile = d.Consumabile === 1 || d.Consumabile === true || d.Consumabile === "1";
      const cura = consumabile ? leggiEffetto(d.Descrizione_item ?? "") : null; // nel database la cura è scritta solo nella descrizione

      // Rimuove prefisso numerico dalla rarità (es. "1 Rovinato" → "Rovinato")
      let raritaRaw = d.Rarita_item || "Comune";
      const raritaPulita = raritaRaw.replace(/^[0-9]\s+/, "").trim() as RaritaKey;

      fetchedItems.push({
        id:               doc.id,
        nome:             d.Nome_item ?? "",
        // Categoria_item dal CSV: "ARMA", "SCUDO", "ELMO", ecc.
        categoria:        (d.Categoria_item ?? "").toUpperCase().trim(),
        rarita:           raritaPulita,
        descrizione:      d.Descrizione_item ?? "",
        prezzo_argento:   Number(d.Valore_argento || 0),
        prezzo_oro:       Number(d.Valore_oro || 0),
        prezzo_diamanti:  Number(d.Valore_diamanti || 0),
        livello_min:      Number(d.Livello_minimo || 1),
        immagine:         d["itm.png"] || "",
        // Slot_item dal CSV: "SLOT_ARMA", "SLOT_SCUDO", "SLOT_ELMO", ecc.
        slot_equip:       (d.Slot_item ?? "SLOT_ZAINO") as SlotEquip,
        slot_item:        (d.Slot_item ?? "SLOT_ZAINO") as SlotEquip,
        emoji:            d.Emoji_item || "",
        effetto:          d.Effetto_item || (consumabile ? d.Descrizione_item : "") || "",

        bonus_for: Number(d.Bonus_FOR || 0),
        bonus_cos: Number(d.Bonus_COS || 0),
        bonus_vel: Number(d.Bonus_VEL || 0),
        bonus_int: Number(d.Bonus_INT || 0),
        bonus_luk: Number(d.Bonus_LUK || 0),
        bonus_res: Number(d.Bonus_RES || 0),
        bonus_hp:  Number(d.Bonus_HP  || 0),
        bonus_man: Number(d.Bonus_MAN || 0),
        bonus_vig: Number(d.Bonus_VIG || 0),
        bonus_exp: Number(d.Bonus_EXP || 0),

        cura_hp:          Number(d.Cura_HP         || cura?.hp     || 0),
        recupero_mana:    Number(d.Recupero_Mana   || cura?.mana   || 0),
        recupero_vigore:  Number(d.Recupero_Vigore || cura?.vigore || 0),
        tipo_mano:        d.Tipo_mano || "1H",

        consumabile,
        iniziale:    d.Iniziale === 1,
      } as Item);
    });

    ITEMS = fetchedItems;
    _itemsCaricati = true;
    console.log(`📦 Database caricato: ${ITEMS.length} item pronti.`);
    return ITEMS;
  } catch (error) {
    console.error("Errore fetch ITEMS:", error);
    return [];
  }
};

// Ricavo della vendita: i vestiti iniziali valgono monete d'oro, tutto il resto argento
export function ricavoVendita(item: Item): { oro: number; argento: number; testo: string } {
  return item.iniziale
    ? { oro: item.prezzo_oro, argento: 0, testo: `${item.prezzo_oro} moneta d'oro` }
    : { oro: 0, argento: item.prezzo_oro, testo: `${item.prezzo_oro} Ag` };
}

// Cerca un oggetto dal suo ID
export function getItemById(id: string): Item | undefined {
  return ITEMS.find((i) => i.id === id);
}

// --- CONFIGURAZIONE SLOT ---

export type EquipSlots = {
  Arma:    string | null;
  Arma_Dx: string | null;
  Arma_Sx: string | null;
  Elmo:    string | null;
  Corazza: string | null;
  Guanti:  string | null;
  Gambali: string | null;
  Stivali: string | null;
  Anello:  string | null;
  Collana: string | null;
};

// Mappa Slot_item (dal CSV/Supabase) → chiave di EquipSlots
export const SLOT_MAP: Record<string, keyof EquipSlots> = {
  SLOT_ARMA:    "Arma_Dx",
  SLOT_SCUDO:   "Arma_Sx",
  SLOT_ELMO:    "Elmo",
  SLOT_CORAZZA: "Corazza",
  SLOT_GUANTI:  "Guanti",
  SLOT_GAMBALI: "Gambali",
  SLOT_STIVALI: "Stivali",
  SLOT_ANELLO:  "Anello",
  SLOT_COLLANA: "Collana",
};

export const EQUIP_VUOTO: EquipSlots = {
  Arma:    null,
  Arma_Dx: null,
  Arma_Sx: null,
  Elmo:    null,
  Corazza: null,
  Guanti:  null,
  Gambali: null,
  Stivali: null,
  Anello:  null,
  Collana: null,
};