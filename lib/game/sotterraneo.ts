// ─────────────────────────────────────────────────────────────
// SOTTERRANEO — il piccolo dungeon dentro ogni galleria: stanze, cunicoli, nemici, casse e due uscite.
// Mentre l'eroe è dentro prende il posto del mondo di superficie; la stessa galleria è sempre uguale
// ─────────────────────────────────────────────────────────────

import { NOMI_RACCOLTA } from "../data/attivita";
import { nelDiario, segnaNelDiario } from "./diario";
import type { Tipo } from "./figure";
import { CASELLA_PX, ZONA, type Oggetto, type Zona } from "./mondo";
import { caso } from "./natura";
import { INSEDIAMENTI } from "./rilievo";
import { giaFatta, type Scoperta } from "./scoperte";

export const LARGO = 68, ALTO = 42;        // caselle del sotterraneo
export type Tema = 0 | 1 | 2;              // 0 grotta, 1 miniera, 2 cripta
type Caso = ReturnType<typeof caso>;
type Punto = { x: number; y: number };
type Stanza = { x: number; y: number; w: number; h: number };
export type Abitatore = Punto & { chiave: string; nome: string; guardiano: boolean }; // in caselle del mondo
export type Sotterraneo = {
  id: string; nome: string; tema: Tema; c0: number; r0: number;
  suolo: Uint8Array;                       // 1 dove si cammina
  caselle: Uint8Array;                     // stessi valori delle caselle del mondo
  fissi: Oggetto[];                        // pareti, torce e arredi
  luci: Punto[];                           // torce, in pixel disegnati
  uscite: [Scoperta, Scoperta];            // ovest ed est
  casse: Scoperta[];                       // l'ultima è quella del guardiano
  vene: Scoperta[];                        // cristalli da raccogliere
  abitatori: Abitatore[];
  esplorate: Uint8Array;                   // caselle già viste, per il radar
  da: 0 | 1;                               // uscita da cui si è entrati
  bocche: [Punto, Punto];                  // le due uscite in superficie, in caselle
  verso: string;                           // luogo più vicino all'uscita opposta
};

const PARETE = 4;                          // caselle di roccia tra due stanze una sopra l'altra: lo spazio della parete disegnata
const PASSO_TORCE = 6;                     // caselle tra una torcia e l'altra
const VARIANTI_PARETE = 4;
const VISTA = 9;                           // caselle attorno all'eroe che finiscono sul radar
const RUOTE: Record<Tema, [string[], string[]][]> = {
  // Per ogni tema, ai livelli bassi, medi e alti: chi vive nei cunicoli e chi fa la guardia al forziere
  0: [[["Pipistrello Gigante", "Ragno Tessitore"], ["Centipede Gigante"]], [["Ragno Tessitore", "Centipede Gigante", "Pipistrello Gigante"], ["Troll di Pietra"]], [["Centipede Gigante", "Troll di Pietra"], ["Beholder"]]],
  1: [[["Pipistrello Gigante", "Wererat"], ["Ragno Tessitore"]], [["Wererat", "Centipede Gigante"], ["Golem"]], [["Wererat", "Golem"], ["Elementale Terra"]]],
  2: [[["Spettro", "Arciere Scheletro"], ["Scheletro"]], [["Scheletro", "Ghoul", "Arciere Scheletro"], ["Zombie"]], [["Ghoul", "Ombra", "Zombie"], ["Lich"]]],
};
const LIVELLI = [6, 16];                   // livelli dell'eroe da cui compaiono creature più forti
const ARREDI_TEMA: Record<Tema, [Tipo, number, number][]> = { // figura, variante, valore della casella
  0: [["stalagmite", 0, 4], ["stalagmite", 1, 4], ["cristallo", 0, 4], ["cristallo", 1, 4], ["funghi", 0, 0], ["ossa", 0, 0]],
  1: [["carrello", 0, 4], ["puntello", 0, 4], ["cristallo", 2, 4], ["stalagmite", 0, 4], ["ossa", 0, 0]],
  2: [["sarcofago", 0, 4], ["pilastro", 0, 4], ["ossa", 0, 0], ["ossa", 1, 0], ["pilastro", 1, 4]],
};

let attivo: Sotterraneo | null = null;
let zone = new Map<number, Zona>();
export const statoSotto = { versione: 0 }; // cresce ogni volta che si entra o si esce

// Restituisce il sotterraneo in cui si trova l'eroe; null in superficie
export function sotterraneo(): Sotterraneo | null {
  return attivo;
}

// Dice se in una casella del mondo c'è pavimento
export function pavimento(s: Sotterraneo, c: number, r: number): boolean {
  const x = c - s.c0, y = r - s.r0;
  return x >= 0 && y >= 0 && x < LARGO && y < ALTO && s.suolo[y * LARGO + x] === 1;
}

// ── Scavo ─────────────────────────────────────────────────────

// Apre un rettangolo di pavimento
function scava(suolo: Uint8Array, { x, y, w, h }: Stanza) {
  for (let r = Math.max(5, y); r < Math.min(ALTO - 3, y + h); r++) for (let c = Math.max(2, x); c < Math.min(LARGO - 2, x + w); c++) suolo[r * LARGO + c] = 1;
}

// Scava un cunicolo largo tre caselle tra i centri di due stanze: in orizzontale, in verticale, ancora in orizzontale
function cunicolo(suolo: Uint8Array, a: Stanza, b: Stanza, piega: number) {
  const ax = a.x + (a.w >> 1), ay = a.y + (a.h >> 1), bx = b.x + (b.w >> 1), by = b.y + (b.h >> 1), m = Math.round(ax + (bx - ax) * piega);
  const tratto = (x0: number, y0: number, x1: number, y1: number) => scava(suolo, { x: Math.min(x0, x1) - 1, y: Math.min(y0, y1) - 1, w: Math.abs(x1 - x0) + 3, h: Math.abs(y1 - y0) + 3 });
  tratto(ax, ay, m, ay); tratto(m, ay, m, by); tratto(m, by, bx, by);
}

// Rende irregolari i bordi delle stanze di grotte e miniere, con piccole nicchie
function consuma(suolo: Uint8Array, stanze: Stanza[], a: Caso) {
  for (const s of stanze) for (let k = 0; k < 5; k++) {
    const w = 2 + Math.floor(a() * 3), h = 2 + Math.floor(a() * 2), lato = a() < 0.5;
    scava(suolo, { x: lato ? s.x - 1 + Math.floor(a() * (s.w - w)) : a() < 0.5 ? s.x - 2 : s.x + s.w - w + 2, y: lato ? (a() < 0.5 ? s.y - 1 : s.y + s.h - h + 1) : s.y + Math.floor(a() * Math.max(1, s.h - h)), w, h });
  }
}

// Toglie la roccia troppo sottile tra due pavimenti, che la parete disegnata coprirebbe
function assottiglia(suolo: Uint8Array) {
  for (let giro = 0; giro < 3; giro++) for (let c = 0; c < LARGO; c++) {
    let ultimo = -99;
    for (let r = 0; r < ALTO; r++) {
      if (!suolo[r * LARGO + c]) continue;
      if (r - ultimo > 1 && r - ultimo <= PARETE) for (let q = ultimo + 1; q < r; q++) suolo[q * LARGO + c] = 1;
      ultimo = r;
    }
  }
}

// Crea un punto con cui interagire dentro il sotterraneo
function tocca(id: string, tipo: Scoperta["tipo"], nome: string, x: number, y: number, seme: number): Scoperta {
  return { id, tipo, nome, x: x + 0.5, y: y + 0.85, c: x, r: y, largo: 1, fondo: 1, valore: 0, seme, indice: 0 };
}

// Costruisce il sotterraneo di una galleria: l'ingresso ovest sta sotto la sua bocca, così la posizione sul mondo resta sensata
function costruisci(q: Scoperta, livello: number): Sotterraneo {
  const altra = q.uscita!, daOvest = q.x < altra.x, bocca = { x: Math.floor(q.x) + 0.5, y: q.y + 1.05 }, bocche: [Punto, Punto] = daOvest ? [bocca, altra] : [altra, bocca];
  const seme = Math.floor(bocche[0].x) * 31 + Math.floor(bocche[1].x) * 17, a = caso(seme), tema = Math.floor(a() * 3) as Tema;
  const c0 = Math.floor(bocche[0].x) - 7, r0 = Math.max(0, Math.floor(bocche[0].y) - 21), suolo = new Uint8Array(LARGO * ALTO);

  // Ingresso, tre stanze ad altezze diverse, uscita; di lato la stanza del forziere
  const inAlto = a() < 0.5, su = (alto: boolean, h: number) => (alto ? 7 + Math.floor(a() * 3) : ALTO - 5 - h - Math.floor(a() * 3));
  const h1 = 7 + Math.floor(a() * 3), h2 = 7 + Math.floor(a() * 2), h3 = 7 + Math.floor(a() * 3);
  const ovest = { x: 3, y: 17 + Math.floor(a() * 4), w: 9, h: 7 }, est = { x: LARGO - 12, y: 15 + Math.floor(a() * 6), w: 9, h: 7 };
  const uno = { x: 15 + Math.floor(a() * 2), y: su(inAlto, h1), w: 11, h: h1 }, due = { x: 29, y: 16 + Math.floor(a() * 4), w: 11, h: h2 }, tre = { x: 43, y: su(!inAlto, h3), w: 11, h: h3 };
  const forziere = { x: 28 + Math.floor(a() * 4), y: su(a() < 0.5, 7), w: 10, h: 7 };
  const via = [ovest, uno, due, tre, est], stanze = [...via, forziere];
  for (const s of stanze) scava(suolo, s);
  if (tema !== 2) consuma(suolo, [uno, due, tre, forziere], a);
  for (let i = 0; i + 1 < via.length; i++) cunicolo(suolo, via[i], via[i + 1], 0.5);
  cunicolo(suolo, due, forziere, 0.5);
  assottiglia(suolo);

  const piano = (c: number, r: number) => c >= 0 && r >= 0 && c < LARGO && r < ALTO && suolo[r * LARGO + c] === 1;
  // Prima casella di pavimento sotto la parete di una stanza, nella colonna data
  const sottoParete = (s: Stanza, c: number) => { let r = s.y + (s.h >> 1); while (piano(c, r - 1)) r--; return r; };
  const caselle = new Uint8Array(LARGO * ALTO).map((_, i) => (suolo[i] ? 0 : 1)), fissi: Oggetto[] = [], luci: Punto[] = [];
  const metti = (tipo: Tipo, variante: number, x: number, y: number) => fissi.push({ tipo, variante, x: Math.round((c0 + x) * CASELLA_PX), y: Math.round((r0 + y) * CASELLA_PX) });

  // Porte: una luce in fondo alla parete delle due stanze estreme
  const porte = [ovest, est].map((s) => { const c = s.x + (s.w >> 1); return { c, r: sottoParete(s, c) }; });
  const uscite = porte.map((p, i) => ({ ...tocca(q.id + ":uscita", "uscita", i ? "Uscita a Est" : "Uscita a Ovest", c0 + p.c, r0 + p.r, i), largo: 2, uscita: bocche[i] })) as [Scoperta, Scoperta];
  for (const p of porte) { metti("varco", 0, p.c + 0.5, p.r + 0.02); luci.push({ x: (c0 + p.c + 0.5) * CASELLA_PX, y: (r0 + p.r + 0.4) * CASELLA_PX }); }

  // Pareti e torce
  for (let r = 1; r < ALTO; r++) for (let c = 0; c < LARGO; c++) if (piano(c, r) && !piano(c, r - 1)) {
    metti("parete", tema * VARIANTI_PARETE + ((c * 7 + r * 3 + seme) % VARIANTI_PARETE), c + 0.5, r);
    if (!((c + r) % PASSO_TORCE) && porte.every((p) => Math.abs(p.c - c) > 2 || Math.abs(p.r - r) > 3)) { metti("torcia", tema, c + 0.5, r + 0.01); luci.push({ x: (c0 + c + 0.5) * CASELLA_PX, y: (r0 + r + 0.2) * CASELLA_PX }); }
  }

  // Casse: una lungo la via, una nella stanza del guardiano
  const cassa = (s: Stanza, n: number) => { const c = s.x + 2 + Math.floor(a() * (s.w - 4)), r = sottoParete(s, c); caselle[r * LARGO + c] = 6; return tocca(`${q.id}:cassa${n}`, "cassa", n ? "Forziere" : "Cassa", c0 + c, r0 + r, n); };
  const casse = [cassa(a() < 0.5 ? uno : tre, 0), cassa(forziere, 1)];

  // Arredi nelle stanze, mai due vicini e mai sui cunicoli: si passa sempre
  const occupate = new Set<number>(casse.map((q) => (q.r - r0) * LARGO + q.c - c0)), vietate = new Uint8Array(LARGO * ALTO);
  for (let i = 0; i + 1 < via.length; i++) cunicolo(vietate, via[i], via[i + 1], 0.5);
  cunicolo(vietate, due, forziere, 0.5);
  for (const s of [uno, due, tre, forziere, ovest, est]) for (let k = 0, messi = 0; k < 40 && messi < 5; k++) {
    const c = s.x + Math.floor(a() * s.w), r = s.y + Math.floor(a() * s.h), vicine = [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => (r + j) * LARGO + c + i));
    if (porte.some((p) => Math.hypot(p.c - c, p.r - r) < 3.5) || vietate[r * LARGO + c] || vicine.some((n) => !suolo[n] || occupate.has(n))) continue;
    const [tipo, variante, valore] = ARREDI_TEMA[tema][Math.floor(a() * ARREDI_TEMA[tema].length)];
    occupate.add(r * LARGO + c);
    if (valore) caselle[r * LARGO + c] = valore;
    metti(tipo, variante, c + 0.5, r + 0.8);
    if (tipo === "cristallo") luci.push({ x: (c0 + c + 0.5) * CASELLA_PX, y: (r0 + r + 0.8) * CASELLA_PX });
    messi++;
  }

  // Chi ci vive: uno per stanza lungo la via, due in quella di mezzo, e il guardiano davanti al forziere
  const [comuni, capi] = RUOTE[tema][livello >= LIVELLI[1] ? 2 : livello >= LIVELLI[0] ? 1 : 0], abitatori: Abitatore[] = [];
  const ospita = (s: Stanza, nome: string, guardiano = false) => {
    for (let k = 0; k < 60; k++) {
      const c = s.x + 1 + Math.floor(a() * (s.w - 2)), r = s.y + 1 + Math.floor(a() * (s.h - 2));
      if (caselle[r * LARGO + c] || abitatori.some((q) => Math.hypot(q.x - c0 - c, q.y - r0 - r) < 3)) continue;
      abitatori.push({ x: c0 + c + 0.5, y: r0 + r + 0.5, chiave: `${q.id}:nemico${abitatori.length}`, nome, guardiano });
      return;
    }
  };
  for (const s of [uno, due, due, tre]) ospita(s, comuni[Math.floor(a() * comuni.length)]);
  ospita(forziere, capi[0], true);

  // Una vena di cristalli contro la parete di una stanza, dove non c'è altro
  const vene: Scoperta[] = [];
  for (const s of [due, uno, tre]) for (let c = s.x + 1; c < s.x + s.w - 2 && !vene.length; c++) {
    const r = sottoParete(s, c), posto = [r * LARGO + c, r * LARGO + c + 1];
    if (r !== sottoParete(s, c + 1) || posto.some((n) => !suolo[n] || vietate[n] || caselle[n]) || [-1, 0, 1, 2].some((i) => occupate.has(r * LARGO + c + i) || occupate.has((r + 1) * LARGO + c + i)) || abitatori.some((q) => Math.hypot(q.x - c0 - c, q.y - r0 - r) < 2)) continue;
    for (const n of posto) caselle[n] = 4;
    metti("raccolta", 2, c + 1, r + 0.85);
    luci.push({ x: (c0 + c + 1) * CASELLA_PX, y: (r0 + r + 0.6) * CASELLA_PX });
    vene.push({ ...tocca(`${q.id}:vena`, "attivita", NOMI_RACCOLTA.galleria, c0 + c, r0 + r, 0), x: c0 + c + 1, largo: 2, attivita: "raccolta", luogo: "galleria" });
  }

  const da = daOvest ? 0 : 1, arrivo = bocche[1 - da];
  const verso = INSEDIAMENTI.reduce((p, e) => (Math.hypot(e.x - arrivo.x, e.y - arrivo.y) < Math.hypot(p.x - arrivo.x, p.y - arrivo.y) ? e : p)).nome;
  return { id: q.id, nome: q.nome, tema, c0, r0, suolo, caselle, fissi, luci, uscite, casse, vene, abitatori, esplorate: new Uint8Array(LARGO * ALTO), da, bocche, verso };
}

// ── Uso ───────────────────────────────────────────────────────

// Entra nella galleria toccata e dà il punto in cui si trova l'eroe, in caselle
export function entraNelSotterraneo(q: Scoperta, livello: number): Punto {
  attivo = costruisci(q, livello);
  zone = new Map();
  statoSotto.versione++;
  const u = attivo.uscite[attivo.da];
  return { x: u.x, y: u.r + 1.6 };
}

// Torna in superficie
export function lasciaSotterraneo() {
  if (!attivo) return;
  attivo = null;
  zone = new Map();
  statoSotto.versione++;
}

// Rifà le figure dopo che una cassa è stata aperta
export function rinfrescaSotterraneo() {
  zone = new Map();
}

// Dà una zona del sotterraneo, nello stesso formato di quelle del mondo
export function zonaSotto(s: Sotterraneo, zc: number, zr: number): Zona {
  const k = zr * 4096 + zc;
  let z = zone.get(k);
  if (z) return z;
  const caselle = new Uint8Array(ZONA * ZONA).fill(1);
  for (let r = 0; r < ZONA; r++) for (let c = 0; c < ZONA; c++) {
    const x = zc * ZONA + c - s.c0, y = zr * ZONA + r - s.r0;
    if (x >= 0 && y >= 0 && x < LARGO && y < ALTO) caselle[r * ZONA + c] = s.caselle[y * LARGO + x];
  }
  const L = ZONA * CASELLA_PX, tutti = [...s.fissi, ...s.casse.map((q): Oggetto => ({ tipo: "cassa", variante: giaFatta(q) ? 1 : 0, x: Math.round(q.x * CASELLA_PX), y: Math.round(q.y * CASELLA_PX) }))];
  z = { caselle, tane: [], bioma: 0, oggetti: tutti.filter((o) => Math.floor(o.x / L) === zc && Math.floor((o.y - 1) / L) === zr) };
  zone.set(k, z);
  return z;
}

// Dice se un abitatore è già stato vinto nelle ultime 24 ore
export function vinto(q: Abitatore): boolean {
  return nelDiario(q.chiave, true);
}

// Segna un abitatore come vinto: tornerà domani
export function segnaVinto(q: Abitatore) {
  segnaNelDiario(q.chiave);
}

// Dice se il forziere è ancora sorvegliato
export function sorvegliato(q: Scoperta): boolean {
  return !!attivo && q.id === attivo.casse[1].id && attivo.abitatori.some((g) => g.guardiano && !vinto(g));
}

// Dice se si sta uscendo dalla parte opposta a quella d'ingresso per la prima volta oggi, e lo segna
export function traversata(q: Scoperta): boolean {
  const chiave = q.id.replace(":uscita", ":traversata");
  if (!attivo || q.seme === attivo.da || nelDiario(chiave, true)) return false;
  segnaNelDiario(chiave);
  return true;
}

// Segna sul radar le caselle attorno all'eroe; dice se ne ha aggiunte
export function esplora(s: Sotterraneo, x: number, y: number): boolean {
  let nuove = false;
  const cx = Math.floor(x) - s.c0, cy = Math.floor(y) - s.r0;
  for (let r = Math.max(0, cy - VISTA); r <= Math.min(ALTO - 1, cy + VISTA); r++) for (let c = Math.max(0, cx - VISTA); c <= Math.min(LARGO - 1, cx + VISTA); c++) {
    const i = r * LARGO + c;
    if (!s.esplorate[i] && Math.hypot(c - cx, r - cy) <= VISTA) { s.esplorate[i] = 1; nuove = true; }
  }
  return nuove;
}

// Dice se un punto, in caselle del mondo, è già stato visto
export function esplorato(s: Sotterraneo, x: number, y: number): boolean {
  return s.esplorate[(Math.floor(y) - s.r0) * LARGO + Math.floor(x) - s.c0] === 1;
}
