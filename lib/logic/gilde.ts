/**
 * gilde.ts — regole delle gilde: prova d'ingresso, incarichi del giorno, storia, gradi e bottega.
 * Solo funzioni pure: restituiscono i campi da passare ad aggiornaStat().
 */

import type { Personaggio } from "../personaggi";
import { ALYSEUM } from "../data/alyseum";
import { ITEMS, type Item, type RaritaKey } from "../data/items";
import {
  CAPITOLI, GRADI, INCARICHI_AL_GIORNO, REP_CAPITOLO, REP_INCARICO, SCONTO_BOTTEGA_GILDA, gradoDi, prezzoScontato,
  type Capitolo, type DatiGilda, type Gilda, type Incarico, type Obiettivo, type StatProva,
} from "../data/gilde";
import { calcolaStatTotali, checkLevelUp, contaItem, lanciaD20 } from "@/components/Condivisi/Formulario";
import { expConBonus } from "./zodiaco";

const INDIZI = ["NPC_094", "NPC_177"];     // Viper e Spia Hiss: chi ci ha parlato conosce già le Ombre
const DIFFICOLTA_INDIZIO = 13;
const ISOLATE = ["Eclissia"];              // capitali dove non si mandano plichi: non ci si arriva a piedi
const VICINE = 4;                          // tra quante capitali vicine si sceglie la meta di un plico
const PER_LIVELLO = 0.05;                  // quanto crescono i premi a ogni livello
const PREMIO_INCARICO = { exp: 20, argento: 25 };
const PREMIO_CAPITOLO = [{ exp: 50, argento: 60 }, { exp: 80, argento: 100 }, { exp: 130, argento: 160 }];
const RARITA_PER_GRADO: RaritaKey[] = ["Rovinato", "Comune", "Insolito", "Raro", "Eletto"];
const PER_RARITA = 2;                      // oggetti in bottega per ogni grado
const LIVELLI_AVANTI = 5;                  // la bottega vende anche oggetti di poco sopra il proprio livello

export type Voce = { base: number; meta?: string; fatto?: boolean; fallito?: boolean };
export type Stato = "nuovo" | "in_corso" | "pronto" | "fatto" | "fallito";
export type Premio = { rep: number; exp: number; argento: number; grado?: string; livello?: number };
export type Tiro = { dado: number; bonus: number; totale: number; riesce: boolean };
export type InVendita = { item: Item; prezzo: number; grado: number };

// Giorno di oggi sul dispositivo, per esempio "2026-12-31"
export function oggi(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Numero stabile ricavato da un testo
function seme(testo: string): number {
  let h = 2166136261;
  for (let i = 0; i < testo.length; i++) h = Math.imul(h ^ testo.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

// Mette in ordine casuale, sempre uguale per lo stesso testo
function mescola<T>(voci: T[], chiave: string, id: (v: T) => string): T[] {
  return [...voci].sort((a, b) => seme(chiave + id(a)) - seme(chiave + id(b)));
}

// Trova la regione di gioco che ha questa capitale
export function regioneDellaCapitale(citta: string | undefined) {
  return ALYSEUM.regioni.find((r) => !!r.id && r.capitale === citta);
}

// Nome della città in cui una gilda ha sede
export function sedeDi(g: Gilda): string {
  return ALYSEUM.regioni.find((r) => r.id === g.luogo_id)?.capitale ?? "";
}

// Dice se il personaggio sa che la gilda esiste: le Ombre si vedono solo con un indizio
export function conosce(p: Personaggio, g: Gilda): boolean {
  return !g.segreta || p.gilda_id === g.id || !!p.gilda_dati?.indizio || INDIZI.some((id) => p.npc_parlati?.includes(id));
}

// Lancia il dado a 20 facce e somma la statistica: il 20 riesce sempre, l'1 mai
export function tira(p: Personaggio, stat: StatProva, difficolta: number): Tiro {
  const dado = lanciaD20(), bonus = calcolaStatTotali(p)[stat], totale = dado + bonus;
  return { dado, bonus, totale, riesce: dado === 20 || (dado !== 1 && totale >= difficolta) };
}

// Cerca il segno delle Ombre, una volta al giorno
export function cercaIndizio(p: Personaggio): { tiro: Tiro; modifiche: Partial<Personaggio> } {
  const tiro = tira(p, "luk", DIFFICOLTA_INDIZIO);
  return { tiro, modifiche: { gilda_dati: { ...p.gilda_dati, cercato: oggi(), ...(tiro.riesce ? { indizio: true } : {}) } } };
}

// Iscrive alla gilda e applica il bonus permanente; null se il personaggio ha già una gilda
export function iscrivi(p: Personaggio, g: Gilda): Partial<Personaggio> | null {
  if (p.gilda_id) return null;
  const b = g.bonus;
  return {
    gilda_id: g.id,
    gilda_dati: { ...p.gilda_dati, rep: 0, storia: 0, capitolo: null, incarichi: {} },
    for: (p.for ?? 0) + (b.for ?? 0), int: (p.int ?? 0) + (b.int ?? 0), vel: (p.vel ?? 0) + (b.vel ?? 0), cos: (p.cos ?? 0) + (b.res ?? 0), luk: (p.luk ?? 0) + (b.luk ?? 0),
    hp_max: (p.hp_max ?? 0) + (b.hp_max ?? 0), mana_max: (p.mana_max ?? 0) + (b.mana_max ?? 0), vigore_max: (p.vigore_max ?? 0) + (b.vigore_max ?? 0),
  };
}

// Valore attuale del contatore su cui si misura un obiettivo
function contatore(p: Personaggio, o: Obiettivo): number {
  if (o.tipo === "nemici") return p.npc_uccisi ?? 0;
  if (o.tipo === "missioni") return p.quest_completate?.length ?? 0;
  if (o.tipo === "luoghi") return p.luoghi_visitati?.length ?? 0;
  return 0;
}

// A che punto è un obiettivo accettato, per esempio 2 su 5
export function progresso(p: Personaggio, o: Obiettivo, voce: Voce, citta?: string): { fatti: number; su: number } {
  if (o.tipo === "plico") return { fatti: !!voce.meta && voce.meta === citta ? 1 : 0, su: 1 };
  if (o.tipo === "dado") return { fatti: 0, su: 1 };
  const fatti = o.tipo === "oggetti" ? contaItem(p.inventario ?? [], o.item) : contatore(p, o) - voce.base;
  return { fatti: Math.max(0, Math.min(o.quanti, fatti)), su: o.quanti };
}

// Sceglie la capitale a cui portare un plico: una delle più vicine, mai quella in cui ci si trova
function metaDelPlico(citta: string | undefined, chiave: string): string {
  const qui = regioneDellaCapitale(citta) ?? ALYSEUM.regioni.find((r) => !!r.id)!;
  // Distanza sulla mappa dalla città in cui si è
  const lontana = (r: { x: number; y: number }) => Math.hypot(r.x - qui.x, r.y - qui.y);
  const vicine = ALYSEUM.regioni.filter((r) => !!r.id && r !== qui && !ISOLATE.includes(r.nome)).sort((a, b) => lontana(a) - lontana(b)).slice(0, VICINE);
  return vicine[seme(chiave) % vicine.length].capitale;
}

// Prepara i dati di un obiettivo appena accettato
function comincia(p: Personaggio, o: Obiettivo, citta: string | undefined, chiave: string): Voce {
  return { base: contatore(p, o), ...(o.tipo === "plico" ? { meta: metaDelPlico(citta, chiave) } : {}) };
}

// Incarichi ancora validi oggi: quelli lasciati a metà nei giorni scorsi restano, quelli chiusi si azzerano
function vociDiOggi(d: DatiGilda | undefined, giorno: string): Record<string, Voce> {
  const voci = d?.incarichi ?? {};
  return d?.giorno === giorno ? voci : Object.fromEntries(Object.entries(voci).filter(([, v]) => !v.fatto && !v.fallito));
}

// I tre incarichi di oggi, con lo stato di ognuno
export function incarichiDiOggi(p: Personaggio, g: Gilda, citta?: string, giorno = oggi()): { incarico: Incarico; voce?: Voce; stato: Stato }[] {
  const voci = vociDiOggi(p.gilda_dati, giorno);
  const accettati = g.incarichi.filter((i) => voci[i.id]), altri = mescola(g.incarichi.filter((i) => !voci[i.id]), `${p.id}${giorno}`, (i) => i.id);
  const scelti = [...accettati, ...altri].slice(0, Math.max(INCARICHI_AL_GIORNO, accettati.length));
  return g.incarichi.filter((i) => scelti.includes(i)).map((incarico) => {
    const voce = voci[incarico.id];
    if (!voce) return { incarico, stato: "nuovo" };
    if (voce.fatto || voce.fallito) return { incarico, voce, stato: voce.fatto ? "fatto" : "fallito" };
    const { fatti, su } = progresso(p, incarico.obiettivo, voce, citta);
    return { incarico, voce, stato: fatti >= su ? "pronto" : "in_corso" };
  });
}

// Scrive lo stato di un incarico nei dati della gilda
function segna(p: Personaggio, id: string, voce: Voce, giorno: string): DatiGilda {
  return { ...p.gilda_dati, giorno, incarichi: { ...vociDiOggi(p.gilda_dati, giorno), [id]: voce } };
}

// Accetta un incarico del giorno
export function accettaIncarico(p: Personaggio, i: Incarico, citta?: string, giorno = oggi()): Partial<Personaggio> {
  return { gilda_dati: segna(p, i.id, comincia(p, i.obiettivo, citta, `${p.id}${giorno}${i.id}`), giorno) };
}

// Toglie dallo zaino gli oggetti consegnati
function consegna(p: Personaggio, o: Obiettivo): Personaggio["inventario"] {
  if (o.tipo !== "oggetti") return p.inventario;
  return p.inventario.map((q) => (q.id_item === o.item ? { ...q, quantita: q.quantita - o.quanti } : q)).filter((q) => q.quantita > 0);
}

// Dà reputazione, exp e argento, e fa salire di grado e di livello quando serve
function premia(p: Personaggio, dati: DatiGilda, rep: number, base: { exp: number; argento: number }, inventario: Personaggio["inventario"]): { modifiche: Partial<Personaggio>; premio: Premio } {
  const k = 1 + ((p.livello ?? 1) - 1) * PER_LIVELLO, exp = expConBonus(Math.round(base.exp * k), p.id_razza), argento = Math.round(base.argento * k);
  const nuovi: DatiGilda = { ...dati, rep: (p.gilda_dati?.rep ?? 0) + rep }, prima = gradoDi(p.gilda_dati), dopo = gradoDi(nuovi);
  const livello = checkLevelUp({ ...p, gilda_dati: nuovi, exp: (p.exp ?? 0) + exp });
  return {
    modifiche: { ...livello, gilda_dati: nuovi, inventario, argento: (p.argento ?? 0) + argento },
    premio: { rep, exp, argento, ...(dopo > prima ? { grado: GRADI[dopo].nome } : {}), ...((livello.livello ?? p.livello) > p.livello ? { livello: livello.livello } : {}) },
  };
}

// Chiude un incarico finito e dà il premio; null se non è pronto
export function chiudiIncarico(p: Personaggio, g: Gilda, id: string, citta?: string, giorno = oggi()): { modifiche: Partial<Personaggio>; premio: Premio } | null {
  const riga = incarichiDiOggi(p, g, citta, giorno).find((r) => r.incarico.id === id);
  if (riga?.stato !== "pronto") return null;
  return premia(p, segna(p, id, { ...riga.voce!, fatto: true }, giorno), REP_INCARICO, PREMIO_INCARICO, consegna(p, riga.incarico.obiettivo));
}

// Gioca un incarico col dado: un solo tentativo, premio se riesce; null se non si può più tentare
export function tentaIncarico(p: Personaggio, g: Gilda, id: string, giorno = oggi()): { tiro: Tiro; modifiche: Partial<Personaggio>; premio?: Premio } | null {
  const riga = incarichiDiOggi(p, g, undefined, giorno).find((r) => r.incarico.id === id), o = riga?.incarico.obiettivo;
  if (riga?.stato !== "nuovo" || o?.tipo !== "dado") return null;
  const tiro = tira(p, o.stat, o.difficolta);
  if (!tiro.riesce) return { tiro, modifiche: { gilda_dati: segna(p, id, { base: 0, fallito: true }, giorno) } };
  return { tiro, ...premia(p, segna(p, id, { base: 0, fatto: true }, giorno), REP_INCARICO, PREMIO_INCARICO, p.inventario) };
}

export type StatoCapitolo = "chiuso" | "lontano" | "nuovo" | "in_corso" | "pronto" | "concluso";

// Stato di un capitolo della storia: si comincia e si chiude dal maestro, tranne i plichi che si chiudono dove vanno portati
export function statoCapitolo(p: Personaggio, g: Gilda, indice: number, citta?: string): StatoCapitolo {
  const d = p.gilda_dati, conclusi = d?.storia ?? 0, c = g.storia[indice], qui = citta === sedeDi(g);
  if (indice < conclusi) return "concluso";
  if (indice > conclusi || gradoDi(d) < c.grado) return "chiuso";
  if (!d?.capitolo) return qui ? "nuovo" : "lontano";
  const { fatti, su } = progresso(p, c.obiettivo, d.capitolo, citta);
  return fatti >= su && (qui || c.obiettivo.tipo === "plico") ? "pronto" : "in_corso";
}

// Comincia il capitolo attuale della storia
export function accettaCapitolo(p: Personaggio, c: Capitolo, citta?: string): Partial<Personaggio> {
  return { gilda_dati: { ...p.gilda_dati, capitolo: comincia(p, c.obiettivo, citta, p.id + c.titolo) } };
}

// Conclude il capitolo attuale e dà il premio; null se non è pronto
export function chiudiCapitolo(p: Personaggio, g: Gilda, citta?: string): { modifiche: Partial<Personaggio>; premio: Premio } | null {
  const indice = p.gilda_dati?.storia ?? 0;
  if (indice >= CAPITOLI || statoCapitolo(p, g, indice, citta) !== "pronto") return null;
  return premia(p, { ...p.gilda_dati, storia: indice + 1, capitolo: null }, REP_CAPITOLO[indice], PREMIO_CAPITOLO[indice], consegna(p, g.storia[indice].obiettivo));
}

// Dice se un oggetto interessa a una gilda
function adatto(i: Item, id: string): boolean {
  const c = i.categoria;
  if (id === "guerrieri") return c === "SCUDO" || c === "CORAZZA" || (c === "ARMA" && i.bonus_for > 0);
  if (id === "maghi") return i.bonus_int > 0 || (c === "CONSUMABILE" && i.recupero_mana > 0);
  if (id === "ladri") return c === "STIVALI" || c === "GUANTI" || (c === "ARMA" && i.bonus_vel > 0);
  if (id === "mercanti") return c === "ANELLO" || c === "COLLANA" || c === "CONSUMABILE";
  return c === "ANELLO" || c === "ELMO" || (c === "ARMA" && i.bonus_luk > 0);
}

// Oggetti in vendita oggi: due per ogni grado, quelli dei gradi non raggiunti si vedono ma non si comprano
export function bottegaDi(p: Personaggio, g: Gilda, giorno = oggi()): InVendita[] {
  return RARITA_PER_GRADO.flatMap((rarita, grado) => {
    const tutti = ITEMS.filter((i) => !i.iniziale && i.rarita === rarita && i.prezzo_argento > 0 && adatto(i, g.id));
    const vicini = tutti.filter((i) => i.livello_min <= p.livello + LIVELLI_AVANTI);
    // Se a quella rarità è tutto troppo avanzato, propone gli oggetti dal livello più basso
    const scelta = vicini.length >= PER_RARITA ? vicini : [...tutti].sort((a, b) => a.livello_min - b.livello_min).slice(0, PER_RARITA);
    return mescola(scelta, giorno + g.id, (i) => i.id).slice(0, PER_RARITA)
      .map((item) => ({ item, grado, prezzo: prezzoScontato(item.prezzo_argento, p, SCONTO_BOTTEGA_GILDA) }));
  });
}
