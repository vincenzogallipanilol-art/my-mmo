// ─────────────────────────────────────────────────────────────
// MERCI — ciò che si compra e si vende nella Borsa: una merce per regione, con un prezzo che cambia ogni giorno
// ─────────────────────────────────────────────────────────────

export type FormaMerce = "tegola" | "lingotto" | "cristallo" | "piuma" | "vaso" | "perla" | "fiore" | "ingranaggio" | "sacco" | "campana" | "pelle";
export type Merce = { id: string; nome: string; regione: string; base: number; forma: FormaMerce; colore: string };

// "base" è il prezzo medio in argento, intorno a cui il prezzo del giorno sale e scende
export const MERCI: Merce[] = [
  { id: "tegole", nome: "Tegole rosse", regione: "Mythalia", base: 24, forma: "tegola", colore: "#C4553A" },
  { id: "miele", nome: "Miele di timo", regione: "Elowen-Vale", base: 30, forma: "vaso", colore: "#E8A92E" },
  { id: "rottami", nome: "Rottami scelti", regione: "Xylos-Vam", base: 35, forma: "ingranaggio", colore: "#B07A4A" },
  { id: "pelli", nome: "Pelli selvagge", regione: "Terre Selvagge", base: 45, forma: "pelle", colore: "#96673F" },
  { id: "ferro", nome: "Ferro degli Orchi", regione: "Iron-Bastion", base: 55, forma: "lingotto", colore: "#8E9AA8" },
  { id: "piume", nome: "Piume del vento", regione: "Aethelgard", base: 60, forma: "piuma", colore: "#BFD9E6" },
  { id: "colori", nome: "Colori di Sirusei", regione: "Sirusei", base: 75, forma: "vaso", colore: "#D0589A" },
  { id: "spezie", nome: "Sette spezie", regione: "Helion-Oasis", base: 90, forma: "sacco", colore: "#D9792B" },
  { id: "campane", nome: "Campane dei monti", regione: "Zenith-Atra", base: 100, forma: "campana", colore: "#D8A840" },
  { id: "fiori", nome: "Fiori notturni", regione: "Nox-Calyx", base: 120, forma: "fiore", colore: "#A06BE0" },
  { id: "curiosita", nome: "Vetro nero", regione: "Obsidian-Bay", base: 140, forma: "cristallo", colore: "#6A5C8C" },
  { id: "perle", nome: "Perle di fiume", regione: "Riva June", base: 160, forma: "perla", colore: "#E6DCEB" },
  { id: "cristalli", nome: "Cristalli sonori", regione: "Luminalis", base: 180, forma: "cristallo", colore: "#5CC8E8" },
  { id: "gemme", nome: "Gemme dei Nani", regione: "Karak-Zul", base: 200, forma: "cristallo", colore: "#D8405A" },
];

export const COMMISSIONE = 5;            // percentuale trattenuta dalla Borsa su ogni vendita
export const PEZZI_PER_LIVELLO = 10;     // pezzi di ogni merce che si possono tenere, per livello del personaggio
export const GIORNI_GRAFICO = 30;
const MILLISECONDI_GIORNO = 24 * 60 * 60 * 1000;

// Numero del giorno di oggi: cambia alla stessa ora per tutti i giocatori
export function giornoDiOggi(): number {
  return Math.floor(Date.now() / MILLISECONDI_GIORNO);
}

// Numero tra -1 e 1 sempre uguale per lo stesso testo
function sorte(testo: string): number {
  let h = 2166136261;
  for (let i = 0; i < testo.length; i++) h = Math.imul(h ^ testo.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 0x7fffffff - 1;
}

// Onda irregolare che passa da un valore all'altro ogni "passo" giorni, senza salti
function onda(id: string, giorno: number, passo: number): number {
  const n = Math.floor(giorno / passo), q = (giorno / passo - n), dolce = q * q * (3 - 2 * q);
  return sorte(`${id}:${passo}:${n}`) * (1 - dolce) + sorte(`${id}:${passo}:${n + 1}`) * dolce;
}

// Prezzo in argento di una merce in un certo giorno: uguale per tutti, somma di onde lente e veloci
export function prezzoMerce(m: Merce, giorno: number): number {
  return Math.max(1, Math.round(m.base * Math.exp(onda(m.id, giorno, 11) * 0.34 + onda(m.id, giorno, 4) * 0.18 + onda(m.id, giorno, 1) * 0.07)));
}

// Prezzi degli ultimi giorni, dal più vecchio a oggi
export function storicoMerce(m: Merce, oggi: number): number[] {
  return Array.from({ length: GIORNI_GRAFICO }, (_, i) => prezzoMerce(m, oggi - GIORNI_GRAFICO + 1 + i));
}

// Argento che si riceve vendendo dei pezzi, tolta la commissione
export function ricavoMerce(prezzo: number, quantita: number): number {
  return Math.floor((prezzo * quantita * (100 - COMMISSIONE)) / 100);
}
