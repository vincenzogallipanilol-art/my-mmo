import { POPOLI, type Popolo } from "./popoli";

// ─────────────────────────────────────────────────────────────
// ZODIACO — costellazione, stagione, segno complementare e scia dei 12 segni
// ─────────────────────────────────────────────────────────────

export type Costellazione = { stelle: [number, number][]; linee: [number, number][] }; // punti da 0 a 100
export type Segno = {
  nome: string; opposto: string;
  da: [number, number]; a: [number, number]; // primo e ultimo giorno della stagione: mese, giorno
  cielo: Costellazione;
  scia: { nome: string; forma: keyof typeof FORME_SCIA; colori: [string, string, string] };
};

// Disegni della scia lasciata camminando: 1 scuro, 2 medio, 3 chiaro
const FORME_SCIA = {
  goccia: ["..3..", ".32..", ".322.", "32221", "22211", ".111."],
  fiamma: ["..1..", ".12..", ".122.", "12321", "12331", ".121."],
  scheggia: ["..3..", ".322.", "32221", ".221.", "..1.."],
  piuma: ["....3", "..332", ".322.", "322..", "1...."],
};

export const SEGNI: Segno[] = [
  { nome: "Ariete", opposto: "Bilancia", da: [3, 21], a: [4, 19], cielo: { stelle: [[14, 62], [44, 40], [70, 38], [86, 50], [84, 62]], linee: [[0, 1], [1, 2], [2, 3], [3, 4]] }, scia: { nome: "scintille", forma: "fiamma", colori: ["#C2411C", "#F0843C", "#FFD27A"] } },
  { nome: "Toro", opposto: "Scorpione", da: [4, 20], a: [5, 20], cielo: { stelle: [[10, 18], [34, 42], [48, 54], [58, 48], [92, 22], [60, 62], [78, 80], [40, 68]], linee: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [2, 7]] }, scia: { nome: "schegge di ferro", forma: "scheggia", colori: ["#5A4632", "#96785A", "#D9C09A"] } },
  { nome: "Gemelli", opposto: "Sagittario", da: [5, 21], a: [6, 20], cielo: { stelle: [[28, 14], [30, 40], [24, 64], [18, 86], [64, 12], [66, 40], [70, 64], [80, 84]], linee: [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [1, 5], [0, 4]] }, scia: { nome: "piume chiare", forma: "piuma", colori: ["#7FA9BE", "#BCDCE6", "#FFFFFF"] } },
  { nome: "Cancro", opposto: "Capricorno", da: [6, 21], a: [7, 22], cielo: { stelle: [[50, 12], [48, 40], [52, 56], [20, 82], [82, 80]], linee: [[0, 1], [1, 2], [2, 3], [2, 4]] }, scia: { nome: "gocce d'argento", forma: "goccia", colori: ["#7E93AD", "#B7C9DC", "#FFFFFF"] } },
  { nome: "Leone", opposto: "Acquario", da: [7, 23], a: [8, 22], cielo: { stelle: [[24, 16], [38, 12], [44, 28], [32, 42], [30, 60], [70, 56], [92, 66], [72, 40]], linee: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 3]] }, scia: { nome: "fiamme dorate", forma: "fiamma", colori: ["#B4761A", "#F0B53C", "#FFF0A8"] } },
  { nome: "Vergine", opposto: "Pesci", da: [8, 23], a: [9, 22], cielo: { stelle: [[12, 30], [32, 38], [50, 46], [60, 66], [56, 88], [68, 40], [76, 18], [82, 60], [94, 74]], linee: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [3, 7], [7, 8]] }, scia: { nome: "schegge di roccia", forma: "scheggia", colori: ["#5E6A4C", "#98A878", "#DDE6B8"] } },
  { nome: "Bilancia", opposto: "Ariete", da: [9, 23], a: [10, 22], cielo: { stelle: [[50, 12], [22, 40], [74, 38], [18, 76], [30, 88], [80, 72]], linee: [[0, 1], [0, 2], [1, 2], [1, 3], [3, 4], [2, 5]] }, scia: { nome: "piume di luce", forma: "piuma", colori: ["#C9A84C", "#F0DFA0", "#FFFFFF"] } },
  { nome: "Scorpione", opposto: "Toro", da: [10, 23], a: [11, 21], cielo: { stelle: [[86, 14], [90, 28], [82, 42], [64, 34], [54, 46], [44, 66], [38, 84], [22, 88], [10, 76], [16, 62]], linee: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]] }, scia: { nome: "gocce di veleno", forma: "goccia", colori: ["#4B2A6E", "#8A4FC0", "#D6A6FF"] } },
  { nome: "Sagittario", opposto: "Gemelli", da: [11, 22], a: [12, 21], cielo: { stelle: [[14, 52], [36, 42], [34, 66], [48, 26], [54, 54], [72, 44], [70, 68], [88, 56]], linee: [[0, 1], [0, 2], [1, 2], [1, 3], [1, 4], [4, 5], [5, 7], [7, 6], [6, 4]] }, scia: { nome: "braci di freccia", forma: "fiamma", colori: ["#8E2A3E", "#E05A5A", "#FFC29A"] } },
  { nome: "Capricorno", opposto: "Cancro", da: [12, 22], a: [1, 19], cielo: { stelle: [[10, 26], [16, 36], [38, 70], [54, 80], [76, 56], [92, 34], [60, 38]], linee: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1]] }, scia: { nome: "schegge di ghiaccio", forma: "scheggia", colori: ["#5C7E96", "#9CC4D8", "#F2FBFF"] } },
  { nome: "Acquario", opposto: "Leone", da: [1, 20], a: [2, 18], cielo: { stelle: [[8, 44], [28, 32], [46, 24], [58, 34], [66, 22], [62, 54], [74, 70], [88, 84], [34, 60]], linee: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [5, 6], [6, 7], [1, 8]] }, scia: { nome: "sbuffi di vapore", forma: "piuma", colori: ["#8F9BA6", "#C6D2DA", "#FFFFFF"] } },
  { nome: "Pesci", opposto: "Vergine", da: [2, 19], a: [3, 20], cielo: { stelle: [[16, 12], [26, 22], [20, 34], [8, 26], [36, 56], [46, 84], [64, 70], [80, 54], [92, 46], [96, 58], [84, 64]], linee: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 7]] }, scia: { nome: "scia d'acqua", forma: "goccia", colori: ["#2C6FB0", "#5FB0EC", "#D2F0FF"] } },
];

const TAPPE_STELLE = [1, 2, 4, 6, 9, 12, 16, 20, 25, 30, 36]; // livello a cui si accende ogni stella

// Trova il segno dal nome
export function segnoDi(nome: string | undefined): Segno | undefined {
  return SEGNI.find((s) => s.nome === nome);
}

// Quante stelle della costellazione sono accese a un livello, e a che livello si accende la prossima
export function stelleAccese(s: Segno, livello: number): { accese: number; prossima: number | null } {
  const tappe = TAPPE_STELLE.slice(0, s.cielo.stelle.length), accese = tappe.filter((l) => l <= livello).length;
  return { accese, prossima: tappe[accese] ?? null };
}

// Dice se un segno è nella sua stagione, secondo la data vera
export function inStagione(s: Segno, oggi: Date = new Date()): boolean {
  const n = (oggi.getMonth() + 1) * 100 + oggi.getDate(), da = s.da[0] * 100 + s.da[1], a = s.a[0] * 100 + s.a[1];
  return da <= a ? n >= da && n <= a : n >= da || n <= a;
}

// Popolo che porta il segno complementare
export function popoloComplementare(p: Popolo): Popolo | undefined {
  const opposto = segnoDi(p.segno)?.opposto;
  return POPOLI.find((q) => q.segno === opposto);
}

// Disegno della scia con i colori del segno, riga per riga
export function disegnoScia(s: Segno): string[][] {
  return FORME_SCIA[s.scia.forma].map((r) => [...r].map((c) => (c === "." ? "" : s.scia.colori[+c - 1])));
}
