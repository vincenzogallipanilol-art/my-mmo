import { forzaTotale } from "./Creature";
import { getRazzaByNome } from "./razze";

// ─────────────────────────────────────────────────────────────
// TORNEI — categorie, quote, premi e tabellone degli avversari (1 oro vale 500 argento)
// ─────────────────────────────────────────────────────────────

export type TierTorneo = {
  id:            string;
  nome:          string;
  emoji:         string;
  colore:        string;       // colore accent del tier
  livello_min:   number;
  rounds:        number;
  quota_argento: number;       // 0 = gratis
  quota_oro:     number;
  quota_diamanti:number;
  premio_argento:number;
  premio_oro:    number;
  premio_diamanti:number;
  avversari:     string[];     // nemici da cui si pescano i turni prima della finale
  campione:      string;       // avversario dell'ultimo turno
  descrizione:   string;
};

export const TIER_TORNEI: TierTorneo[] = [
  {
    id:             "bronzo",
    nome:           "Torneo di Bronzo",
    emoji:          "🥉",
    colore:         "#CD7F32",
    livello_min:    1,
    rounds:         3,
    quota_argento:  0,
    quota_oro:      0,
    quota_diamanti: 0,
    premio_argento: 500,
    premio_oro:     0,
    premio_diamanti:0,
    avversari:      ["Pipistrello Gigante", "Coboldo", "Serpente Reale", "Imp", "Ragno Tessitore", "Lupo Grigio", "Goblin Sciamano", "Scheletro"],
    campione:       "Gnoll",
    descrizione:    "Aperto a tutti. Tre turni contro bestie e nemici minori.",
  },
  {
    id:             "argento",
    nome:           "Torneo d'Argento",
    emoji:          "🥈",
    colore:         "#C0C0C0",
    livello_min:    5,
    rounds:         5,
    quota_argento:  300,
    quota_oro:      0,
    quota_diamanti: 0,
    premio_argento: 0,
    premio_oro:     3,
    premio_diamanti:0,
    avversari:      ["Wererat", "Arpia", "Aquila Gigante", "Slime", "Naga", "Recluta Corrotta", "Ghoul", "Ombra"],
    campione:       "Gargoyle",
    descrizione:    "Cinque turni. In finale aspetta il Gargoyle di Aethelgard.",
  },
  {
    id:             "oro",
    nome:           "Torneo d'Oro",
    emoji:          "🥇",
    colore:         "#D4AF37",
    livello_min:    10,
    rounds:         7,
    quota_argento:  0,
    quota_oro:      2,
    quota_diamanti: 0,
    premio_argento: 0,
    premio_oro:     8,
    premio_diamanti:5,
    avversari:      ["Naga", "Centipede Gigante", "Cinghiale", "Elementale Aria", "Zombie", "Centauro", "Hellhound", "Efreet", "Tigre Denti Sciabola", "Lamia"],
    campione:       "Minotauro",
    descrizione:    "Sette turni. In finale aspetta il Minotauro.",
  },
  {
    id:             "diamante",
    nome:           "Torneo di Diamante",
    emoji:          "💎",
    colore:         "#74C0FC",
    livello_min:    20,
    rounds:         10,
    quota_argento:  0,
    quota_oro:      5,
    quota_diamanti: 0,
    premio_argento: 0,
    premio_oro:     20,
    premio_diamanti:30,
    avversari:      ["Doppelganger", "Lich", "Vampiro Minore", "Silvano", "Elementale Fuoco", "Succube", "Elementale Acqua", "Squalo Bianco", "Orco Nero", "Mummia", "Uomo Cinghiale", "Orso Bruno"],
    campione:       "Licantropo",
    descrizione:    "Dieci turni. Il Licantropo di Nox-Calyx non fa sconti.",
  },
  {
    id:             "platino",
    nome:           "Torneo di Platino",
    emoji:          "🏆",
    colore:         "#E8E8E8",
    livello_min:    35,
    rounds:         15,
    quota_argento:  0,
    quota_oro:      15,
    quota_diamanti: 10,
    premio_argento: 0,
    premio_oro:     0,
    premio_diamanti:150,
    avversari:      ["Grifone", "Wyvern", "Minotauro Maggiore", "Beholder", "Golem", "Uomo Orso", "Manticora", "Troll di Pietra", "Cavaliere della Morte", "Idra", "Elementale Terra", "Kraken Minore", "Mammut", "Demone Maggiore", "Golem di Ferro"],
    campione:       "Drago Non-Morto",
    descrizione:    "Quindici turni. In finale aspetta il Drago Non-Morto di Drakon-Spire.",
  },
];

// Cerca una categoria di torneo dal suo id
export function getTierById(id: string): TierTorneo | undefined {
  return TIER_TORNEI.find((t) => t.id === id);
}

// Sorteggia gli avversari di un torneo: dal più debole al più forte, con il campione all'ultimo turno
export function creaTabellone(tier: TierTorneo): string[] {
  const urna = [...tier.avversari], scelti: string[] = [];
  while (scelti.length < tier.rounds - 1 && urna.length) scelti.push(...urna.splice(Math.floor(Math.random() * urna.length), 1));
  return [...scelti.sort((a, b) => potenza(a) - potenza(b)), tier.campione];
}

// Misura quanto è forte un nemico, solo per metterli in ordine
function potenza(nome: string): number {
  const r = getRazzaByNome(nome);
  return r ? forzaTotale(r) : 0;
}
