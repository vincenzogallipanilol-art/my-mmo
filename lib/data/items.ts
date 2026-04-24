export type RaritaKey = "Rovinato" | "Temprato" | "Eletto" | "Nobile" | "Regale" | "Etereo" | "Ancestrale";

export const RARITA_COLOR: Record<RaritaKey, string> = {
  Rovinato:   "#708090",
  Temprato:   "#43464B",
  Eletto:     "#CD7F32",
  Nobile:     "#C0C0C0",
  Regale:     "#D4AF37",
  Etereo:     "#B9F2FF",
  Ancestrale: "#E0E0E0",
};

export type SlotEquip =
  | "Slot_Arma_Dx"
  | "Slot_Arma_Sx"
  | "Slot_Elmo"
  | "Slot_Corazza"
  | "Slot_Guanti"
  | "Slot_Gambali"
  | "Slot_Stivali"
  | "Slot_Anello"
  | "Slot_Collana"
  | "Slot_Consumabile"
  | "Slot_Magia";

export type Item = {
  id: string;
  nome: string;
  categoria: string;
  rarita: RaritaKey;
  colore: string;
  prezzo_oro: number;
  effetto: string;
  emoji: string;
  slot_equip: SlotEquip;
  consumabile: boolean;
  tipo_uso: "Equipaggia" | "Usa" | "Nessuno";
  tipo_mano?: "1H" | "2H";
  bonus_for?: number;
  bonus_int?: number;
  bonus_vel?: number;
  bonus_res?: number;
  bonus_luk?: number;
  recupero_fame?: number;
  cura_hp?: number;
  recupero_mana?: number;
  recupero_vigore?: number;
};

export const ITEMS: Item[] = [
  {
    id: "itm_01", nome: "Pane del Viandante", categoria: "Cibo",
    rarita: "Rovinato", colore: "#A0522D", prezzo_oro: 50,
    effetto: "Recupera Fame 10h", emoji: "🍞",
    slot_equip: "Slot_Consumabile", consumabile: true, tipo_uso: "Usa",
    recupero_fame: 36000,
  },
  {
    id: "itm_02", nome: "Pozione Vita Piccola", categoria: "Pozione",
    rarita: "Temprato", colore: "#FF4444", prezzo_oro: 200,
    effetto: "Cura HP 50", emoji: "🧪",
    slot_equip: "Slot_Consumabile", consumabile: true, tipo_uso: "Usa",
    cura_hp: 50,
  },
  {
    id: "itm_03", nome: "Pozione Mana", categoria: "Pozione",
    rarita: "Temprato", colore: "#4444FF", prezzo_oro: 200,
    effetto: "Recupera Mana 30", emoji: "💙",
    slot_equip: "Slot_Consumabile", consumabile: true, tipo_uso: "Usa",
    recupero_mana: 30,
  },
  {
    id: "itm_14", nome: "Pozione Vigore", categoria: "Pozione",
    rarita: "Temprato", colore: "#F4D03F", prezzo_oro: 150,
    effetto: "Recupera Vigore 30", emoji: "⚡",
    slot_equip: "Slot_Consumabile", consumabile: true, tipo_uso: "Usa",
    recupero_vigore: 30,
  },
  {
    id: "itm_04", nome: "Elmo di Cuoio", categoria: "Armatura_Testa",
    rarita: "Rovinato", colore: "#8B6914", prezzo_oro: 150,
    effetto: "+2 RES", emoji: "🪖",
    slot_equip: "Slot_Elmo", consumabile: false, tipo_uso: "Equipaggia",
    bonus_res: 2,
  },
  {
    id: "itm_05", nome: "Corazza di Cuoio", categoria: "Armatura_Torso",
    rarita: "Rovinato", colore: "#8B6914", prezzo_oro: 300,
    effetto: "+3 RES", emoji: "🛡️",
    slot_equip: "Slot_Corazza", consumabile: false, tipo_uso: "Equipaggia",
    bonus_res: 3,
  },
  {
    id: "itm_09", nome: "Anello di Ferro", categoria: "Accessorio_Anello",
    rarita: "Temprato", colore: "#808080", prezzo_oro: 500,
    effetto: "+2 FOR", emoji: "💍",
    slot_equip: "Slot_Anello", consumabile: false, tipo_uso: "Equipaggia",
    bonus_for: 2,
  },
  {
    id: "itm_10", nome: "Collana Argentata", categoria: "Accessorio_Collana",
    rarita: "Temprato", colore: "#C0C0C0", prezzo_oro: 800,
    effetto: "+2 INT", emoji: "📿",
    slot_equip: "Slot_Collana", consumabile: false, tipo_uso: "Equipaggia",
    bonus_int: 2,
  },
  {
    id: "itm_11", nome: "Spada Corta", categoria: "Arma_1H",
    rarita: "Rovinato", colore: "#708090", prezzo_oro: 400,
    effetto: "+3 ATK", emoji: "🗡️",
    slot_equip: "Slot_Arma_Dx", consumabile: false, tipo_uso: "Equipaggia",
    tipo_mano: "1H", bonus_for: 3,
  },
  {
    id: "itm_12", nome: "Bastone Arcano", categoria: "Arma_2H",
    rarita: "Temprato", colore: "#9B59B6", prezzo_oro: 700,
    effetto: "+5 INT", emoji: "🪄",
    slot_equip: "Slot_Arma_Dx", consumabile: false, tipo_uso: "Equipaggia",
    tipo_mano: "2H", bonus_int: 5,
  },
  {
    id: "itm_13", nome: "Stivali di Cuoio", categoria: "Armatura_Piedi",
    rarita: "Rovinato", colore: "#8B6914", prezzo_oro: 120,
    effetto: "+1 VEL", emoji: "👢",
    slot_equip: "Slot_Stivali", consumabile: false, tipo_uso: "Equipaggia",
    bonus_vel: 1,
  },
];

export function getItemById(id: string): Item | undefined {
  return ITEMS.find((i) => i.id === id);
}

export const SLOT_MAP: Record<string, keyof EquipSlots> = {
  Slot_Arma_Dx: "Arma_Dx",
  Slot_Arma_Sx: "Arma_Sx",
  Slot_Elmo:    "Elmo",
  Slot_Corazza: "Corazza",
  Slot_Guanti:  "Guanti",
  Slot_Gambali: "Gambali",
  Slot_Stivali: "Stivali",
  Slot_Anello:  "Anello",
  Slot_Collana: "Collana",
};

export type EquipSlots = {
  Arma_Dx:  string | null;
  Arma_Sx:  string | null;
  Elmo:     string | null;
  Corazza:  string | null;
  Guanti:   string | null;
  Gambali:  string | null;
  Stivali:  string | null;
  Anello:   string | null;
  Collana:  string | null;
};

export const EQUIP_VUOTO: EquipSlots = {
  Arma_Dx: null, Arma_Sx: null, Elmo: null, Corazza: null,
  Guanti: null, Gambali: null, Stivali: null, Anello: null, Collana: null,
};

export type ItemInventario = {
  id_item: string;
  quantita: number;
  assicurato: boolean;
};
