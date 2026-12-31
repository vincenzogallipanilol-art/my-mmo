// ─────────────────────────────────────────────────────────────
// ROTTA — calcoli della bussola: dove guarda l'eroe, verso quale territorio va e cosa ha attorno
// Le posizioni sono in caselle; i gradi partono da Nord (0) e girano in senso orario
// ─────────────────────────────────────────────────────────────

import { ALYSEUM, luoghiVisibili, regioneAlPunto, type Regione } from "../data/alyseum";
import { INSEDIAMENTI, MAP_COLS, MAP_ROWS, UNITA } from "./rilievo";
import { TILE_SIZE } from "./mondo";
import type { TipoLuogo } from "../data/iconeMappa";
import { PASSI } from "./passi";
import { esplorato, sorvegliato, sotterraneo } from "./sotterraneo";
import { raccolteTra } from "./raccolta";
import { attiva, avvistato, giaFatta, scoperteTra, sediTra } from "./scoperte";

export type Rotta = { x: number; y: number; dirX: number; dirY: number; nemici: { x: number; y: number; name?: string }[]; meta?: { x: number; y: number } | null }; // "meta" è dove porta la freccia guida
// dx e dy sono la distanza dall'eroe, in caselle
export type Segno = { chiave: string; tipo: TipoLuogo | "nemico"; nome?: string; dx: number; dy: number; gradi: number; passi: number };

const CASELLE_PER_PASSO = 2;   // come nei drop: un passo sono due caselle
const RAGGIO_LUOGHI = 640;     // caselle entro cui un luogo viene segnato, anche fuori dalla minimappa
const DINTORNI = 180;          // caselle entro cui un luogo si segna comunque: quanto mostra il radar allontanato al massimo
const RAGGIO_SCOPERTE = 94;    // caselle entro cui compaiono carovane e cose da scoprire
const RAGGIO_SEDI = 48;        // caselle entro cui compaiono fucine, banche, arene, gilde, bacheche e punti di raccolta
const RAGGIO_PASSI = 180;      // caselle entro cui compaiono i passi di montagna e le gallerie
const RAGGIO_NEMICI = 40;      // caselle entro cui compare un nemico
const MAX_LUOGHI = 4;          // borghi segnati insieme, i più vicini; capitali e luoghi speciali si vedono sempre
const VILLAGGIO = Math.min(...INSEDIAMENTI.map((e) => e.raggio)), CAPITALE = Math.max(...INSEDIAMENTI.map((e) => e.raggio));
const TRATTO = 8;              // unità della mappa tra un controllo e l'altro lungo la rotta
const ACCANTO = 2;             // passi entro cui un luogo si scrive comunque, anche se si guarda altrove
const DAVANTI = 25;            // gradi entro cui un luogo è considerato davanti

// Gradi della bussola di una direzione: 0 Nord, 90 Est, 180 Sud, 270 Ovest
export function gradiDi(dx: number, dy: number): number {
  return ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
}

// Differenza più breve tra due direzioni, da -180 a 180
export function scarto(da: number, a: number): number {
  return ((a - da + 540) % 360) - 180;
}

const caselle = new Map<number, Regione | null>();

// Trova la regione di un punto, a passi larghi; ricorda i risultati perché il calcolo è pesante
function regioneCirca(x: number, y: number): Regione | null {
  const c = Math.floor(x / TRATTO), r = Math.floor(y / TRATTO), k = r * 1000 + c;
  let regione = caselle.get(k);
  if (regione === undefined) caselle.set(k, (regione = regioneAlPunto((c + 0.5) * TRATTO, (r + 0.5) * TRATTO)));
  return regione;
}

// Primo territorio diverso da quello attuale che si incontra andando dritti; null se c'è solo mare
export function territorioDavanti(x: number, y: number, gradi: number): string | null {
  const a = (gradi * Math.PI) / 180, dx = Math.sin(a) * TRATTO, dy = -Math.cos(a) * TRATTO;
  let ax = x / UNITA, ay = y / UNITA;
  const qui = regioneAlPunto(ax, ay)?.nome;
  while (ax >= 0 && ay >= 0 && ax < MAP_COLS / UNITA && ay < MAP_ROWS / UNITA) {
    const nome = regioneCirca(ax, ay)?.nome;
    if (nome && nome !== qui) return nome;
    ax += dx; ay += dy;
  }
  return null;
}

// Crea il segno di un punto del mondo visto dall'eroe
function segno(chiave: string, tipo: Segno["tipo"], q: { x: number; y: number }, x: number, y: number, nome?: string): Segno {
  const dx = q.x - x, dy = q.y - y;
  return { chiave, tipo, nome, dx, dy, gradi: gradiDi(dx, dy), passi: Math.round(Math.hypot(dx, dy) / CASELLE_PER_PASSO) };
}

// Dentro una galleria: le due uscite, prima quella da raggiungere, le casse chiuse e i nemici nelle parti già viste
function segniSotto(x: number, y: number, nemici: Rotta["nemici"]): Segno[] {
  const s = sotterraneo()!;
  return [
    ...[1 - s.da, s.da].map((i) => segno(`uscita ${i}`, "galleria", s.uscite[i], x, y, s.uscite[i].nome)),
    ...s.casse.filter((q) => !giaFatta(q) && esplorato(s, q.x, q.y)).map((q) => segno(q.id, sorvegliato(q) ? "speciale" : "scoperta", q, x, y)),
    ...s.vene.filter((q) => esplorato(s, q.x, q.y)).map((q) => segno(q.id, "raccolta", q, x, y)),
    ...nemici.map((n) => ({ x: n.x / TILE_SIZE, y: n.y / TILE_SIZE })).filter((n) => esplorato(s, n.x, n.y)).map((n, i) => segno(`nemico ${i}`, "nemico", n, x, y)),
  ];
}

// Luoghi, scoperte e nemici attorno all'eroe, dal più vicino; quelli che appaiono solo in certi giorni restano nascosti negli altri.
// I luoghi in cui non si è mai entrati ("visitati" ha le chiavi degli altri) hanno il punto interrogativo
export function segniVicini({ x, y, nemici }: Rotta, visitati: string[]): Segno[] {
  if (sotterraneo()) return segniSotto(x, y, nemici);
  const speciali = new Set(ALYSEUM.luoghi.map((l) => l.nome)), visibili = new Set(luoghiVisibili().map((l) => l.nome));
  const luoghi = INSEDIAMENTI
    .map((e) => ({ e, d: Math.hypot(e.x - x, e.y - y) }))
    .filter(({ e, d }) => d < RAGGIO_LUOGHI && (!speciali.has(e.nome) || visibili.has(e.nome)))
    .sort((a, b) => a.d - b.d).filter(({ e }, i) => i < MAX_LUOGHI || e.raggio === CAPITALE || avvistato(e) || Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) < DINTORNI)
    .map(({ e, d }): Segno => ({
      chiave: `${e.nome} ${e.x}`, nome: e.nome, dx: e.x - x, dy: e.y - y,
      tipo: speciali.has(e.nome) ? "speciale" : !visitati.includes(`${e.x},${e.y}`) ? "ignoto" : e.raggio === CAPITALE ? "capitale" : e.raggio === VILLAGGIO ? "villaggio" : "citta",
      gradi: gradiDi(e.x - x, e.y - y), passi: d <= e.raggio + 1 ? 0 : Math.max(1, Math.round((d - e.raggio) / CASELLE_PER_PASSO)),
    }));
  const vicini = nemici
    .map((n, i) => ({ i, dx: n.x / TILE_SIZE - x, dy: n.y / TILE_SIZE - y }))
    .filter(({ dx, dy }) => Math.hypot(dx, dy) < RAGGIO_NEMICI)
    .map(({ i, dx, dy }): Segno => ({ chiave: `nemico ${i}`, tipo: "nemico", dx, dy, gradi: gradiDi(dx, dy), passi: Math.round(Math.hypot(dx, dy) / CASELLE_PER_PASSO) }));
  const scoperte = scoperteTra(x - RAGGIO_SCOPERTE, y - RAGGIO_SCOPERTE, x + RAGGIO_SCOPERTE, y + RAGGIO_SCOPERTE)
    .filter((s) => s.tipo !== "galleria" && (s.tipo === "carovana" || s.tipo === "rifugio" || (s.tipo !== "cartello" && (s.tipo === "viandante" || attiva(s)) && !giaFatta(s))))
    .map((s): Segno => ({ chiave: `${s.id} ${Math.round(s.x)}`, tipo: s.tipo === "carovana" || s.tipo === "rifugio" ? s.tipo : "scoperta", dx: s.x - x, dy: s.y - y, gradi: gradiDi(s.x - x, s.y - y), passi: Math.round(Math.hypot(s.x - x, s.y - y) / CASELLE_PER_PASSO) }));
  const valichi = PASSI.filter((q) => Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) < RAGGIO_PASSI)
    .map((q): Segno => ({ chiave: q.nome, nome: q.nome, tipo: "passo", dx: q.x - x, dy: q.y - y, gradi: gradiDi(q.x - x, q.y - y), passi: Math.round(Math.hypot(q.x - x, q.y - y) / CASELLE_PER_PASSO) }));
  // Le gallerie si vedono da lontano, con il loro nome, anche dopo averle attraversate
  const gallerie = scoperteTra(x - RAGGIO_PASSI, y - RAGGIO_PASSI, x + RAGGIO_PASSI, y + RAGGIO_PASSI).filter((s) => s.tipo === "galleria")
    .map((s) => segno(`${s.id} ${Math.round(s.x)}`, "galleria", s, x, y, s.nome));
  // Edifici delle attività e punti di raccolta: solo da vicino, per non riempire il radar
  const attivita = [sediTra, raccolteTra].flatMap((elenca) => elenca(x - RAGGIO_SEDI, y - RAGGIO_SEDI, x + RAGGIO_SEDI, y + RAGGIO_SEDI)).map((s) => segno(s.id, s.attivita!, s, x, y));
  return [...luoghi, ...valichi, ...gallerie, ...scoperte, ...attivita, ...vicini];
}

// Direzione e distanza in linea d'aria della meta scelta sulla mappa
export function versoMeta({ x, y }: Rotta, meta: { x: number; y: number }): Omit<Segno, "chiave" | "tipo"> {
  const dx = meta.x - x, dy = meta.y - y;
  return { dx, dy, gradi: gradiDi(dx, dy), passi: Math.round(Math.hypot(dx, dy) / CASELLE_PER_PASSO) };
}

// Luogo da scrivere sotto la bussola: quello in cui si è, poi il più vicino davanti, altrimenti il più vicino in assoluto
export function luogoDaMostrare(segni: Segno[], gradi: number): Segno | null {
  const luoghi = segni.filter((s) => !!s.nome); // solo gli insediamenti hanno un nome
  if (luoghi[0]?.passi === 0) return luoghi[0];
  if (sotterraneo()) return luoghi[0] ?? null; // sotto terra conta l'uscita da raggiungere
  luoghi.sort((a, b) => a.passi - b.passi);
  if (luoghi[0]?.passi <= ACCANTO) return luoghi[0];
  return luoghi.find((s) => Math.abs(scarto(gradi, s.gradi)) <= DAVANTI) ?? luoghi[0] ?? null;
}
