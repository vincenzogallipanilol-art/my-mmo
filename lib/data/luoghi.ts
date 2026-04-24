export type Luogo = {
  id: string;
  nome: string;
  tipo: "Città" | "Montagna" | "Foresta" | "Dungeon" | "Isola";
  livello: string;
  safe_zone: boolean;
  meteo: string;
  fazione: string;
  emoji: string;
};

export const LUOGHI: Luogo[] = [
  { id: "Loc_0001", nome: "Iron-Bastion",  tipo: "Città",   livello: "1-10",   safe_zone: true,  meteo: "Nevoso",    fazione: "Legione d'Acciaio",   emoji: "🏰" },
  { id: "Loc_0002", nome: "Mythalia",      tipo: "Città",   livello: "1-10",   safe_zone: true,  meteo: "Sereno",    fazione: "Consiglio dei Saggi", emoji: "✨" },
  { id: "Loc_0003", nome: "Sirusei",       tipo: "Città",   livello: "5-15",   safe_zone: true,  meteo: "Piovoso",   fazione: "Gilda degli Artisti", emoji: "🎭" },
  { id: "Loc_0004", nome: "Nox-Calyx",     tipo: "Città",   livello: "20-30",  safe_zone: false, meteo: "Tempestoso",fazione: "Culto dell'Abisso",   emoji: "💀" },
  { id: "Loc_0005", nome: "Riva June",     tipo: "Città",   livello: "5-15",   safe_zone: true,  meteo: "Ventoso",   fazione: "Consorzio Mercantile",emoji: "⚓" },
  { id: "Loc_0006", nome: "Aethelgard",    tipo: "Città",   livello: "10-20",  safe_zone: true,  meteo: "Nebbiolino",fazione: "Ordine della Luce",   emoji: "🌅" },
  { id: "Loc_0007", nome: "Helion-Oasis",  tipo: "Città",   livello: "5-15",   safe_zone: true,  meteo: "Torrido",   fazione: "Tribù del Sole",      emoji: "☀️" },
  { id: "Loc_0008", nome: "Xylos-Vam",     tipo: "Città",   livello: "10-20",  safe_zone: true,  meteo: "Nebbioloso",fazione: "Unione Ingranaggi",   emoji: "⚙️" },
  { id: "Loc_0009", nome: "Luminalis",     tipo: "Città",   livello: "1-5",    safe_zone: true,  meteo: "Luminoso",  fazione: "Santuario Eterno",    emoji: "💫" },
  { id: "Loc_0010", nome: "Obsidian-Bay",  tipo: "Città",   livello: "20-30",  safe_zone: false, meteo: "Nebbioso",  fazione: "Sindacato Ombra",     emoji: "🌑" },
  { id: "Loc_0015", nome: "Drakon-Spire",  tipo: "Montagna",livello: "35-45",  safe_zone: false, meteo: "Tempestoso",fazione: "N/A",                 emoji: "🏔️" },
  { id: "Loc_0016", nome: "Sylvaris",      tipo: "Foresta", livello: "60-70",  safe_zone: false, meteo: "Nuvoloso",  fazione: "N/A",                 emoji: "🌲" },
  { id: "Loc_0017", nome: "Abisso Vesper", tipo: "Dungeon", livello: "5-15",   safe_zone: false, meteo: "Tempestoso",fazione: "N/A",                 emoji: "🕳️" },
  { id: "Loc_0018", nome: "Morgul-Tomb",   tipo: "Dungeon", livello: "50-65",  safe_zone: false, meteo: "Buio",      fazione: "N/A",                 emoji: "⚰️" },
  { id: "Loc_0019", nome: "Eclissia",      tipo: "Isola",   livello: "30-45",  safe_zone: false, meteo: "Temporale", fazione: "N/A",                 emoji: "🏝️" },
];

export function getLuogoById(id: string): Luogo | undefined {
  return LUOGHI.find((l) => l.id === id);
}

export const NPC_MYTHALIA = [
  { id: "npc_aldric",  nome: "Aldric il Vecchio",  ruolo: "Fabbro",     tipo: "Negozio",  orario: "Diurno", emoji: "⚒️"  },
  { id: "npc_elara",   nome: "Elara Vento",         ruolo: "Maga",       tipo: "Servizio", orario: "Sempre", emoji: "🧙‍♀️" },
  { id: "npc_barnaby", nome: "Barnaby",              ruolo: "Oste",       tipo: "Negozio",  orario: "Sempre", emoji: "🍺"  },
  { id: "npc_kael",    nome: "Capitano Kael",        ruolo: "Guardia",    tipo: "Dialogo",  orario: "Diurno", emoji: "⚔️"  },
  { id: "npc_aria",    nome: "Sorella Aria",         ruolo: "Guaritrice", tipo: "Servizio", orario: "Sempre", emoji: "💊"  },
  { id: "npc_marcus",  nome: "Marcus Oro",           ruolo: "Mercante",   tipo: "Negozio",  orario: "Diurno", emoji: "💰"  },
];
