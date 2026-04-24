export type Razza = {
  id: string;
  nome: string;
  for: number;
  int: number;
  vel: number;
  res: number;
  luk: number;
  hp: number;
  vigore: number;
  mana: number;
  carico: number;
  loc_nascita: string;
  abilita: [string, string, string];
  bonus: string;
  malus: string;
};

export const RAZZE: Razza[] = [
  {
    id: "Razza_01", nome: "Umano",
    for: 3, int: 3, vel: 3, res: 3, luk: 3,
    hp: 50, vigore: 50, mana: 50, carico: 60,
    loc_nascita: "Loc_0002",
    abilita: ["Adattabilità", "Diplomazia", "Apprendimento"],
    bonus: "Giorno: +10% EXP",
    malus: "Notte: -10% Regen Mana",
  },
  {
    id: "Razza_02", nome: "Orco",
    for: 7, int: 1, vel: 2, res: 4, luk: 1,
    hp: 65, vigore: 60, mana: 25, carico: 110,
    loc_nascita: "Loc_0001",
    abilita: ["Forza Bruta", "Pelle Dura", "Furia"],
    bonus: "Combattimento: +15% Danno Fisico",
    malus: "Fame: Consumo cibo raddoppiato",
  },
  {
    id: "Razza_03", nome: "Elfo",
    for: 1, int: 6, vel: 5, res: 1, luk: 2,
    hp: 40, vigore: 45, mana: 75, carico: 40,
    loc_nascita: "Loc_0006",
    abilita: ["Sensi Acuti", "Passo Leggero", "Meditazione"],
    bonus: "Notte: +15% Regen Mana",
    malus: "Resistenza: -10% Difesa Fisica",
  },
  {
    id: "Razza_04", nome: "Nano",
    for: 4, int: 2, vel: 1, res: 7, luk: 1,
    hp: 70, vigore: 55, mana: 35, carico: 90,
    loc_nascita: "Loc_0008",
    abilita: ["Inamovibilità", "Mastro Fabbro", "Pelle Pietra"],
    bonus: "Resistenza: +20% HP",
    malus: "Velocità: -15% Movimento",
  },
  {
    id: "Razza_05", nome: "Goblinide",
    for: 2, int: 3, vel: 5, res: 1, luk: 4,
    hp: 45, vigore: 55, mana: 45, carico: 50,
    loc_nascita: "Loc_0005",
    abilita: ["Sopravvissuto", "Mano Lesta", "Furtività"],
    bonus: "Vigore: -20% consumo azioni",
    malus: "Social: -10% Reputazione iniziale",
  },
  {
    id: "Razza_06", nome: "Mezzo-Elfo",
    for: 3, int: 4, vel: 4, res: 2, luk: 2,
    hp: 45, vigore: 50, mana: 60, carico: 55,
    loc_nascita: "Loc_0002",
    abilita: ["Diplomazia", "Equilibrio", "Versatilità"],
    bonus: "Negozi: -10% Prezzi",
    malus: "Nessun bonus estremo",
  },
  {
    id: "Razza_07", nome: "Yuan-ti",
    for: 2, int: 5, vel: 4, res: 3, luk: 1,
    hp: 50, vigore: 50, mana: 60, carico: 50,
    loc_nascita: "Loc_0006",
    abilita: ["Sangue Freddo", "Ipnotismo", "Morso Tossico"],
    bonus: "Immune avvelenamento",
    malus: "Clima: -20% Stats in zone fredde",
  },
  {
    id: "Razza_08", nome: "Aarakocra",
    for: 2, int: 4, vel: 6, res: 1, luk: 2,
    hp: 40, vigore: 65, mana: 45, carico: 35,
    loc_nascita: "Loc_0007",
    abilita: ["Volo", "Sguardo Acuto", "Picchiata"],
    bonus: "Mappa: Viaggio -30%",
    malus: "Interni: -10% Difesa spazi chiusi",
  },
  {
    id: "Razza_09", nome: "Simsui",
    for: 1, int: 3, vel: 6, res: 1, luk: 4,
    hp: 40, vigore: 60, mana: 60, carico: 45,
    loc_nascita: "Loc_0010",
    abilita: ["Passo Felpato", "Sensi Acuti", "Mimetismo"],
    bonus: "Notte: +10% Velocità",
    malus: "Freddo: -10% HP fuori zone artiche",
  },
  {
    id: "Razza_10", nome: "Reptyle",
    for: 6, int: 2, vel: 3, res: 3, luk: 1,
    hp: 60, vigore: 55, mana: 30, carico: 85,
    loc_nascita: "Loc_0010",
    abilita: ["Squame Ossee", "Morso Letale", "Sangue Freddo"],
    bonus: "Acqua: +15% Rigenerazione",
    malus: "Freddo: -20% Velocità",
  },
];

export function getRazzaById(id: string): Razza | undefined {
  return RAZZE.find((r) => r.id === id);
}
