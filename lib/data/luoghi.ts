export type Luogo = {
  id: string;
  nome: string;
  tipo: "Città" | "Montagna" | "Foresta" | "Dungeon" | "Isola";
  livello: string;
  safe_zone: boolean;
  meteo: string;
  fazione: string;
  emoji: string;
  elementi: string[];
  corruzione: number;
  fedeli: number;
  religione: string;
};

export const LUOGHI: Luogo[] = [
  { id: "Loc_0002", nome: "Mythalia",      tipo: "Città",   livello: "1-10",  safe_zone: true,  meteo: "Sereno",    fazione: "Consiglio dei Saggi", emoji: "✨", elementi: ["Luce", "Vento"],     corruzione: 5,  fedeli: 72, religione: "Ordine della Luce Eterna" },
  { id: "Loc_0001", nome: "Iron-Bastion",  tipo: "Città",   livello: "1-10",  safe_zone: true,  meteo: "Nevoso",    fazione: "Legione d'Acciaio",   emoji: "🏰", elementi: ["Fuoco", "Terra"],    corruzione: 12, fedeli: 45, religione: "Culto del Martello" },
  { id: "Loc_0009", nome: "Luminalis",     tipo: "Città",   livello: "1-5",   safe_zone: true,  meteo: "Luminoso",  fazione: "Santuario Eterno",    emoji: "💫", elementi: ["Luce"],              corruzione: 2,  fedeli: 95, religione: "Santuario Eterno" },
  { id: "Loc_0003", nome: "Sirusei",       tipo: "Città",   livello: "5-15",  safe_zone: true,  meteo: "Piovoso",   fazione: "Gilda degli Artisti", emoji: "🎭", elementi: ["Acqua", "Vento"],   corruzione: 8,  fedeli: 30, religione: "N/A" },
  { id: "Loc_0005", nome: "Riva June",     tipo: "Città",   livello: "5-15",  safe_zone: true,  meteo: "Ventoso",   fazione: "Consorzio Mercantile",emoji: "⚓", elementi: ["Acqua", "Tuono"],   corruzione: 20, fedeli: 15, religione: "N/A" },
  { id: "Loc_0007", nome: "Helion-Oasis",  tipo: "Città",   livello: "5-15",  safe_zone: true,  meteo: "Torrido",   fazione: "Tribù del Sole",      emoji: "☀️", elementi: ["Fuoco", "Luce"],   corruzione: 10, fedeli: 80, religione: "Tribù del Sole" },
  { id: "Loc_0017", nome: "Abisso Vesper", tipo: "Dungeon", livello: "5-15",  safe_zone: false, meteo: "Tempestoso",fazione: "N/A",                 emoji: "🕳️", elementi: ["Ombra"],            corruzione: 60, fedeli: 0,  religione: "N/A" },
  { id: "Loc_0006", nome: "Aethelgard",    tipo: "Città",   livello: "10-20", safe_zone: true,  meteo: "Nebbiolino",fazione: "Ordine della Luce",   emoji: "🌅", elementi: ["Luce", "Terra"],    corruzione: 6,  fedeli: 65, religione: "Ordine della Luce" },
  { id: "Loc_0008", nome: "Xylos-Vam",     tipo: "Città",   livello: "10-20", safe_zone: true,  meteo: "Nebbioloso",fazione: "Unione Ingranaggi",   emoji: "⚙️", elementi: ["Terra", "Tuono"],  corruzione: 25, fedeli: 10, religione: "N/A" },
  { id: "Loc_0004", nome: "Nox-Calyx",     tipo: "Città",   livello: "20-30", safe_zone: false, meteo: "Tempestoso",fazione: "Culto dell'Abisso",   emoji: "💀", elementi: ["Ombra", "Fuoco"],   corruzione: 85, fedeli: 90, religione: "Culto dell'Abisso" },
  { id: "Loc_0010", nome: "Obsidian-Bay",  tipo: "Città",   livello: "20-30", safe_zone: false, meteo: "Nebbioso",  fazione: "Sindacato Ombra",     emoji: "🌑", elementi: ["Ombra", "Acqua"],   corruzione: 70, fedeli: 20, religione: "N/A" },
  { id: "Loc_0015", nome: "Drakon-Spire",  tipo: "Montagna",livello: "35-45", safe_zone: false, meteo: "Tempestoso",fazione: "N/A",                 emoji: "🏔️", elementi: ["Fuoco", "Tuono"], corruzione: 40, fedeli: 5,  religione: "N/A" },
  { id: "Loc_0019", nome: "Eclissia",      tipo: "Isola",   livello: "30-45", safe_zone: false, meteo: "Temporale", fazione: "N/A",                 emoji: "🏝️", elementi: ["Acqua", "Vento"],  corruzione: 35, fedeli: 0,  religione: "N/A" },
  { id: "Loc_0018", nome: "Morgul-Tomb",   tipo: "Dungeon", livello: "50-65", safe_zone: false, meteo: "Buio",      fazione: "N/A",                 emoji: "⚰️", elementi: ["Ombra"],            corruzione: 95, fedeli: 0,  religione: "N/A" },
  { id: "Loc_0016", nome: "Sylvaris",      tipo: "Foresta", livello: "60-70", safe_zone: false, meteo: "Nuvoloso",  fazione: "N/A",                 emoji: "🌲", elementi: ["Natura", "Vento"],  corruzione: 15, fedeli: 0,  religione: "N/A" },
];

export function getLuogoById(id: string): Luogo | undefined {
  return LUOGHI.find((l) => l.id === id);
}

export function minLivello(luogo: Luogo): number {
  return parseInt(luogo.livello.split("-")[0], 10) || 1;
}

export type NpcRecord = {
  id: string;
  nome: string;
  ruolo: string;
  tipo: "Negozio" | "Servizio" | "Dialogo" | "Quest";
  orario: string;
  emoji: string;
  luogo_id: string;
  dialogo: string;
};

export const NPCS: NpcRecord[] = [
  /* ── Mythalia (Loc_0002) ── */
  { id: "npc_aldric",  nome: "Aldric il Vecchio",  ruolo: "Fabbro",     tipo: "Negozio",  orario: "Diurno", emoji: "⚒️",   luogo_id: "Loc_0002", dialogo: '"Posso riparare e potenziare le tue armi, se hai i fondi."' },
  { id: "npc_elara",   nome: "Elara Vento",         ruolo: "Maga",       tipo: "Servizio", orario: "Sempre", emoji: "🧙‍♀️", luogo_id: "Loc_0002", dialogo: '"Il mondo arcano ti osserva. Studia la magia prima di agire con leggerezza."' },
  { id: "npc_barnaby", nome: "Barnaby",              ruolo: "Oste",       tipo: "Servizio", orario: "Sempre", emoji: "🍺",   luogo_id: "Loc_0002", dialogo: '"Benvenuto alla Taverna! Posso offrirti un pasto caldo o un letto per la notte."' },
  { id: "npc_kael",    nome: "Capitano Kael",        ruolo: "Guardia",    tipo: "Dialogo",  orario: "Diurno", emoji: "⚔️",   luogo_id: "Loc_0002", dialogo: '"Mantieni la pace in questa città. La Legione ha occhi ovunque."' },
  { id: "npc_aria",    nome: "Sorella Aria",         ruolo: "Guaritrice", tipo: "Servizio", orario: "Sempre", emoji: "💊",   luogo_id: "Loc_0002", dialogo: '"La luce guarisce. Posso ripristinare le tue ferite per poche monete."' },
  { id: "npc_marcus",  nome: "Marcus Oro",           ruolo: "Mercante",   tipo: "Negozio",  orario: "Diurno", emoji: "💰",   luogo_id: "Loc_0002", dialogo: '"Ho le merci migliori di tutta Mythalia. Ma buone merci costano."' },
  /* ── Iron-Bastion (Loc_0001) ── */
  { id: "npc_holt",    nome: "Comandante Holt",      ruolo: "Ufficiale",  tipo: "Dialogo",  orario: "Diurno", emoji: "🎖️",  luogo_id: "Loc_0001", dialogo: '"La Legione non dimentica i traditori. Sei qui per combattere o per fuggire?"' },
  { id: "npc_bryne",   nome: "Bryne la Ferraia",     ruolo: "Fabbra",     tipo: "Negozio",  orario: "Sempre", emoji: "🔧",  luogo_id: "Loc_0001", dialogo: '"Il miglior acciaio del nord esce dalla mia fucina. Vuoi comprare?"' },
  /* ── Luminalis (Loc_0009) ── */
  { id: "npc_solen",   nome: "Gran Sacerdote Solen", ruolo: "Sacerdote",  tipo: "Dialogo",  orario: "Sempre", emoji: "🕊️",  luogo_id: "Loc_0009", dialogo: '"La luce di Luminalis protegge chi ha fede. Possa il tuo cammino essere chiaro."' },
  /* ── Helion-Oasis (Loc_0007) ── */
  { id: "npc_raya",    nome: "Raya della Tribù",     ruolo: "Sciamana",   tipo: "Servizio", orario: "Sempre", emoji: "🌞",  luogo_id: "Loc_0007", dialogo: '"Il Sole giudica chi è degno. Lascia che le fiamme purificatrici ti avvolgano."' },
];

export function getNpcByLuogo(luogo_id: string): NpcRecord[] {
  return NPCS.filter((n) => n.luogo_id === luogo_id);
}

export const ELEMENTI_EMOJI: Record<string, string> = {
  Luce:    "☀️",
  Ombra:   "🌑",
  Fuoco:   "🔥",
  Acqua:   "💧",
  Terra:   "🌿",
  Vento:   "🌪️",
  Tuono:   "⚡",
  Natura:  "🍃",
};
