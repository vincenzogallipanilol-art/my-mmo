// ─────────────────────────────────────────────────────────────
// COMPAGNI — gli altri giocatori nel mondo: dove sono, come camminano tra una notizia e l'altra e come si disegnano
// Chi sono (nome, razza, aspetto) lo dice sempre il server; dai canali arrivano solo le posizioni
// ─────────────────────────────────────────────────────────────

import type { Vicino } from "../sociale";
import { specieDi } from "./abitanti";
import { creaEroe, type Eroe } from "./eroe";
import { TILE_SIZE } from "./mondo";
import { MAP_COLS, MAP_ROWS, UNITA } from "./rilievo";
import { sotterraneo } from "./sotterraneo";

export const MAX_DISEGNATI = 8;     // giocatori disegnati insieme, i più vicini
export const TELA_COMPAGNO = { w: 200, h: 204, piedi: 182 }; // tela di ognuno: corpo, ombra e nome sopra la testa
const VISIBILE = 40;                // caselle dall'eroe entro cui un giocatore viene disegnato
const RITARDO = 700;                // millisecondi: gli altri si vedono poco indietro nel tempo, così il cammino resta fluido
const PAUSA = 900;                  // oltre questo silenzio il giocatore era fermo: riparte da dov'era
const RIPRESA = 300;                // durata del primo tratto dopo una pausa
const SALTO = 12;                   // caselle: uno spostamento più lungo è un viaggio, non una camminata
const FRESCO = 12000;               // millisecondi in cui vale l'ultima posizione arrivata dai canali
const ASSENZA = 60000;              // chi ha salutato resta nascosto finché il server non lo dimentica
const PASSO_MS = 1000 / 60;         // durata di un aggiornamento del mondo
const CASELLE_AL_SECONDO = 4.6;     // andatura normale, per chi si conosce solo dal server
const LETTERE = 24;                 // lettere del nome mostrate al massimo

// Notizia che viaggia sui canali: chi, quando (orologio di chi manda), dove in caselle, verso in gradi, galleria, e se ha smesso di giocare
export type Notizia = { i: string; t: number; x: number; y: number; d: number; s: string; via?: boolean };
type Tappa = { t: number; x: number; y: number; d: number };
type Compagno = { profilo: Vicino; tappe: Tappa[]; sotto: string; sentito: number; salutato: number; scarto: number; eroe: Eroe | null; nomeSu: number | null; firma: string }; // nomeSu: altezza del nome sulla tela
// Ciò che serve alla vista: il punto dei piedi in unità del mondo e come dipingerlo
export type Disegnabile = { id: string; x: number; y: number; dipingi: (ctx: CanvasRenderingContext2D, x: number, piedi: number, acqua: number) => void };

const compagni = new Map<string, Compagno>();

// Dimentica tutti, per esempio cambiando personaggio
export function dimenticaCompagni() {
  compagni.clear();
}

// Aggiunge una tappa al cammino di un giocatore
function aggiungiTappa(c: Compagno, tappa: Tappa) {
  c.tappe = c.tappe.filter((q) => q.t < tappa.t);
  const ultima = c.tappe[c.tappe.length - 1];
  if (!ultima || Math.hypot(tappa.x - ultima.x, tappa.y - ultima.y) > SALTO) { c.tappe = [tappa]; return; }
  if (tappa.t - ultima.t > PAUSA) c.tappe.push({ ...ultima, t: tappa.t - RIPRESA });
  c.tappe.push(tappa);
}

// Aggiorna chi c'è attorno con l'elenco del server; la sua posizione serve solo se dai canali non arriva nulla
export function aggiornaCompagni(vicini: Vicino[], ora: number) {
  const presenti = new Set(vicini.map((v) => v.id));
  for (const [id, c] of compagni) if (!presenti.has(id) && ora - c.sentito > FRESCO) compagni.delete(id);
  for (const v of vicini) {
    const firma = v.id_razza + JSON.stringify(v.aspetto ?? {});
    let c = compagni.get(v.id);
    if (!c) compagni.set(v.id, c = { profilo: v, tappe: [], sotto: "", sentito: -Infinity, salutato: -Infinity, scarto: Infinity, eroe: null, nomeSu: null, firma });
    if (c.firma !== firma) { c.firma = firma; c.eroe = null; c.nomeSu = null; }
    c.profilo = v;
    if (ora - c.sentito < FRESCO) continue;
    c.sotto = "";
    const x = v.x * UNITA, y = v.y * UNITA, ultima = c.tappe[c.tappe.length - 1], strada = ultima ? Math.hypot(x - ultima.x, y - ultima.y) : Infinity;
    if (strada < 0.5) continue;
    // Pochi passi si fanno camminando, il resto è già lì
    if (strada <= SALTO) c.tappe = [{ ...ultima, t: ora }, { t: ora + (strada / CASELLE_AL_SECONDO) * 1000, x, y, d: (Math.atan2(y - ultima.y, x - ultima.x) * 180) / Math.PI }];
    else c.tappe = [{ t: ora, x, y, d: ultima?.d ?? 90 }];
  }
}

// Controlla che una notizia sia scritta bene: arriva da altri dispositivi, quindi non ci si fida
export function leggiNotizia(n: unknown): Notizia | null {
  const q = n as Notizia | null;
  if (!q || typeof q.i !== "string" || typeof q.s !== "string" || ![q.t, q.x, q.y, q.d].every(Number.isFinite)) return null;
  return q.x >= 0 && q.y >= 0 && q.x <= MAP_COLS && q.y <= MAP_ROWS ? q : null;
}

// Applica una notizia arrivata dai canali; falso se il giocatore non è ancora conosciuto e va chiesto al server
export function sentiCompagno(n: Notizia, ora: number): boolean {
  const c = compagni.get(n.i);
  if (!c) return !!n.via;
  if (n.via) { c.salutato = ora; c.sentito = -Infinity; c.tappe = []; return true; }
  c.salutato = -Infinity;
  c.sentito = ora;
  // Mette d'accordo i due orologi tenendo il viaggio più veloce visto finora
  const scarto = ora - n.t;
  c.scarto = Math.abs(scarto - c.scarto) > 3000 ? scarto : Math.min(c.scarto, scarto);
  if (c.sotto !== n.s) { c.sotto = n.s; c.tappe = []; }
  aggiungiTappa(c, { t: n.t + c.scarto, x: n.x, y: n.y, d: n.d });
  return true;
}

// Dice se c'è qualcuno abbastanza vicino, in caselle, da voler sapere dove siamo
export function haPubblico(x: number, y: number, raggio: number, ora: number): boolean {
  for (const c of compagni.values()) {
    if (ora - c.salutato < ASSENZA) continue;
    if (ora - c.sentito < FRESCO || Math.hypot(c.profilo.x * UNITA - x, c.profilo.y * UNITA - y) < raggio) return true;
  }
  return false;
}

// Trova dove si trova un giocatore in un momento e quanto va veloce, tra due tappe del suo cammino
function dove(c: Compagno, t: number): { x: number; y: number; vx: number; vy: number; d: number } | null {
  while (c.tappe.length > 1 && c.tappe[1].t <= t) c.tappe.shift();
  const [a, b] = c.tappe;
  if (!a) return null;
  if (!b || t <= a.t) return { x: a.x, y: a.y, vx: 0, vy: 0, d: a.d };
  const k = (t - a.t) / (b.t - a.t), v = (TILE_SIZE * PASSO_MS) / (b.t - a.t);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, vx: (b.x - a.x) * v, vy: (b.y - a.y) * v, d: b.d };
}

// Trova la prima riga dipinta della tela: la cima della testa, diversa per ogni razza
function cima(ctx: CanvasRenderingContext2D): number {
  const { w, h } = TELA_COMPAGNO, px = ctx.getImageData(0, 0, w, h).data;
  for (let i = 3; i < px.length; i += 4) if (px[i] > 128) return Math.floor(i / 4 / w);
  return 0;
}

// Scrive il nome sopra la testa, con il bordo scuro per leggerlo su ogni terreno
function scriviNome(ctx: CanvasRenderingContext2D, nome: string, x: number, y: number) {
  const testo = nome.length > LETTERE ? nome.slice(0, LETTERE - 1) + "…" : nome;
  ctx.font = "bold 17px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(8,8,14,0.9)";
  ctx.strokeText(testo, x, y, TELA_COMPAGNO.w - 8);
  ctx.fillStyle = "#BFE6FF";
  ctx.fillText(testo, x, y, TELA_COMPAGNO.w - 8);
}

// Elenca i giocatori da disegnare attorno all'eroe (in caselle), i più vicini per primi; "piedi" è quanto i piedi stanno sotto il centro del corpo
export function compagniVisibili(ora: number, io: { x: number; y: number }, piedi: number): Disegnabile[] {
  const galleria = sotterraneo()?.id ?? "", visti: (Disegnabile & { distanza: number })[] = [];
  for (const [id, c] of compagni) {
    const q = ora - c.salutato < ASSENZA || c.sotto !== galleria ? null : dove(c, ora - RITARDO), distanza = q ? Math.hypot(q.x - io.x, q.y - io.y) : Infinity;
    // Chi è lontano libera la memoria dei suoi disegni
    if (!q || distanza > VISIBILE) { c.eroe = null; continue; }
    visti.push({ id, x: q.x * TILE_SIZE, y: q.y * TILE_SIZE + piedi, distanza, dipingi: (ctx, x, suolo, acqua) => {
      c.eroe = c.eroe ?? creaEroe(specieDi(c.profilo.id_razza), c.profilo.aspetto ?? {}, true);
      const a = (q.d * Math.PI) / 180;
      c.eroe.disegna(ctx, x, suolo, { vx: q.vx, vy: q.vy, dirX: Math.cos(a), dirY: Math.sin(a), tempoMs: ora, acqua });
      c.nomeSu = c.nomeSu ?? Math.max(18, cima(ctx) - 7);
      scriviNome(ctx, c.profilo.nome, x, c.nomeSu);
    } });
  }
  return visti.sort((a, b) => a.distanza - b.distanza).slice(0, MAX_DISEGNATI);
}
