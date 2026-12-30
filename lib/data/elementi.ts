// lib/data/elementi.ts

// Gradi di maestria elementale disponibili nel gioco
export type MaestriaElementale = "Novizio" | "Apprendista" | "Esperto" | "Maestro" | "Leggenda";

// Struttura di un elemento (base o fuso)
export interface Elemento {
  id: string;
  nome: string;
  emoji: string;
  colore: string;
  tipo: "Base" | "Fusione";
  componente_1: string;
  componente_2: string | null;
  livello_max: number;
  id_incantesimo: string;
  resistenza_magica: string;
  vulnerabilita_magica: string;
  bonus_maestria_d: string;
}

// Struttura di uno slot elemento assegnato al personaggio
export interface SlotElemento {
  elemento_id: string;
  livello: number;
}

// Struttura di un'abilità magica legata a un elemento
export interface Magia {
  id: string;
  nome: string;
  descrizione?: string;
  danno_base?: number;
  consumo_mana?: number;
  bonus_attacco_magico: string;
  resistenza_magica: string;
  vulnerabilita_magica: string;
  bonus_maestria_d: string;
}

// Colori associati ai gradi di maestria
export const MAESTRIA_COLORE: Record<MaestriaElementale, string> = {
  Novizio:     "#95A5A6",
  Apprendista: "#27AE60",
  Esperto:     "#3498DB",
  Maestro:     "#9B59B6",
  Leggenda:    "#D4AF37",
};

// Calcola il grado di maestria in base al livello accumulato
export function getMaestria(livello: number): MaestriaElementale {
  if (livello >= 50) return "Leggenda";
  if (livello >= 30) return "Maestro";
  if (livello >= 15) return "Esperto";
  if (livello >= 5)  return "Apprendista";
  return "Novizio";
}

// Database Abilità Magiche legate agli elementi (da foglio Magie/Abilità del xlsx)
export const MAGIE: Magia[] = [
  // Elementi base
  { id: "Fire_Ball",       nome: "Fire Ball",       bonus_attacco_magico: "+5% FOR",      resistenza_magica: "-10% Terra",     vulnerabilita_magica: "+10% Danno da Terra",     bonus_maestria_d: "" },
  { id: "SKL_ICESHIELD",   nome: "Ice Shield",      bonus_attacco_magico: "+5% Mana",     resistenza_magica: "-10% Fuoco",     vulnerabilita_magica: "+10% Danno da Terra",     bonus_maestria_d: "" },
  { id: "SKL_LIGHTNING",   nome: "Lightning",       bonus_attacco_magico: "+5% VEL",      resistenza_magica: "-10% Terra",     vulnerabilita_magica: "+10% Danno da Terra",     bonus_maestria_d: "" },
  { id: "SKL_TERRASLAB",   nome: "Terra Slab",      bonus_attacco_magico: "+5% RES",      resistenza_magica: "-10% Acqua",     vulnerabilita_magica: "+10% Danno da Fuoco",     bonus_maestria_d: "" },
  { id: "SKL_SACREDLUX",   nome: "Sacred Lux",      bonus_attacco_magico: "+5% LUK",      resistenza_magica: "-10% Oscurità",  vulnerabilita_magica: "+10% Danno da Oscurità",  bonus_maestria_d: "" },
  { id: "SKL_SHADOW",      nome: "Shadow",          bonus_attacco_magico: "+5% INT",      resistenza_magica: "-10% Luce",      vulnerabilita_magica: "+10% Danno da Luce",      bonus_maestria_d: "" },
  // Elementi fusi
  { id: "SKL_FULMINE2",    nome: "Fulmine+",        bonus_attacco_magico: "+10% VEL",     resistenza_magica: "-10% Terra",     vulnerabilita_magica: "+15% Danno da Terra",     bonus_maestria_d: "" },
  { id: "SKL_CENERE",      nome: "Cenere",          bonus_attacco_magico: "+8% FOR",      resistenza_magica: "-8% Acqua",      vulnerabilita_magica: "+12% Danno da Acqua",     bonus_maestria_d: "" },
  { id: "SKL_NEBBIA",      nome: "Nebbia",          bonus_attacco_magico: "+5% Schivata", resistenza_magica: "-5% Luce",       vulnerabilita_magica: "+10% Danno da Luce",      bonus_maestria_d: "" },
  { id: "SKL_AURORA",      nome: "Aurora",          bonus_attacco_magico: "+10% Cura",    resistenza_magica: "-10% Oscurità",  vulnerabilita_magica: "+15% Danno da Oscurità",  bonus_maestria_d: "" },
  { id: "SKL_ABISSO",      nome: "Abisso",          bonus_attacco_magico: "+15% Danno Oscuro", resistenza_magica: "-5% Luce", vulnerabilita_magica: "+20% Danno da Luce",      bonus_maestria_d: "" },
  // Elementi avanzati (da righe 7-42 del foglio, solo id incantesimo disponibile)
  { id: "Fire_Ball_Max",   nome: "Fire Ball Max",   bonus_attacco_magico: "+12% Danno",   resistenza_magica: "-15% Terra",     vulnerabilita_magica: "",                         bonus_maestria_d: "" },
  { id: "Great_Wave",      nome: "Great Wave",      bonus_attacco_magico: "",             resistenza_magica: "-15% Fuoco",     vulnerabilita_magica: "",                         bonus_maestria_d: "Overheal (Scudo HP)" },
  { id: "Gaia_Crush",      nome: "Gaia Crush",      bonus_attacco_magico: "",             resistenza_magica: "-15% Aria",      vulnerabilita_magica: "",                         bonus_maestria_d: "Immunità Debuff" },
  { id: "Sky_Splitter",    nome: "Sky Splitter",    bonus_attacco_magico: "",             resistenza_magica: "-15% Acqua",     vulnerabilita_magica: "",                         bonus_maestria_d: "Haste (Doppio Turno)" },
  { id: "Holy_Judgment",   nome: "Holy Judgment",   bonus_attacco_magico: "",             resistenza_magica: "-15% Ombra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Resurrezione" },
  { id: "Abyss_Gate",      nome: "Abyss Gate",      bonus_attacco_magico: "",             resistenza_magica: "-15% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Esecuzione (15% HP)" },
  { id: "Steam_Blast",     nome: "Steam Blast",     bonus_attacco_magico: "",             resistenza_magica: "-10% Aria",      vulnerabilita_magica: "",                         bonus_maestria_d: "Danno da Pressione" },
  { id: "Scalding_Mist",   nome: "Scalding Mist",   bonus_attacco_magico: "",             resistenza_magica: "-10% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Cecità Permanente" },
  { id: "Magma_Eruption",  nome: "Magma Eruption",  bonus_attacco_magico: "",             resistenza_magica: "-10% Acqua",     vulnerabilita_magica: "",                         bonus_maestria_d: "Bruciatura Eterna" },
  { id: "Obsidian_Shield", nome: "Obsidian Shield", bonus_attacco_magico: "",             resistenza_magica: "-10% Aria",      vulnerabilita_magica: "",                         bonus_maestria_d: "Spine (Danno al tocco)" },
  { id: "Blast_Nova",      nome: "Blast Nova",      bonus_attacco_magico: "",             resistenza_magica: "-10% Terra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Esplosione a Catena" },
  { id: "Heat_Wave",       nome: "Heat Wave",       bonus_attacco_magico: "",             resistenza_magica: "-10% Acqua",     vulnerabilita_magica: "",                         bonus_maestria_d: "Consumo HP nemico %" },
  { id: "Solar_Flare",     nome: "Solar Flare",     bonus_attacco_magico: "",             resistenza_magica: "-20% Ombra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Ustione Radiosa" },
  { id: "Holy_Flame",      nome: "Holy Flame",      bonus_attacco_magico: "",             resistenza_magica: "-15% Ombra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Purificazione Totale" },
  { id: "Wisp_Fire",       nome: "Wisp Fire",       bonus_attacco_magico: "",             resistenza_magica: "-10% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Paura (Nemico Salta)" },
  { id: "Shadow_Burn",     nome: "Shadow Burn",     bonus_attacco_magico: "",             resistenza_magica: "-15% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Decadimento Stats" },
  { id: "Mud_Slide",       nome: "Mud Slide",       bonus_attacco_magico: "",             resistenza_magica: "-10% Aria",      vulnerabilita_magica: "",                         bonus_maestria_d: "Immobilizzazione" },
  { id: "Swamp_Mist",      nome: "Swamp Mist",      bonus_attacco_magico: "",             resistenza_magica: "-10% Fuoco",     vulnerabilita_magica: "",                         bonus_maestria_d: "Veleno Mortale" },
  { id: "Ice_Shard",       nome: "Ice Shard",       bonus_attacco_magico: "",             resistenza_magica: "-10% Fuoco",     vulnerabilita_magica: "",                         bonus_maestria_d: "Frantumazione (Danno x2)" },
  { id: "Torrent_Storm",   nome: "Torrent Storm",   bonus_attacco_magico: "",             resistenza_magica: "-10% Terra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Fulmini a catena" },
  { id: "Divine_Rain",     nome: "Divine Rain",     bonus_attacco_magico: "",             resistenza_magica: "-10% Ombra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Invulnerabilità (1T)" },
  { id: "Holy_Water",      nome: "Holy Water",      bonus_attacco_magico: "",             resistenza_magica: "-10% Ombra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Ascensione (Stat x2)" },
  { id: "Deep_Void",       nome: "Deep Void",       bonus_attacco_magico: "",             resistenza_magica: "-15% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Annegamento (Mana=0)" },
  { id: "Dark_Tide",       nome: "Dark Tide",       bonus_attacco_magico: "",             resistenza_magica: "-15% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Risucchio Vitale AoE" },
  { id: "Sand_Cyclone",    nome: "Sand Cyclone",    bonus_attacco_magico: "",             resistenza_magica: "-15% Acqua",     vulnerabilita_magica: "",                         bonus_maestria_d: "Silenzio Elementale" },
  { id: "Dust_Storm",      nome: "Dust Storm",      bonus_attacco_magico: "",             resistenza_magica: "-15% Acqua",     vulnerabilita_magica: "",                         bonus_maestria_d: "Frana (Stun Totale)" },
  { id: "Prism_Beam",      nome: "Prism Beam",      bonus_attacco_magico: "",             resistenza_magica: "-10% Aria",      vulnerabilita_magica: "",                         bonus_maestria_d: "Scudo di Specchi" },
  { id: "Holy_Bastion",    nome: "Holy Bastion",    bonus_attacco_magico: "",             resistenza_magica: "-15% Ombra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Inabbattibile" },
  { id: "Iron_Spike",      nome: "Iron Spike",      bonus_attacco_magico: "",             resistenza_magica: "-15% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Rottura Armatura" },
  { id: "Gravity_Press",   nome: "Gravity Press",   bonus_attacco_magico: "",             resistenza_magica: "-15% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Peso Infinito (0 Vel)" },
  { id: "Thunder_Strike",  nome: "Thunder Strike",  bonus_attacco_magico: "",             resistenza_magica: "-15% Terra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Fulmine Divino" },
  { id: "Ether_Wave",      nome: "Ether Wave",      bonus_attacco_magico: "",             resistenza_magica: "-10% Ombra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Magie Infinite (1T)" },
  { id: "Void_Slash",      nome: "Void Slash",      bonus_attacco_magico: "",             resistenza_magica: "-15% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Cancellazione Esistenza" },
  { id: "Dimension_Tear",  nome: "Dimension Tear",  bonus_attacco_magico: "",             resistenza_magica: "-15% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Teletrasporto (Schiva)" },
  { id: "Eclipse_Ray",     nome: "Eclipse Ray",     bonus_attacco_magico: "",             resistenza_magica: "-30% Tutti",     vulnerabilita_magica: "",                         bonus_maestria_d: "Inversione Vitale" },
  { id: "Dusk_Aura",       nome: "Dusk Aura",       bonus_attacco_magico: "",             resistenza_magica: "-30% Tutti",     vulnerabilita_magica: "",                         bonus_maestria_d: "Fame Eterna (DoT+Cura)" },
  { id: "Holy_Light",      nome: "Holy Light",      bonus_attacco_magico: "",             resistenza_magica: "-10% Ombra",     vulnerabilita_magica: "",                         bonus_maestria_d: "Resurrezione Automatica" },
  { id: "Dark_Void",       nome: "Dark Void",       bonus_attacco_magico: "",             resistenza_magica: "-10% Luce",      vulnerabilita_magica: "",                         bonus_maestria_d: "Esecuzione Istantanea (<15% HP)" },
  { id: "Rock_Throw",      nome: "Rock Throw",      bonus_attacco_magico: "",             resistenza_magica: "-10% Aria",      vulnerabilita_magica: "",                         bonus_maestria_d: "Immunità Malus Fisici" },
  { id: "Wind_Slash",      nome: "Wind Slash",      bonus_attacco_magico: "",             resistenza_magica: "-10% Acqua",     vulnerabilita_magica: "",                         bonus_maestria_d: "Azione Istantanea (Haste)" },
  { id: "Water_Pulse",     nome: "Water Pulse",     bonus_attacco_magico: "",             resistenza_magica: "-10% Fuoco",     vulnerabilita_magica: "",                         bonus_maestria_d: "Scudo Arcano (HP Overcap)" },
];

// Database Elementi Base (6 elementi, Elem_01..Elem_06)
export const ELEMENTI_BASE: Elemento[] = [
  {
    id: "Elem_01", nome: "Fuoco", emoji: "🔥", colore: "#E74C3C",
    tipo: "Base", componente_1: "Fuoco", componente_2: null,
    livello_max: 50, id_incantesimo: "Fire_Ball",
    resistenza_magica: "-10% Terra", vulnerabilita_magica: "+10% Danno da Terra",
    bonus_maestria_d: "",
  },
  {
    id: "Elem_02", nome: "Acqua", emoji: "💧", colore: "#3498DB",
    tipo: "Base", componente_1: "Acqua", componente_2: null,
    livello_max: 50, id_incantesimo: "SKL_ICESHIELD",
    resistenza_magica: "-10% Fuoco", vulnerabilita_magica: "+10% Danno da Terra",
    bonus_maestria_d: "Scudo Arcano (HP Overcap)",
  },
  {
    id: "Elem_03", nome: "Vento", emoji: "🌪️", colore: "#2ECC71",
    tipo: "Base", componente_1: "Vento", componente_2: null,
    livello_max: 50, id_incantesimo: "SKL_LIGHTNING",
    resistenza_magica: "-10% Terra", vulnerabilita_magica: "+10% Danno da Terra",
    bonus_maestria_d: "Azione Istantanea (Haste)",
  },
  {
    id: "Elem_04", nome: "Terra", emoji: "⛰️", colore: "#795548",
    tipo: "Base", componente_1: "Terra", componente_2: null,
    livello_max: 50, id_incantesimo: "SKL_TERRASLAB",
    resistenza_magica: "-10% Acqua", vulnerabilita_magica: "+10% Danno da Fuoco",
    bonus_maestria_d: "Immunità Malus Fisici",
  },
  {
    id: "Elem_05", nome: "Luce", emoji: "☀️", colore: "#F1C40F",
    tipo: "Base", componente_1: "Luce", componente_2: null,
    livello_max: 50, id_incantesimo: "SKL_SACREDLUX",
    resistenza_magica: "-10% Oscurità", vulnerabilita_magica: "+10% Danno da Oscurità",
    bonus_maestria_d: "Resurrezione Automatica",
  },
  {
    id: "Elem_06", nome: "Oscurità", emoji: "🌑", colore: "#2C3E50",
    tipo: "Base", componente_1: "Oscurità", componente_2: null,
    livello_max: 50, id_incantesimo: "SKL_SHADOW",
    resistenza_magica: "-10% Luce", vulnerabilita_magica: "+10% Danno da Luce",
    bonus_maestria_d: "Esecuzione Istantanea (<15% HP)",
  },
];

// Database Elementi Fusi (Fus_01..Fus_36)
// Composizione: Componente_1 + Componente_2
export const ELEMENTI_FUSI: Elemento[] = [
  // Fusioni dello stesso elemento (potenziamento puro)
  { id: "Fus_01", nome: "Fuoco Primordiale",   emoji: "🌋", colore: "#C0392B",   tipo: "Fusione", componente_1: "Fuoco",    componente_2: "Fuoco",    livello_max: 100, id_incantesimo: "Fire_Ball_Max",   resistenza_magica: "-15% Terra",   vulnerabilita_magica: "", bonus_maestria_d: "" },
  { id: "Fus_02", nome: "Acqua Pura",          emoji: "🌊", colore: "#1ABC9C",   tipo: "Fusione", componente_1: "Acqua",    componente_2: "Acqua",    livello_max: 100, id_incantesimo: "Great_Wave",      resistenza_magica: "-15% Fuoco",   vulnerabilita_magica: "", bonus_maestria_d: "Overheal (Scudo HP)" },
  { id: "Fus_03", nome: "Terra Eterna",        emoji: "🗿", colore: "#6D4C41",   tipo: "Fusione", componente_1: "Terra",    componente_2: "Terra",    livello_max: 100, id_incantesimo: "Gaia_Crush",      resistenza_magica: "-15% Aria",    vulnerabilita_magica: "", bonus_maestria_d: "Immunità Debuff" },
  { id: "Fus_04", nome: "Aria Assoluta",       emoji: "🌀", colore: "#85C1E9",   tipo: "Fusione", componente_1: "Aria",     componente_2: "Aria",     livello_max: 100, id_incantesimo: "Sky_Splitter",    resistenza_magica: "-15% Acqua",   vulnerabilita_magica: "", bonus_maestria_d: "Haste (Doppio Turno)" },
  { id: "Fus_05", nome: "Luce Divina",         emoji: "✨", colore: "#F9E79F",   tipo: "Fusione", componente_1: "Luce",     componente_2: "Luce",     livello_max: 100, id_incantesimo: "Holy_Judgment",   resistenza_magica: "-15% Ombra",   vulnerabilita_magica: "", bonus_maestria_d: "Resurrezione" },
  { id: "Fus_06", nome: "Ombra Antica",        emoji: "👁️", colore: "#1C1C1C",   tipo: "Fusione", componente_1: "Ombra",    componente_2: "Ombra",    livello_max: 100, id_incantesimo: "Abyss_Gate",      resistenza_magica: "-15% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Esecuzione (15% HP)" },
  // Fusioni cross-elemento
  { id: "Fus_07", nome: "Vapore",              emoji: "💨", colore: "#BDC3C7",   tipo: "Fusione", componente_1: "Fuoco",    componente_2: "Acqua",    livello_max: 100, id_incantesimo: "Steam_Blast",     resistenza_magica: "-10% Aria",    vulnerabilita_magica: "", bonus_maestria_d: "Danno da Pressione" },
  { id: "Fus_08", nome: "Nebbia Calda",        emoji: "🌫️", colore: "#D7DBDD",   tipo: "Fusione", componente_1: "Acqua",    componente_2: "Fuoco",    livello_max: 100, id_incantesimo: "Scalding_Mist",   resistenza_magica: "-10% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Cecità Permanente" },
  { id: "Fus_09", nome: "Lava",                emoji: "🌋", colore: "#E74C3C",   tipo: "Fusione", componente_1: "Fuoco",    componente_2: "Terra",    livello_max: 100, id_incantesimo: "Magma_Eruption",  resistenza_magica: "-10% Acqua",   vulnerabilita_magica: "", bonus_maestria_d: "Bruciatura Eterna" },
  { id: "Fus_10", nome: "Ossidiana",           emoji: "🪨", colore: "#2C2C2C",   tipo: "Fusione", componente_1: "Terra",    componente_2: "Fuoco",    livello_max: 100, id_incantesimo: "Obsidian_Shield", resistenza_magica: "-10% Aria",    vulnerabilita_magica: "", bonus_maestria_d: "Spine (Danno al tocco)" },
  { id: "Fus_11", nome: "Esplosione",          emoji: "💥", colore: "#E67E22",   tipo: "Fusione", componente_1: "Fuoco",    componente_2: "Aria",     livello_max: 100, id_incantesimo: "Blast_Nova",      resistenza_magica: "-10% Terra",   vulnerabilita_magica: "", bonus_maestria_d: "Esplosione a Catena" },
  { id: "Fus_12", nome: "Combustione",         emoji: "🔥", colore: "#F39C12",   tipo: "Fusione", componente_1: "Aria",     componente_2: "Fuoco",    livello_max: 100, id_incantesimo: "Heat_Wave",       resistenza_magica: "-10% Acqua",   vulnerabilita_magica: "", bonus_maestria_d: "Consumo HP nemico %" },
  { id: "Fus_13", nome: "Supernova",           emoji: "🌟", colore: "#F8C471",   tipo: "Fusione", componente_1: "Fuoco",    componente_2: "Luce",     livello_max: 100, id_incantesimo: "Solar_Flare",     resistenza_magica: "-20% Ombra",   vulnerabilita_magica: "", bonus_maestria_d: "Ustione Radiosa" },
  { id: "Fus_14", nome: "Fuoco Sacro",         emoji: "🕯️", colore: "#FDEBD0",   tipo: "Fusione", componente_1: "Luce",     componente_2: "Fuoco",    livello_max: 100, id_incantesimo: "Holy_Flame",      resistenza_magica: "-15% Ombra",   vulnerabilita_magica: "", bonus_maestria_d: "Purificazione Totale" },
  { id: "Fus_15", nome: "Fuoco Fatuo",         emoji: "🔆", colore: "#7D3C98",   tipo: "Fusione", componente_1: "Fuoco",    componente_2: "Ombra",    livello_max: 100, id_incantesimo: "Wisp_Fire",       resistenza_magica: "-10% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Paura (Nemico Salta)" },
  { id: "Fus_16", nome: "Ossidiana Oscura",    emoji: "🌚", colore: "#1A1A2E",   tipo: "Fusione", componente_1: "Ombra",    componente_2: "Fuoco",    livello_max: 100, id_incantesimo: "Shadow_Burn",     resistenza_magica: "-15% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Decadimento Stats" },
  { id: "Fus_17", nome: "Fango",               emoji: "🟫", colore: "#6E2F1E",   tipo: "Fusione", componente_1: "Acqua",    componente_2: "Terra",    livello_max: 100, id_incantesimo: "Mud_Slide",       resistenza_magica: "-10% Aria",    vulnerabilita_magica: "", bonus_maestria_d: "Immobilizzazione" },
  { id: "Fus_18", nome: "Palude",              emoji: "🌿", colore: "#1E8449",   tipo: "Fusione", componente_1: "Terra",    componente_2: "Acqua",    livello_max: 100, id_incantesimo: "Swamp_Mist",      resistenza_magica: "-10% Fuoco",   vulnerabilita_magica: "", bonus_maestria_d: "Veleno Mortale" },
  { id: "Fus_19", nome: "Gelo",                emoji: "❄️", colore: "#AED6F1",   tipo: "Fusione", componente_1: "Acqua",    componente_2: "Aria",     livello_max: 100, id_incantesimo: "Ice_Shard",       resistenza_magica: "-10% Fuoco",   vulnerabilita_magica: "", bonus_maestria_d: "Frantumazione (Danno x2)" },
  { id: "Fus_20", nome: "Tempesta",            emoji: "⛈️", colore: "#5D6D7E",   tipo: "Fusione", componente_1: "Aria",     componente_2: "Acqua",    livello_max: 100, id_incantesimo: "Torrent_Storm",   resistenza_magica: "-10% Terra",   vulnerabilita_magica: "", bonus_maestria_d: "Fulmini a catena" },
  { id: "Fus_21", nome: "Rugiada Sacra",       emoji: "🌈", colore: "#A9CCE3",   tipo: "Fusione", componente_1: "Acqua",    componente_2: "Luce",     livello_max: 100, id_incantesimo: "Divine_Rain",     resistenza_magica: "-10% Ombra",   vulnerabilita_magica: "", bonus_maestria_d: "Invulnerabilità (1T)" },
  { id: "Fus_22", nome: "Benedizione",         emoji: "🕊️", colore: "#F0F3F4",   tipo: "Fusione", componente_1: "Luce",     componente_2: "Acqua",    livello_max: 100, id_incantesimo: "Holy_Water",      resistenza_magica: "-10% Ombra",   vulnerabilita_magica: "", bonus_maestria_d: "Ascensione (Stat x2)" },
  { id: "Fus_23", nome: "Abisso",              emoji: "🌊", colore: "#1A1A1A",   tipo: "Fusione", componente_1: "Acqua",    componente_2: "Ombra",    livello_max: 100, id_incantesimo: "Deep_Void",       resistenza_magica: "-15% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Annegamento (Mana=0)" },
  { id: "Fus_24", nome: "Marea Oscura",        emoji: "🌑", colore: "#212F3C",   tipo: "Fusione", componente_1: "Ombra",    componente_2: "Acqua",    livello_max: 100, id_incantesimo: "Dark_Tide",       resistenza_magica: "-15% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Risucchio Vitale AoE" },
  { id: "Fus_25", nome: "Sabbia",              emoji: "🏜️", colore: "#D4AC0D",   tipo: "Fusione", componente_1: "Terra",    componente_2: "Aria",     livello_max: 100, id_incantesimo: "Sand_Cyclone",    resistenza_magica: "-15% Acqua",   vulnerabilita_magica: "", bonus_maestria_d: "Silenzio Elementale" },
  { id: "Fus_26", nome: "Tornado di Terra",    emoji: "🌪️", colore: "#784212",   tipo: "Fusione", componente_1: "Aria",     componente_2: "Terra",    livello_max: 100, id_incantesimo: "Dust_Storm",      resistenza_magica: "-15% Acqua",   vulnerabilita_magica: "", bonus_maestria_d: "Frana (Stun Totale)" },
  { id: "Fus_27", nome: "Cristallo",           emoji: "💎", colore: "#A8DADC",   tipo: "Fusione", componente_1: "Terra",    componente_2: "Luce",     livello_max: 100, id_incantesimo: "Prism_Beam",      resistenza_magica: "-10% Aria",    vulnerabilita_magica: "", bonus_maestria_d: "Scudo di Specchi" },
  { id: "Fus_28", nome: "Geode Sacro",         emoji: "🌟", colore: "#D5D8DC",   tipo: "Fusione", componente_1: "Luce",     componente_2: "Terra",    livello_max: 100, id_incantesimo: "Holy_Bastion",    resistenza_magica: "-15% Ombra",   vulnerabilita_magica: "", bonus_maestria_d: "Inabbattibile" },
  { id: "Fus_29", nome: "Ferro",               emoji: "⚙️", colore: "#808B96",   tipo: "Fusione", componente_1: "Terra",    componente_2: "Ombra",    livello_max: 100, id_incantesimo: "Iron_Spike",      resistenza_magica: "-15% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Rottura Armatura" },
  { id: "Fus_30", nome: "Gravità",             emoji: "🌑", colore: "#4A235A",   tipo: "Fusione", componente_1: "Ombra",    componente_2: "Terra",    livello_max: 100, id_incantesimo: "Gravity_Press",   resistenza_magica: "-15% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Peso Infinito (0 Vel)" },
  { id: "Fus_31", nome: "Fulmine",             emoji: "⚡", colore: "#F4D03F",   tipo: "Fusione", componente_1: "Aria",     componente_2: "Luce",     livello_max: 100, id_incantesimo: "Thunder_Strike",  resistenza_magica: "-15% Terra",   vulnerabilita_magica: "", bonus_maestria_d: "Fulmine Divino" },
  { id: "Fus_32", nome: "Etere",               emoji: "🌌", colore: "#D2B4DE",   tipo: "Fusione", componente_1: "Luce",     componente_2: "Aria",     livello_max: 100, id_incantesimo: "Ether_Wave",      resistenza_magica: "-10% Ombra",   vulnerabilita_magica: "", bonus_maestria_d: "Magie Infinite (1T)" },
  { id: "Fus_33", nome: "Vuoto",               emoji: "🕳️", colore: "#212121",   tipo: "Fusione", componente_1: "Aria",     componente_2: "Ombra",    livello_max: 100, id_incantesimo: "Void_Slash",      resistenza_magica: "-15% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Cancellazione Esistenza" },
  { id: "Fus_34", nome: "Rift",                emoji: "🌀", colore: "#6C3483",   tipo: "Fusione", componente_1: "Ombra",    componente_2: "Aria",     livello_max: 100, id_incantesimo: "Dimension_Tear",  resistenza_magica: "-15% Luce",    vulnerabilita_magica: "", bonus_maestria_d: "Teletrasporto (Schiva)" },
  { id: "Fus_35", nome: "Eclissi",             emoji: "🌗", colore: "#9B59B6",   tipo: "Fusione", componente_1: "Luce",     componente_2: "Ombra",    livello_max: 100, id_incantesimo: "Eclipse_Ray",     resistenza_magica: "-30% Tutti",   vulnerabilita_magica: "", bonus_maestria_d: "Inversione Vitale" },
  { id: "Fus_36", nome: "Crepuscolo",          emoji: "🌆", colore: "#784212",   tipo: "Fusione", componente_1: "Ombra",    componente_2: "Luce",     livello_max: 100, id_incantesimo: "Dusk_Aura",       resistenza_magica: "-30% Tutti",   vulnerabilita_magica: "", bonus_maestria_d: "Fame Eterna (DoT+Cura)" },
  // Elementi aggiuntivi dal foglio (righe 998-1007)
  { id: "FUS_03_T", nome: "Temporale",        emoji: "⛈️", colore: "#2980B9",   tipo: "Fusione", componente_1: "Vento",    componente_2: "Acqua",    livello_max: 50,  id_incantesimo: "SKL_FULMINE2",    resistenza_magica: "-10% Terra",   vulnerabilita_magica: "+15% Danno da Terra",  bonus_maestria_d: "" },
  { id: "FUS_04_C", nome: "Cenere",           emoji: "🌫️", colore: "#808080",   tipo: "Fusione", componente_1: "Fuoco",    componente_2: "Terra",    livello_max: 50,  id_incantesimo: "SKL_CENERE",      resistenza_magica: "-8% Acqua",    vulnerabilita_magica: "+12% Danno da Acqua",  bonus_maestria_d: "" },
  { id: "FUS_05_N", nome: "Nebbia",           emoji: "🌁", colore: "#BFC9CA",   tipo: "Fusione", componente_1: "Acqua",    componente_2: "Vento",    livello_max: 50,  id_incantesimo: "SKL_NEBBIA",      resistenza_magica: "-5% Luce",     vulnerabilita_magica: "+10% Danno da Luce",   bonus_maestria_d: "" },
  { id: "FUS_06_A", nome: "Aurora",           emoji: "🌅", colore: "#F0B27A",   tipo: "Fusione", componente_1: "Luce",     componente_2: "Vento",    livello_max: 50,  id_incantesimo: "SKL_AURORA",      resistenza_magica: "-10% Oscurità",vulnerabilita_magica: "+15% Danno da Oscurità", bonus_maestria_d: "" },
  { id: "FUS_07_AB",nome: "Abisso Fuso",      emoji: "🌊", colore: "#1A1A2E",   tipo: "Fusione", componente_1: "Oscurità", componente_2: "Acqua",    livello_max: 50,  id_incantesimo: "SKL_ABISSO",      resistenza_magica: "-5% Luce",     vulnerabilita_magica: "+20% Danno da Luce",   bonus_maestria_d: "" },
];

// Helper per trovare un elemento per ID
export function getElementoById(id: string): Elemento | undefined {
  return [...ELEMENTI_BASE, ...ELEMENTI_FUSI].find(e => e.id === id);
}

// Helper per trovare una magia per ID
export function getMagiaById(id: string): Magia | undefined {
  return MAGIE.find(m => m.id === id);
}

// Helper per trovare tutti gli elementi fusi ottenibili da due componenti
export function getFusioniDa(comp1: string, comp2: string): Elemento[] {
  return ELEMENTI_FUSI.filter(
    e => e.componente_1 === comp1 && e.componente_2 === comp2
  );
}

// ── Sblocco Elementale al Lv 10 ────────────────────────────────────────────

import type { Personaggio } from "../personaggi";

// Livello in cui l'eroe sceglie il suo elemento magico
export const LIVELLO_ELEMENTO = 10;

/** Verifica se il personaggio può scegliere il suo primo elemento */
export function puoSbloccare(p: Personaggio): boolean {
  return p.livello >= LIVELLO_ELEMENTO && !p.elemento_a;
}

/** Mappa keyword delle quest → ID elemento suggerito */
const QUEST_ELEM_MAP: Array<{ keywords: string[]; id: string }> = [
  { keywords: ["battaglia", "combatti", "uccidi", "boss", "assalto", "attacc", "hunt", "kill"],  id: "Elem_01" }, // Fuoco
  { keywords: ["pesca", "nuota", "acqua", "mare", "fiume", "ocean", "flood", "water"],           id: "Elem_02" }, // Acqua
  { keywords: ["esplora", "viaggia", "scopri", "vola", "corri", "vento", "wind", "travel"],      id: "Elem_03" }, // Vento
  { keywords: ["raccogli", "miniera", "craft", "costruis", "pietra", "stone", "rock", "terra"],  id: "Elem_04" }, // Terra
  { keywords: ["guarisci", "cura", "proteggi", "aiuta", "holy", "sacred", "luce", "sanct"],      id: "Elem_05" }, // Luce
  { keywords: ["notte", "ombra", "oscur", "morte", "dark", "shadow", "void", "ruba", "steal"],   id: "Elem_06" }, // Oscurità
];

/** Calcola l'elemento suggerito in base alle quest completate */
export function calcolaElementoSuggerito(p: Personaggio): string {
  const votes: Record<string, number> = {};
  for (const q of (p.quest_completate ?? [])) {
    const low = q.toLowerCase();
    for (const { keywords, id } of QUEST_ELEM_MAP) {
      if (keywords.some((kw) => low.includes(kw))) {
        votes[id] = (votes[id] ?? 0) + 1;
      }
    }
  }
  if (Object.keys(votes).length === 0) return "Elem_01";
  return Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
}

/** Restituisce il Partial<Personaggio> da applicare per sbloccare l'elemento */
export function sbloccaElementoUpdate(elementoId: string): Partial<Personaggio> {
  return {
    elemento_a: elementoId,
    elementi: [{ elemento_id: elementoId, livello: 1 }],
  };
}