// ─────────────────────────────────────────────────────────────
// ROUTINE — la giornata degli NPC: a che ora vanno al lavoro, in piazza, a passeggio o a casa,
// e come ci arrivano camminando. Un giorno nel gioco dura 24 minuti, uguale per tutti i giocatori
// ─────────────────────────────────────────────────────────────

import { CASE, TIPI_CASA, type Casa } from "../data/Case";
import type { NpcRecord } from "../data/Npc";
import type { Abitante } from "./abitanti";
import { casellaPostazione, citta, larga } from "./citta";
import { portaCasa } from "./edifici";
import { CASELLA_PX, TILE_SIZE } from "./mondo";
import { insediamentoVicino, type Insediamento } from "./rilievo";
import { cercaStrada, inVista, libera, puntoCalpestabile, type Punto } from "./strade";

export type Cosa = "casa" | "lavoro" | "piazza" | "passeggio" | "ronda" | "visita";
export type Passo = { da: string; fa: Cosa; dove?: string }; // da: ora di inizio, "08:00"; dove: la casa da visitare

export const COSE: Record<Cosa, string> = { lavoro: "Lavora", casa: "Sta in casa", piazza: "Sta in piazza", passeggio: "Passeggia", ronda: "Fa la ronda", visita: "Va in un edificio" };
export const GESTI: Record<string, string> = {
  martella: "Batte sull'incudine", sega: "Sega il legno", rimesta: "Rimesta il calderone", serve: "Serve al banco", spazza: "Spazza", legge: "Legge", beve: "Beve", parla: "Chiacchiera", guardia: "Monta la guardia",
};

// Cosa sta facendo un NPC che ha una routine; le strade sono in caselle, i tempi in millisecondi
export type Vivo = {
  ang: number; gesto: string | null; daQuando: number; cammina: boolean; percorsa: number; // direzione, gesto e da quando, unità percorse
  dentro: boolean;                                                                      // è in casa: non si vede, ma si può bussare
  piano: Attimo | null; pianoFino: number;                                               // prossimo impegno, e fino a quando non va ricalcolato
  visto: number; chiave: string; tappe: Punto[]; sosta: number;
};

type Attimo = Punto & { gesto: string | null; dentro: boolean; ang: number | null; scelto?: boolean }; // scelto: un punto qualunque, a cui si può rinunciare

const ORA = 60000;                // millisecondi veri di un'ora del gioco
const RIPENSA = 250;              // ogni quanti millisecondi guarda che ora è
const VELOCITA = 0.9;             // unità per aggiornamento
const LONTANO = 120000;           // dopo quanto tempo un NPC non visto ricompare direttamente dove deve essere
const CASELLE_ESPLORATE = 6000;   // per cercare una strada dentro un abitato
const LAVORA = 46, TURNO = 60;    // secondi alla postazione, e di un turno intero: il resto sta dentro la bottega
const PAUSA = 3, OGNI = 16;       // ogni quanti secondi smette un momento, e per quanto
const SI_FERMA = 46, ATTESA = 3000, RIPRENDE = 9000; // distanza a cui lascia passare l'eroe, per quanto, e quando può rifarlo
const DI_GUARDIA = /guardia|guardiano|sentinella|soldato|legion|vedetta|arciere/;

// Dice che ora è nel gioco, da 0 a 24
export function oraDelGioco(ms = Date.now()): number {
  return (ms / ORA) % 24;
}

// Trasforma "08:30" in 8.5; null se non è un'ora
export function inOre(testo: string): number | null {
  const q = /^(\d{1,2}):(\d{2})$/.exec(testo.trim());
  return q && +q[1] < 24 && +q[2] < 60 ? +q[1] + +q[2] / 60 : null;
}

// Trova una casa del pannello dal suo id
export function casaDi(id?: string): Casa | undefined {
  return id ? CASE.find((k) => k.id === id) : undefined;
}

// Dice in quale abitato sta una casa
export function borgoDi(k: Casa | undefined): Insediamento | null {
  return k ? insediamentoVicino(k.c + larga(k) / 2, k.r) : null;
}

// Dice in quale abitato vive un NPC: quello del lavoro o, se non ne ha, quello della casa
export function dimora(n: NpcRecord): Insediamento | null {
  return borgoDi(casaDi(n.lavoro)) ?? borgoDi(casaDi(n.casa));
}

// Dice se un NPC ha una giornata da seguire, o se resta fermo al suo posto
export function haRoutine(n: NpcRecord): boolean {
  return !!(n.routine?.length || casaDi(n.casa) || casaDi(n.lavoro));
}

// Compone la giornata tipica di un mestiere, rispettando l'orario della scheda; la sera si va in taverna, se ce n'è una
export function routineTipica(n: Pick<NpcRecord, "ruolo" | "orario" | "casa" | "lavoro">): Passo[] {
  const [a, b] = n.orario.split("/").map(inOre), apre = a ?? 7, chiude = b ?? 19, borgo = borgoDi(casaDi(n.lavoro)) ?? borgoDi(casaDi(n.casa));
  const taverna = borgo && CASE.find((k) => k.tipo === "taverna" && k.id !== n.lavoro && borgoDi(k) === borgo);
  const lavoro: Cosa = DI_GUARDIA.test(n.ruolo.toLowerCase()) ? "ronda" : n.lavoro ? "lavoro" : "passeggio", durata = (chiude - apre + 24) % 24;
  // Scrive un'ora contando da quella di apertura
  const alle = (dopo: number) => { const m = Math.round(((apre + dopo + 48) % 24) * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  const passi: Passo[] = [{ da: alle(0), fa: lavoro }, { da: alle(durata * 0.5), fa: "piazza" }, { da: alle(durata * 0.6), fa: lavoro }, taverna ? { da: alle(durata), fa: "visita", dove: taverna.id } : { da: alle(durata), fa: "passeggio" }, { da: alle(durata + 3), fa: n.casa ? "casa" : "piazza" }];
  return passi.sort((p, q) => p.da.localeCompare(q.da));
}

// Dice cosa prevede la routine a una certa ora: prima del primo passo vale l'ultimo del giorno prima
export function passoAlle(passi: Passo[], ora: number): Passo | undefined {
  const validi = passi.map((p) => ({ p, h: inOre(p.da) ?? 0 })).sort((a, b) => a.h - b.h);
  return (validi.filter((q) => q.h <= ora).pop() ?? validi[validi.length - 1])?.p;
}

// Dà il punto davanti alla porta di una casa, quello dove si lavora e la direzione in cui si guarda lavorando
function postiDi(k: Casa, e: Insediamento): { porta: Punto; banco: Punto; ang: number } {
  const stile = k.stile ?? citta(e).stile, verso = !k.grande && k.tinta ? -1 : 1, x = casellaPostazione(k) + 0.5 - verso * 0.98;
  return {
    porta: { x: k.c + larga(k) / 2 + portaCasa(stile * 4 + (k.grande ? 2 : 0) + k.tinta) / CASELLA_PX, y: k.r + 1.12 },
    banco: { x, y: k.r + 1.57 }, ang: TIPI_CASA[k.tipo].postazione === null ? 0 : verso * Math.PI * 0.375,
  };
}

// Dà un numero casuale da 0 a 1 che per gli stessi valori è sempre lo stesso
function sorte(a: number, b: number): number {
  const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return q - Math.floor(q);
}

// Ricava dall'id un numero sempre uguale, molto diverso anche tra id vicini: così non fanno tutti la pausa insieme
const seme = (id: string) => Math.floor(sorte([...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 99991, 7), 3) * 9973);
const giornate = new Map<string, { n: NpcRecord; case: Casa[]; passi: Passo[] }>();

// Dà la giornata di un NPC: quella scritta nella scheda o, se è vuota, quella tipica del suo mestiere
function giornataDi(n: NpcRecord): Passo[] {
  const pronta = giornate.get(n.id);
  if (pronta?.n === n && pronta.case === CASE) return pronta.passi;
  const passi = n.routine?.length ? n.routine : routineTipica(n);
  giornate.set(n.id, { n, case: CASE, passi });
  return passi;
}

// Dice dove deve essere e cosa deve fare un NPC in un certo momento; "turno" è il suo numero tra chi lavora nello stesso posto
function programma(a: Abitante, ms: number): Attimo {
  const n = a.scheda, s = seme(n.id), t = ms / 1000 + (s % TURNO), tana = { x: a.tana.x / TILE_SIZE, y: a.tana.y / TILE_SIZE };
  const passo = passoAlle(giornataDi(n), oraDelGioco(ms)), e = dimora(n) ?? insediamentoVicino(tana.x, tana.y), secondi = t % TURNO;
  // Chi sta in piazza guarda attorno, chiacchiera o fa il suo gesto
  const inPiazza = (gesto: string | null): Attimo => ({ ...tana, gesto, dentro: false, ang: null });
  // Una casa vale solo se è nello stesso abitato
  const casa = (id?: string) => { const k = casaDi(id); return k && e && borgoDi(k) === e ? k : null; };
  switch (passo?.fa) {
    case "casa": {
      const k = casa(n.casa);
      return k && e ? { ...postiDi(k, e).porta, gesto: null, dentro: true, ang: null } : inPiazza(null);
    }
    case "lavoro": {
      const k = casa(n.lavoro), gesto = n.gesto || (k ? TIPI_CASA[k.tipo].gesto : "parla"), fa = secondi % OGNI < OGNI - PAUSA ? gesto : "riposa";
      if (!k || !e) return inPiazza(fa === "riposa" ? null : fa);
      const { porta, banco, ang } = postiDi(k, e);
      if (secondi >= LAVORA) return { ...porta, gesto: null, dentro: true, ang: null };
      // Il primo sta alla postazione, gli aiutanti davanti alla casa
      if (!a.turno) return { ...banco, gesto: fa, dentro: false, ang };
      const x = k.c + 0.5 + ((a.turno - 1) % larga(k)), y = k.r + 2.5;
      return { ...(libera(Math.floor(x), Math.floor(y)) ? { x, y } : porta), gesto: n.gesto ? fa : "spazza", dentro: false, ang: 0 };
    }
    case "visita": {
      const k = casa(passo.dove);
      if (!k || !e) return inPiazza("parla");
      const { banco, porta } = postiDi(k, e), y = k.r + 2.5 + (s % 2) * 0.9; // su due file, così non stanno tutti addosso
      for (let i = 0; i < larga(k); i++) {
        const x = k.c + 0.5 + (((s >> 1) + i) % larga(k));
        if (libera(Math.floor(x), Math.floor(y))) return { x, y, gesto: secondi % OGNI < OGNI / 2 ? TIPI_CASA[k.tipo].visita : null, dentro: false, ang: Math.atan2(banco.x - x, banco.y - y) * 0.6 };
      }
      return { ...porta, gesto: null, dentro: true, ang: null };
    }
    case "passeggio": {
      // Ogni venti secondi sceglie un altro punto dell'abitato
      const giro = Math.floor(t / 20), raggio = e ? 4 + e.grandezza * 3 : 5, cx = e?.x ?? tana.x, cy = e?.y ?? tana.y;
      for (let i = 0; i < 12; i++) {
        const g = sorte(s + i, giro) * Math.PI * 2, d = 2 + sorte(giro + i, s) * raggio, x = Math.floor(cx + Math.cos(g) * d), y = Math.floor(cy + Math.sin(g) * d);
        if (libera(x, y) && libera(x, y + 1)) return { x: x + 0.5, y: y + 0.5, gesto: null, dentro: false, ang: null, scelto: true };
      }
      return inPiazza(null);
    }
    case "ronda": {
      // Passa da un ingresso all'altro; dove non ci sono porte gira attorno alla piazza
      const porte = e ? citta(e).porte : [], quante = porte.length || 4, i = (Math.floor(t / 20) + s) % quante, cx = e?.x ?? tana.x, cy = e?.y ?? tana.y, g = (i / quante) * Math.PI * 2, r = e ? 6 + e.grandezza * 2 : 5;
      const q = porte[i], p = puntoCalpestabile(q ? { x: q.x + Math.sign(cx - q.x) * 1.5, y: q.y + Math.sign(cy - q.y) * 1.5 } : { x: cx + Math.cos(g) * r, y: cy + Math.sin(g) * r });
      return { ...p, gesto: "guardia", dentro: false, ang: null, scelto: true };
    }
    default: return inPiazza(secondi % 20 < 8 ? n.gesto || "parla" : null);
  }
}

// Prepara lo stato di un NPC con una routine
export function nuovoVivo(): Vivo {
  return { ang: 0, gesto: null, daQuando: 0, cammina: false, percorsa: 0, dentro: false, piano: null, pianoFino: 0, visto: 0, chiave: "", tappe: [], sosta: 0 };
}

// Mette un NPC che non si vedeva da tempo direttamente dove deve essere
export function riprendi(a: Abitante, ms = Date.now()) {
  const v = a.vivo;
  if (!v || ms - v.visto < LONTANO) return;
  const q = programma(a, ms);
  a.x = q.x * TILE_SIZE; a.y = q.y * TILE_SIZE;
  Object.assign(v, { visto: ms, chiave: `${q.x},${q.y}`, tappe: [], cammina: false, dentro: q.dentro, gesto: q.gesto, daQuando: ms, ang: q.ang ?? 0 });
}

// Dice se un punto sta davanti a una casa del pannello, dove servono la porta e il posto di lavoro
export function davantiACasa(x: number, y: number): boolean {
  return CASE.some((k) => x > k.c - 0.4 && x < k.c + larga(k) + 0.4 && y > k.r && y < k.r + 3.2);
}

let ultimaRicerca = 0;

// Trova le tappe per arrivare in un punto, saltando quelle inutili; vuoto se non ci si arriva
function tappeVerso(da: Punto, meta: Punto): Punto[] {
  if (inVista(da, meta)) return [meta];
  const ricerca = cercaStrada(da, meta, CASELLE_ESPLORATE);
  let q = ricerca.next();
  while (!q.done) q = ricerca.next();
  const strada = q.value, fine = strada[strada.length - 1];
  if (!fine || Math.hypot(fine.x - meta.x, fine.y - meta.y) > 2.5) return [];
  const tappe: Punto[] = [];
  for (let i = 0; i < strada.length - 1;) {
    let k = Math.min(strada.length - 1, i + 14);
    while (k > i + 1 && !inVista(strada[i], strada[k])) k--;
    tappe.push(strada[k]);
    i = k;
  }
  return [...tappe, meta];
}

// Gira piano verso una direzione, per la via più breve
function volta(v: Vivo, ang: number, quanto = 0.16) {
  v.ang += Math.atan2(Math.sin(ang - v.ang), Math.cos(ang - v.ang)) * quanto;
}

// Fa vivere un NPC per un aggiornamento: cammina verso il prossimo impegno, oppure lavora. L'eroe vicino lo fa fermare un momento
export function fai(a: Abitante, eroe: Punto, ms = Date.now()) {
  const v = a.vivo;
  if (!v) return;
  riprendi(a, ms);
  v.visto = ms;
  if (!v.piano || ms > v.pianoFino) { v.piano = programma(a, ms); v.pianoFino = ms + RIPENSA; }
  const q = v.piano, chiave = `${q.x},${q.y}`;
  if (chiave !== v.chiave) {
    if (ms - ultimaRicerca < 12) return; // una ricerca alla volta, così il gioco non rallenta
    ultimaRicerca = ms;
    v.tappe = tappeVerso({ x: a.x / TILE_SIZE, y: a.y / TILE_SIZE }, q);
    v.chiave = chiave;
    if (!v.tappe.length && !q.scelto) { a.x = q.x * TILE_SIZE; a.y = q.y * TILE_SIZE; }
  }
  // Cambia gesto facendo ripartire l'animazione da capo
  const gesto = (g: string | null) => { if (v.gesto !== g) { v.gesto = g; v.daQuando = ms; } };
  if (!v.tappe.length) {
    v.cammina = false; v.dentro = q.dentro;
    gesto(q.gesto);
    if (q.ang !== null) volta(v, q.ang);
    else if (Math.abs(Math.sin(v.ang)) > 0.05 || Math.cos(v.ang) < 0) volta(v, Math.sin(v.ang) * 0.5); // da fermo si gira verso chi guarda
    return;
  }
  v.dentro = false;
  if (v.sosta && ms - v.sosta > RIPRENDE) v.sosta = 0;
  if (Math.hypot(eroe.x - a.x, eroe.y - a.y) < SI_FERMA) {
    if (!v.sosta) v.sosta = ms;
    if (ms - v.sosta < ATTESA) { v.cammina = false; gesto(null); volta(v, Math.atan2(eroe.x - a.x, eroe.y - a.y)); return; }
  }
  const [meta] = v.tappe, dx = meta.x * TILE_SIZE - a.x, dy = meta.y * TILE_SIZE - a.y, d = Math.hypot(dx, dy), k = Math.min(1, VELOCITA / (d || 1));
  a.x += dx * k; a.y += dy * k;
  v.percorsa += d * k;
  v.cammina = true;
  gesto(null);
  if (d > 0.5) volta(v, Math.atan2(dx, dy));
  if (k === 1) v.tappe.shift();
}
