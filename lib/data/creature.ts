export type CreaturaBattaglia = {
  nome: string;
  emoji: string;
  hp_max: number;
  mana_max: number;
  vigore_max: number;
  forza: number;
  costituzione: number;
  velocita: number;
  luk: number;
  exp: number;
  loot_id: string;
};

export const CREATURE_DB: CreaturaBattaglia[] = [
  /* ── Mythalia / Iron-Bastion (Lv 1-10) ── */
  { nome: "Ratto di Fogna",     emoji: "🐀", hp_max: 22,  mana_max: 0,  vigore_max: 30,  forza: 4,  costituzione: 3,  velocita: 8,  luk: 1, exp: 15,  loot_id: "itm_01" },
  { nome: "Lupo Randagio",      emoji: "🐺", hp_max: 48,  mana_max: 0,  vigore_max: 60,  forza: 9,  costituzione: 6,  velocita: 12, luk: 3, exp: 40,  loot_id: "itm_02" },
  { nome: "Brigante",           emoji: "🗡️", hp_max: 65,  mana_max: 0,  vigore_max: 80,  forza: 12, costituzione: 8,  velocita: 10, luk: 4, exp: 80,  loot_id: "itm_02" },
  { nome: "Goblin Lacché",      emoji: "👺", hp_max: 35,  mana_max: 0,  vigore_max: 45,  forza: 7,  costituzione: 5,  velocita: 11, luk: 2, exp: 30,  loot_id: "itm_01" },
  /* ── Guardia Rinnegata / Topo di Ferraglia ── */
  { nome: "Guardia Rinnegata",  emoji: "⚔️", hp_max: 58,  mana_max: 0,  vigore_max: 70,  forza: 11, costituzione: 9,  velocita: 9,  luk: 3, exp: 45,  loot_id: "itm_02" },
  { nome: "Topo di Ferraglia",  emoji: "🐀", hp_max: 18,  mana_max: 0,  vigore_max: 25,  forza: 3,  costituzione: 4,  velocita: 6,  luk: 1, exp: 12,  loot_id: "itm_01" },
  /* ── Abisso Vesper (Lv 5-15) ── */
  { nome: "Spettro Errante",    emoji: "👻", hp_max: 80,  mana_max: 40, vigore_max: 60,  forza: 15, costituzione: 8,  velocita: 14, luk: 5, exp: 100, loot_id: "itm_02" },
  { nome: "Pipistrello Abissale",emoji:"🦇", hp_max: 36,  mana_max: 0,  vigore_max: 45,  forza: 7,  costituzione: 5,  velocita: 16, luk: 2, exp: 35,  loot_id: "itm_01" },
  { nome: "Ombra Strisciante",  emoji: "🕷️", hp_max: 55, mana_max: 20, vigore_max: 55,  forza: 10, costituzione: 7,  velocita: 13, luk: 3, exp: 60,  loot_id: "itm_02" },
  /* ── Nox-Calyx / Obsidian-Bay (Lv 20-30) ── */
  { nome: "Cultista Oscuro",    emoji: "🧿", hp_max: 110, mana_max: 60, vigore_max: 90,  forza: 18, costituzione: 12, velocita: 11, luk: 6, exp: 180, loot_id: "itm_02" },
  { nome: "Demone Minore",      emoji: "😈", hp_max: 130, mana_max: 80, vigore_max: 100, forza: 22, costituzione: 15, velocita: 13, luk: 7, exp: 250, loot_id: "itm_02" },
  /* ── Default fallback ── */
  { nome: "Creatura Sconosciuta", emoji: "❓", hp_max: 40, mana_max: 0, vigore_max: 50,  forza: 8,  costituzione: 6,  velocita: 9,  luk: 3, exp: 50,  loot_id: "itm_01" },
];

export function getCreaturaByNome(nome: string): CreaturaBattaglia {
  return CREATURE_DB.find((c) => c.nome === nome) ?? CREATURE_DB[CREATURE_DB.length - 1];
}

export const CREATURE_ZONA: Record<string, Pick<CreaturaBattaglia, "nome" | "luk" | "exp" | "loot_id">[]> = {
  Loc_0002: [
    { nome: "Ratto di Fogna",    luk: 1, exp: 15,  loot_id: "itm_01" },
    { nome: "Lupo Randagio",     luk: 3, exp: 40,  loot_id: "itm_02" },
    { nome: "Brigante",          luk: 4, exp: 80,  loot_id: "itm_02" },
  ],
  Loc_0001: [
    { nome: "Guardia Rinnegata", luk: 3, exp: 45,  loot_id: "itm_02" },
    { nome: "Topo di Ferraglia", luk: 1, exp: 12,  loot_id: "itm_01" },
  ],
  Loc_0017: [
    { nome: "Spettro Errante",       luk: 5, exp: 100, loot_id: "itm_02" },
    { nome: "Pipistrello Abissale",  luk: 2, exp: 35,  loot_id: "itm_01" },
    { nome: "Ombra Strisciante",     luk: 3, exp: 60,  loot_id: "itm_02" },
  ],
  Loc_0004: [
    { nome: "Cultista Oscuro",  luk: 6, exp: 180, loot_id: "itm_02" },
    { nome: "Demone Minore",    luk: 7, exp: 250, loot_id: "itm_02" },
  ],
  Loc_0010: [
    { nome: "Cultista Oscuro",  luk: 6, exp: 180, loot_id: "itm_02" },
    { nome: "Goblin Lacché",    luk: 2, exp: 30,  loot_id: "itm_01" },
  ],
};
