import type { Specie } from "./aspetto";

// ─────────────────────────────────────────────────────────────
// POPOLI — le 12 razze giocabili, una per segno, visibili anche prima dell'accesso
// (i dati completi stanno nella raccolta Razze, che si legge solo dopo l'accesso)
// ─────────────────────────────────────────────────────────────

export type Popolo = { specie: Specie; nome: string; segno: string; simbolo: string; elemento: "Fuoco" | "Terra" | "Aria" | "Acqua"; regioni: string[]; descrizione: string };

// Colore e simbolo dei quattro elementi delle razze
export const ELEMENTO_POPOLO: Record<Popolo["elemento"], { emoji: string; colore: string }> = {
  Fuoco: { emoji: "🔥", colore: "#F08A5A" },
  Terra: { emoji: "⛰️", colore: "#C8A673" },
  Aria:  { emoji: "🌪️", colore: "#A9D3DE" },
  Acqua: { emoji: "💧", colore: "#6FB4EE" },
};

export const POPOLI: Popolo[] = [
  { specie: "fennir", nome: "Fennir", segno: "Ariete", simbolo: "♈\uFE0E", elemento: "Fuoco", regioni: ["Helion-Oasis"], descrizione: "Volpi del deserto umanoidi, dalla pelliccia sabbia e rossiccia e dalle grandi orecchie. Portano abiti leggeri e corna d'ariete." },
  { specie: "orco", nome: "Orchi", segno: "Toro", simbolo: "♉\uFE0E", elemento: "Terra", regioni: ["Iron-Bastion"], descrizione: "Massicci, dalla pelle verde-grigia e dalle zanne sporgenti. Portano le cicatrici della guerra sotto pesanti armature di ferro." },
  { specie: "aarakocra", nome: "Aarakocra", segno: "Gemelli", simbolo: "♊\uFE0E", elemento: "Aria", regioni: ["Aethelgard"], descrizione: "Umani con zampe e braccia da uccello, coperti di piume su testa e spalle. Alcuni hanno l'aspetto del falco, altri del colibrì." },
  { specie: "simsui", nome: "Simsui", segno: "Cancro", simbolo: "♋\uFE0E", elemento: "Acqua", regioni: ["Sirusei"], descrizione: "Volpi delle nevi umanoidi, dalla pelliccia bianca e azzurra e dalla coda folta. Popolo di artisti sotto il simbolo del granchio." },
  { specie: "umano", nome: "Umani", segno: "Leone", simbolo: "♌\uFE0E", elemento: "Fuoco", regioni: ["Mythalia"], descrizione: "Umani di Mythalia, dai capelli lunghi e dalla barba curata. Portano armature leggere con dettagli dorati e il simbolo del leone." },
  { specie: "nano", nome: "Nani", segno: "Vergine", simbolo: "♍\uFE0E", elemento: "Terra", regioni: ["Karak-Zul"], descrizione: "Bassi e robusti, dalla lunga barba intrecciata. Fabbri di Karak-Zul, sempre accanto a martello e incudine." },
  { specie: "elfo", nome: "Elfi", segno: "Bilancia", simbolo: "♎\uFE0E", elemento: "Aria", regioni: ["Luminalis"], descrizione: "Alti e snelli, dalla pelle chiara e dalle lunghe orecchie a punta. Vestono abiti eleganti ornati dalla bilancia dorata." },
  { specie: "yuanti", nome: "Yuan-ti", segno: "Scorpione", simbolo: "♏\uFE0E", elemento: "Acqua", regioni: ["Obsidian-Bay", "Nox-Calyx"], descrizione: "Umani serpente con scaglie verdi e dorate su braccia e collo, occhi da rettile e lingua biforcuta. Vestono di scuro, sotto lo scorpione." },
  { specie: "ipopul", nome: "Ipopul", segno: "Sagittario", simbolo: "♐\uFE0E", elemento: "Fuoco", regioni: ["Elowen-Vale"], descrizione: "Nomadi arcieri dal corpo atletico e dalla pelle abbronzata. Non si separano mai da arco lungo e faretra." },
  { specie: "egitauro", nome: "Egitauri", segno: "Capricorno", simbolo: "♑\uFE0E", elemento: "Terra", regioni: ["Zenith-Atra"], descrizione: "Metà umani e metà capre: torso umano, zoccoli caprini, corna curve e barbetta. Popolo temprato dalla montagna." },
  { specie: "goblin", nome: "Goblinidi", segno: "Acquario", simbolo: "♒\uFE0E", elemento: "Aria", regioni: ["Xylos-Vam"], descrizione: "Piccoli e magri, dalla pelle verde, con orecchie e naso lunghi. Inventori carichi di occhiali, attrezzi e ingranaggi." },
  { specie: "batrace", nome: "Batraci", segno: "Pesci", simbolo: "♓\uFE0E", elemento: "Acqua", regioni: ["Riva June"], descrizione: "Rane bipedi dalla pelle verde e umida, con occhi grandi e zampe palmate. Agili saltatori e nuotatori." },
];

// Trova il popolo di una specie
export function popoloDi(specie: Specie | undefined): Popolo | undefined {
  return POPOLI.find((p) => p.specie === specie);
}
