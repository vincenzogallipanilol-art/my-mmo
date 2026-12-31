// ─────────────────────────────────────────────────────────────
// SCOPERTE — ciò che si incontra esplorando: rovine, casse, tesori, viandanti, eventi, cerchi di pietre,
// cartelli ai bivi, carovane, gallerie e ponti da riparare. Ogni scoperta sta sempre nello stesso punto
// ─────────────────────────────────────────────────────────────

import { ATTIVITA, type Attivita, type LuogoRaccolta } from "../data/attivita";
import { RARITA_COLOR, type RaritaKey } from "../data/items";
import { EVENTI, EVENTI_PIANURA, NOMI_GALLERIE, NOMI_ROVINE } from "../data/scoperte";
import { altezza, innevato, montagna, pendenza } from "./altezze";
import { citta, nellAbitato } from "./citta";
import { nelDiario, vociDelDiario } from "./diario";
import { caso } from "./natura";
import { PASSI } from "./passi";
import { BASSO, BIOMI, INSEDIAMENTI, MAP_COLS, MAP_ROWS, TRACCIATI, apriPonte, chiudiPonti, dalTracciato, insediamentoVicino, lontanoDallaStrada, profondita, sfuma, stradaQui, type Insediamento } from "./rilievo";

export type TipoScoperta = "rovina" | "cassa" | "tesoro" | "viandante" | "evento" | "panorama" | "cartello" | "carovana" | "galleria" | "ponte" | "rifugio" | "uscita" | "attivita";
type Punto = { x: number; y: number };
// x e y: punto d'appoggio in caselle; c, r, largo, fondo: caselle occupate (angolo in basso a sinistra); "seme" decide l'aspetto e il contenuto
export type Scoperta = Punto & {
  id: string; tipo: TipoScoperta; nome: string; c: number; r: number; largo: number; fondo: number; valore: number; seme: number;
  indice: number;               // evento in corso, o rarità del tesoro
  uscita?: Punto;               // dove porta una galleria, o un varco del suo sotterraneo
  sponde?: [Punto, Punto];      // estremi di un ponte da riparare
  insediamento?: Insediamento;  // città a cui appartiene una carovana o la sede di un'attività
  attivita?: Attivita;          // cosa si fa in un edificio della città o in un punto di raccolta
  luogo?: LuogoRaccolta;        // dove si trova un punto di raccolta
};

export const RARITA = Object.keys(RARITA_COLOR) as RaritaKey[];
// Su 1000 tesori, quanti per ogni rarità, dalla più bassa alla più alta
export const PESI_RARITA = [220, 330, 200, 110, 62, 38, 22, 12, 4, 2];

const MAGLIA = 62;               // caselle tra una scoperta e l'altra: a piedi 15-25 secondi, contando le deviazioni
const PROVE = 22;                // punti provati in ogni maglia
const IN_QUOTA = 6;              // altezza, in caselle, da cui capitano gli eventi di montagna
const TRA_BIVI = 26;             // caselle minime tra una scoperta e un bivio o una carovana
const TRA_PONTI = 110;           // caselle lungo un fiume tra un ponte rotto e l'altro
const MURA = [13, 18, 25];       // caselle dal centro alle mura: villaggio, città, capitale
const LARGHEZZA_MASSIMA = 15;    // caselle esplorate da ogni lato del fiume per trovare la sponda
const LONTANO_DAL_CENTRO = 30;    // caselle massime tra il centro di una città e i suoi edifici
const GIORNO = Math.floor(Date.now() / 86400000); // tesori ed eventi cambiano ogni giorno

// Caselle occupate e tipo di ostacolo: 1 pieno, 4 sottile, 6 basso e sottile, 8 basso
const INGOMBRO: Record<TipoScoperta, [number, number, number]> = {
  rovina: [3, 1, 1], cassa: [1, 1, 6], tesoro: [1, 1, 0], viandante: [1, 1, 0], evento: [2, 1, 1], panorama: [1, 1, 4], cartello: [1, 1, 4], carovana: [3, 1, 1], galleria: [3, 2, 1], ponte: [1, 1, 4], rifugio: [4, 2, 1], uscita: [2, 1, 0], attivita: [1, 1, 0],
};
// Quanto spesso capita ogni scoperta vicino a una strada e lontano da tutto
const LUNGO_STRADA: [TipoScoperta, number][] = [["viandante", 28], ["evento", 20], ["cassa", 16], ["rovina", 15], ["tesoro", 13], ["panorama", 10], ["cartello", 6]];
const NEL_NULLA: [TipoScoperta, number][] = [["tesoro", 24], ["rovina", 24], ["cassa", 22], ["evento", 15], ["panorama", 15]];
const NOMI: Record<TipoScoperta, string> = {
  rovina: "Rovine", cassa: "Cassa", tesoro: "Bagliore", viandante: "Viandante", evento: "Qualcosa si muove", panorama: "Cerchio delle Streghe", cartello: "Cartello", carovana: "Carovana", galleria: "Galleria crollata", ponte: "Ponte spezzato", rifugio: "Rifugio", uscita: "Uscita", attivita: "Attività",
};

// Pesca una voce da un elenco con i suoi pesi
function pesca<T>(elenco: [T, number][], tiro: number): T {
  let q = tiro * elenco.reduce((s, [, p]) => s + p, 0);
  return (elenco.find(([, p]) => (q -= p) < 0) ?? elenco[elenco.length - 1])[0];
}

// Sceglie un evento di montagna: la valanga, che è il primo, solo dove c'è neve
function eventoInQuota(x: number, y: number, tiro: number): number {
  const pesi = new Float32Array(BIOMI);
  sfuma(x, y, pesi);
  const primo = EVENTI_PIANURA + (innevato(x, y, pesi) > 0.35 ? 0 : 1);
  return primo + Math.floor(tiro * (EVENTI.length - primo));
}

// Crea una scoperta appoggiata in un punto, in caselle
function crea(id: string, tipo: TipoScoperta, x: number, y: number, seme: number): Scoperta {
  const [largo, fondo, valore] = INGOMBRO[tipo], c = Math.floor(x - (largo - 1) / 2), r = Math.floor(y), a = caso(seme + GIORNO * 7);
  const indice = tipo === "tesoro" ? RARITA.indexOf(pesca(RARITA.map((k, i): [RaritaKey, number] => [k, PESI_RARITA[i]]), a())) : tipo === "evento" ? (altezza(x, y) > IN_QUOTA ? eventoInQuota(x, y, a()) : Math.floor(a() * EVENTI_PIANURA)) : 0;
  const nome = tipo === "rovina" ? NOMI_ROVINE[Math.floor(caso(seme + 1)() * NOMI_ROVINE.length)] : tipo === "evento" ? EVENTI[indice].nome : NOMI[tipo];
  return { id, tipo, nome, x: c + largo / 2, y: r + 0.85, c, r, largo, fondo, valore, seme, indice };
}

// Dice se in un punto c'è spazio per una scoperta: terreno asciutto, fuori dalla strada e dalla mappa
function adatto(x: number, y: number, raggio = 2.5): boolean {
  if (x < 20 || y < 20 || x > MAP_COLS - 20 || y > MAP_ROWS - 20) return false;
  return [[0, 0], [raggio, 0], [-raggio, 0], [0, raggio], [0, -raggio]].every(([i, j]) => profondita(x + i, y + j) < -0.12) && stradaQui(x, y).d < -1.7
    && montagna(x, y) < 2.5 && Math.hypot(...pendenza(x, y)) < 0.5; // nel fondo delle valli, non sulle pareti
}

// ── Scoperte sparse, una per maglia ───────────────────────────

// Sceglie il punto di una maglia: il più vicino a una strada tra quelli adatti
function puntoIn(i: number, j: number): (Punto & { strada: boolean }) | null {
  const a = caso(j * 8191 + i * 31 + 77);
  let meglio: Punto | null = null, voto = -Infinity;
  for (let k = 0; k < PROVE; k++) {
    const x = (i + 0.06 + a() * 0.88) * MAGLIA, y = (j + 0.06 + a() * 0.88) * MAGLIA, d = lontanoDallaStrada(x, y);
    // Ideale: appena fuori dalla strada, dove si vede passando
    const v = (d < 1.7 ? -99 : d < 9 ? 20 - d : 0) + a() * 3;
    if (v <= voto || insediamentoVicino(x, y) || !adatto(x, y)) continue;
    meglio = { x, y }; voto = v;
  }
  if (!meglio || fisse(meglio.x - TRA_BIVI, meglio.y - TRA_BIVI, meglio.x + TRA_BIVI, meglio.y + TRA_BIVI).length) return null;
  return { ...meglio, strada: voto > 10 };
}

const sparse = new Map<number, Scoperta | null>(), punti = new Map<number, ReturnType<typeof puntoIn>>();

// Come puntoIn, ma ricorda i risultati
function puntoDi(i: number, j: number) {
  const k = j * 4096 + i;
  let q = punti.get(k);
  if (q === undefined) punti.set(k, (q = puntoIn(i, j)));
  return q;
}

// Dice se da una maglia parte una galleria verso quella tre posti più a est: servono due punti buoni sulla stessa terra
function galleriaDa(i: number, j: number): [Punto, Punto] | null {
  if (i % 4 || caso(j * 977 + i * 7 + 3)() > 0.2) return null;
  const a = puntoDi(i, j), b = puntoDi(i + 3, j);
  if (!a || !b) return null;
  for (let k = 1; k < 16; k++) if (profondita(a.x + ((b.x - a.x) * k) / 16, a.y + ((b.y - a.y) * k) / 16) > 0.62) return null;
  return [a, b];
}

// Dà la scoperta di una maglia, se c'è
function sparsa(i: number, j: number): Scoperta | null {
  const k = j * 4096 + i;
  let q = sparse.get(k);
  if (q !== undefined) return q;
  q = null;
  const p = puntoDi(i, j), seme = j * 5003 + i * 17 + 9;
  if (p) {
    const ovest = galleriaDa(i, j), est = i % 4 === 3 ? galleriaDa(i - 3, j) : null, tubo = ovest ?? est;
    if (tubo) {
      q = crea(`galleria:${ovest ? i : i - 3},${j}`, "galleria", p.x, p.y, seme);
      const altra = tubo[ovest ? 1 : 0];
      q.nome = NOMI_GALLERIE[Math.floor(caso(j * 131 + (ovest ? i : i - 3))() * NOMI_GALLERIE.length)]; // lo stesso nome alle due bocche
      q.uscita = { x: Math.floor(altra.x) + 0.5, y: Math.floor(altra.y) + 1.9 };
    } else q = crea(`${i},${j}`, pesca(p.strada ? LUNGO_STRADA : NEL_NULLA, caso(seme)()), p.x, p.y, seme);
  }
  sparse.set(k, q);
  return q;
}

// ── Scoperte legate a strade, città e fiumi ───────────────────

const LATO = 128; // caselle per riquadro dell'archivio
let archivio: Map<number, Scoperta[]> | null = null;

// Elenca i punti in cui si incontrano almeno tre strade, lontano dai centri abitati
function bivi(): Scoperta[] {
  const incroci = new Map<string, number>(), trovati: Scoperta[] = [];
  for (const { p } of TRACCIATI.strade) for (let i = 0; i < p.length; i += 2) {
    const k = p[i] + "," + p[i + 1];
    incroci.set(k, (incroci.get(k) ?? 0) + (i === 0 || i === p.length - 2 ? 1 : 2));
  }
  for (const [k, n] of incroci) {
    if (n < 3) continue;
    const [gx, gy] = k.split(",").map(Number), q = dalTracciato(gx, gy);
    if (nellAbitato(insediamentoVicino(q.x, q.y), q.x, q.y) > -7) continue;
    // Il cartello sta sul ciglio, nel primo angolo libero
    for (let g = 0; g < 48; g++) {
      const x = q.x + Math.cos(g * 0.8) * (2.4 + g * 0.09), y = q.y + Math.sin(g * 0.8) * (2.4 + g * 0.09), d = stradaQui(x, y).d;
      if (d > -1 || d < -2.6 || profondita(x, y) > -0.1) continue;
      trovati.push(crea("bivio:" + k, "cartello", x, y, Math.round(gx + gy)));
      break;
    }
  }
  return trovati;
}

// Mette una carovana sulla strada appena fuori da ogni città e capitale
function carovane(): Scoperta[] {
  return INSEDIAMENTI.flatMap((e) => {
    if (!e.grandezza) return [];
    let meglio: Punto | null = null, voto = Infinity;
    for (let g = 0; g < 180; g++) {
      const raggio = 20 + (g % 6) * 3 + (e.grandezza === 2 ? 7 : 0), t = g * 0.35 + e.x, x = e.x + Math.cos(t) * raggio, y = e.y + Math.sin(t) * raggio, d = Math.min(20, lontanoDallaStrada(x, y));
      const v = Math.abs(d - 3) * 2 + raggio * 0.1;
      // Fuori anche dalle mura, che sono quadrate
      if (v >= voto || Math.max(Math.abs(x - e.x), Math.abs(y - e.y)) < MURA[e.grandezza] + 5 || nellAbitato(e, x, y) > -4 || insediamentoVicino(x, y) !== e || !adatto(x, y)) continue;
      meglio = { x, y }; voto = v;
    }
    return meglio ? [{ ...crea(`carovana:${e.x},${e.y}`, "carovana", meglio.x, meglio.y, e.x + e.y), insediamento: e }] : [];
  });
}

// Trova i punti in cui un fiume profondo si potrebbe attraversare con un ponte: un cartello su ogni sponda
function pontiRotti(): Scoperta[] {
  const trovati: Scoperta[] = [];
  TRACCIATI.fiumi.forEach(({ l, p }, n) => {
    if (l < 3) return;
    let fatta = TRA_PONTI * 0.6;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], lungo = Math.hypot(dx, dy) || 1;
      fatta += lungo;
      if (fatta < TRA_PONTI) continue;
      const m = dalTracciato((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2), nx = -dy / lungo, ny = dx / lungo;
      if (profondita(m.x, m.y) <= BASSO || lontanoDallaStrada(m.x, m.y) < 15 || insediamentoVicino(m.x, m.y)) continue;
      const sponde: Punto[] = [];
      for (const v of [-1, 1]) for (let t = 1; t < LARGHEZZA_MASSIMA; t += 0.5) {
        const x = m.x + nx * v * t, y = m.y + ny * v * t;
        if (profondita(x, y) > -0.06 || profondita(x + nx * v * 2.5, y + ny * v * 2.5) > -0.1) continue;
        sponde.push({ x: x + nx * v * 1.5, y: y + ny * v * 1.5 });
        break;
      }
      if (sponde.length < 2) continue;
      fatta = 0;
      // Il cartello sta accanto all'imbocco, mai sulla carreggiata
      sponde.forEach((q, k) => {
        const s = crea(`ponte:${n}:${i}`, "ponte", q.x + (dx / lungo) * 2.6 * (k ? 1 : -1), q.y + (dy / lungo) * 2.6 * (k ? 1 : -1), n * 100 + i);
        trovati.push({ ...s, sponde: [sponde[0], sponde[1]] });
      });
    }
  });
  return trovati;
}

// Mette un rifugio accanto a ogni passo di montagna
function rifugi(): Scoperta[] {
  return PASSI.flatMap(({ nome, rifugio: q }) => (q ? [{ ...crea(`rifugio:${nome}`, "rifugio", q.x, q.y, Math.round(q.x + q.y)), nome: `Rifugio ${nome.startsWith("Passo") ? "del" : "della"} ${nome}` }] : []));
}

// Prepara una volta sola l'archivio delle scoperte fisse
function prepara(): Map<number, Scoperta[]> {
  if (archivio) return archivio;
  archivio = new Map();
  for (const s of [...bivi(), ...carovane(), ...pontiRotti(), ...rifugi()]) {
    const k = Math.floor(s.y / LATO) * 1000 + Math.floor(s.x / LATO), v = archivio.get(k);
    if (v) v.push(s); else archivio.set(k, [s]);
  }
  return archivio;
}

// Elenca le scoperte fisse in un rettangolo, in caselle
function fisse(x0: number, y0: number, x1: number, y1: number): Scoperta[] {
  const tutte = prepara(), dentro: Scoperta[] = [];
  for (let r = Math.floor(y0 / LATO); r <= Math.floor(y1 / LATO); r++) for (let c = Math.floor(x0 / LATO); c <= Math.floor(x1 / LATO); c++)
    for (const s of tutte.get(r * 1000 + c) ?? []) if (s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) dentro.push(s);
  return dentro;
}

// ── Uso ───────────────────────────────────────────────────────

// Elenca tutte le scoperte in un rettangolo, in caselle
export function scoperteTra(x0: number, y0: number, x1: number, y1: number): Scoperta[] {
  const dentro = fisse(x0, y0, x1, y1);
  for (let j = Math.floor(y0 / MAGLIA); j <= Math.floor(y1 / MAGLIA); j++) for (let i = Math.floor(x0 / MAGLIA); i <= Math.floor(x1 / MAGLIA); i++) {
    const s = i < 0 || j < 0 ? null : sparsa(i, j);
    if (s && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) dentro.push(s);
  }
  return dentro;
}

// Elenca gli ingressi di fucine, banche, arene, gilde e bacheche in un rettangolo, in caselle
export function sediTra(x0: number, y0: number, x1: number, y1: number): Scoperta[] {
  return INSEDIAMENTI.filter((e) => e.x > x0 - LONTANO_DAL_CENTRO && e.x < x1 + LONTANO_DAL_CENTRO && e.y > y0 - LONTANO_DAL_CENTRO && e.y < y1 + LONTANO_DAL_CENTRO)
    .flatMap((e) => citta(e).sedi.filter(({ porta: q }) => q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1).map((s): Scoperta => ({
      id: `sede:${s.attivita}:${e.x},${e.y}`, tipo: "attivita", attivita: s.attivita, nome: ATTIVITA[s.attivita].nome, insediamento: e,
      x: s.porta.x, y: s.porta.y, c: s.c, r: s.r, largo: Math.min(3, s.largo), fondo: s.fondo, valore: 0, seme: 0, indice: 0,
    })));
}

// Dice se una scoperta è già stata sfruttata; casse, tesori, rovine ed eventi tornano ogni giorno
export function giaFatta(s: Scoperta): boolean {
  return nelDiario(s.id, s.tipo !== "galleria" && s.tipo !== "ponte" && s.tipo !== "panorama");
}

// Dice se con una scoperta si può ancora fare qualcosa
export function attiva(s: Scoperta): boolean {
  if (s.tipo === "cartello" || s.tipo === "carovana" || s.tipo === "rifugio" || s.tipo === "galleria" || s.tipo === "panorama" || s.tipo === "uscita" || s.tipo === "attivita") return true;
  return s.tipo !== "viandante" && !giaFatta(s);
}

// Rimette in piedi i ponti che il personaggio ha già riparato
export function ripristinaPonti() {
  chiudiPonti();
  const aperti = new Set(vociDelDiario("ponte:"));
  if (!aperti.size) return;
  for (const gruppo of prepara().values()) for (const s of gruppo) if (s.sponde && aperti.delete(s.id)) apriPonte(...s.sponde);
}

// ── Fermate, cartelli e panorami ──────────────────────────────

const PASSO = 2;                 // caselle per passo, come sulla bussola
const VERSI = ["Nord", "Nord-Est", "Est", "Sud-Est", "Sud", "Sud-Ovest", "Ovest", "Nord-Ovest"];
const RAGGIO_PANORAMA = 420;     // caselle entro cui un cerchio di pietre fa avvistare i luoghi
const AVVISTATO = "visto:";      // inizio delle chiavi dei luoghi avvistati nel diario

export type Destinazione = { insediamento: Insediamento; arrivo: Punto; distanza: number; verso: string; gradi: number; passi: number };

// Descrive un insediamento visto da un punto: distanza, direzione e passi
function verso(da: Punto, e: Insediamento, arrivo: Punto = e): Destinazione {
  const distanza = Math.hypot(e.x - da.x, e.y - da.y), gradi = ((Math.atan2(e.x - da.x, da.y - e.y) * 180) / Math.PI + 360) % 360;
  return { insediamento: e, arrivo, distanza, gradi, verso: VERSI[Math.round(gradi / 45) % 8], passi: Math.max(1, Math.round(distanza / PASSO)) };
}

// Città raggiungibili da una carovana: le più vicine e le capitali più vicine, dalla meno lontana
export function fermateDa(s: Scoperta): Destinazione[] {
  const tutte = [...prepara().values()].flat().filter((q) => q.tipo === "carovana" && q.id !== s.id && q.insediamento)
    .map((q) => verso(s, q.insediamento!, { x: q.x, y: q.y + 1.6 })).sort((a, b) => a.distanza - b.distanza);
  const capitali = tutte.filter((q) => q.insediamento.grandezza === 2).slice(0, 6), vicine = tutte.filter((q) => q.insediamento.grandezza === 1).slice(0, 6);
  return [...vicine, ...capitali].sort((a, b) => a.distanza - b.distanza);
}

// Luoghi scritti su un cartello: il più vicino in ogni direzione, al massimo quattro
export function indicazioni(s: Scoperta): Destinazione[] {
  const scelte: Destinazione[] = [];
  for (const d of INSEDIAMENTI.map((e) => verso(s, e)).sort((a, b) => a.distanza - b.distanza)) {
    if (scelte.length === 4) break;
    if (scelte.every((q) => Math.abs(((q.gradi - d.gradi + 540) % 360) - 180) > 50)) scelte.push(d);
  }
  return scelte;
}

// Elenca i luoghi che si vedono da un cerchio di pietre
export function luoghiInVista(s: Scoperta): Insediamento[] {
  return INSEDIAMENTI.filter((e) => Math.hypot(e.x - s.x, e.y - s.y) < RAGGIO_PANORAMA);
}

// Chiave con cui un luogo avvistato finisce nel diario
export function chiaveAvvistato(e: Punto): string {
  return `${AVVISTATO}${e.x},${e.y}`;
}

// Dice se un luogo è stato avvistato da un cerchio di pietre
export function avvistato(e: Punto): boolean {
  return nelDiario(chiaveAvvistato(e));
}
