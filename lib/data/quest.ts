export type Quest = {
  id: string;
  titolo: string;
  tipo: "Principale" | "Giornaliera" | "Secondaria";
  descrizione: string;
  premio_oro: number;
  premio_exp: number;
  cooldown: string;
  obiettivo: string;
};

export const QUESTS: Quest[] = [
  {
    id: "qst_01",
    titolo: "Il Primo Passo",
    tipo: "Principale",
    descrizione: "Consegna il pacco all'oste di Mythalia e ricevi la sua ricompensa.",
    premio_oro: 100,
    premio_exp: 500,
    cooldown: "0",
    obiettivo: "Parla con Barnaby l'oste a Mythalia",
  },
  {
    id: "qst_02",
    titolo: "Caccia ai Lupi",
    tipo: "Giornaliera",
    descrizione: "La foresta vicino alla città è infestata di lupi. Sconfiggine 5 per proteggere i viandanti.",
    premio_oro: 250,
    premio_exp: 1200,
    cooldown: "24h",
    obiettivo: "Sconfiggi 5 lupi nel bosco (0/5)",
  },
  {
    id: "qst_04",
    titolo: "La Guarigione",
    tipo: "Principale",
    descrizione: "Sorella Aria ha bisogno di erbe medicinali rare. Porta le erbe alla guaritrice.",
    premio_oro: 300,
    premio_exp: 600,
    cooldown: "0",
    obiettivo: "Porta le erbe a Sorella Aria",
  },
];

export const TIPO_BADGE: Record<Quest["tipo"], string> = {
  Principale:  "#D4AF37",
  Giornaliera: "#4ECDC4",
  Secondaria:  "#95A5A6",
};
