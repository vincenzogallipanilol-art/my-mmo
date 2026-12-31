// ─────────────────────────────────────────────────────────────
// LAVORI — regole della bacheca: turni, prova del dado, paghe, gradi di mestiere e incarichi del giorno.
// Qui non si scrive nulla: ogni funzione restituisce le modifiche da salvare nel personaggio
// ─────────────────────────────────────────────────────────────

import { aggiungiItem, calcolaStatTotali, checkLevelUp, lanciaD20 } from "@/components/Condivisi/Formulario";
import { regioneAlPunto } from "../data/alyseum";
import { MATERIALI_FARMING } from "../data/farming";
import { getIconaItem, getItemById } from "../data/items";
import { GRADI, LAVORI, TURNI_GRADO, VALORE_MATERIALE, getLavoroById, type Lavoro, type TipoLavoro } from "../data/lavori";
import { INSEDIAMENTI, UNITA } from "../game/rilievo";
import { ARGENTO_PER_ORO, type ContoCitta, type IncarichiLavoro, type Personaggio, type Turno } from "../personaggi";
import { expConBonus } from "./zodiaco";

export const SOGLIA_PROVA = 11;   // dado più bonus da raggiungere
const BONUS_MASSIMO = 5;          // la statistica aiuta, ma decide il dado
const PAGA_RIUSCITA = 1.25, PAGA_FALLITA = 0.7, PAGA_VENTI = 2;

export type Esito = "venti" | "riuscita" | "fallita";
export type Prova = { dado: number; bonus: number; totale: number; esito: Esito };
export type Compenso = { argento: number; oro: number; oggetto: string | null; quantita: number };
export type Riepilogo = { lavoro: Lavoro; prova: Prova | null; paga: Compenso; exp: number; livello: number | null; grado: string | null };

// ── Città ─────────────────────────────────────────────────────

// Trova la regione della città in cui è appesa la bacheca; null se la città non esiste
export function regioneDellaCitta(nome: string | undefined): string | null {
  const e = nome ? INSEDIAMENTI.find((i) => i.nome === nome) : undefined;
  return e ? regioneAlPunto(e.x / UNITA, e.y / UNITA)?.nome ?? "Terre Selvagge" : null;
}

// Elenca i lavori di un tipo che una regione offre, dal livello più basso
export function lavoriQui(regione: string | null, tipo: TipoLavoro): Lavoro[] {
  return LAVORI.filter((l) => l.tipo === tipo && !!regione && l.regioni.includes(regione)).sort((a, b) => a.livello_min - b.livello_min);
}

// ── Turni ─────────────────────────────────────────────────────

// Restituisce il turno in corso di quel tipo
export function turnoInCorso(p: Personaggio, tipo: TipoLavoro): Turno | null {
  return (tipo === "attivo" ? p.lavoro_breve : p.lavoro_attivo) ?? null;
}

// Millisecondi che mancano alla fine di un turno
export function mancano(t: Turno, adesso: number): number {
  return Math.max(0, t.started_at + t.durata_minuti * 60000 - adesso);
}

// Prepara l'inizio di un turno; null se il livello non basta o se ne sta già facendo uno dello stesso tipo
export function iniziaTurno(p: Personaggio, l: Lavoro, citta: string): Partial<Personaggio> | null {
  if (p.livello < l.livello_min || turnoInCorso(p, l.tipo)) return null;
  const turno: Turno = { lavoro_id: l.id, started_at: Date.now(), durata_minuti: l.durata_minuti, citta };
  return l.tipo === "attivo" ? { lavoro_breve: turno } : { lavoro_attivo: turno };
}

// ── Prova del dado ────────────────────────────────────────────

// Bonus che la statistica del lavoro aggiunge al dado, da 0 a 5
export function bonusProva(p: Personaggio, l: Lavoro): number {
  return l.stat ? Math.max(0, Math.min(BONUS_MASSIMO, Math.floor(calcolaStatTotali(p)[l.stat] / 2))) : 0;
}

// Tira il dado a 20 facce: il 20 riesce sempre e vale doppio, l'1 fallisce sempre
export function tiraProva(p: Personaggio, l: Lavoro, dado = lanciaD20()): Prova {
  const bonus = bonusProva(p, l), totale = dado + bonus;
  return { dado, bonus, totale, esito: dado === 20 ? "venti" : dado !== 1 && totale >= SOGLIA_PROVA ? "riuscita" : "fallita" };
}

// ── Gradi e paghe ─────────────────────────────────────────────

// Dice il grado in un mestiere e quanti turni mancano al prossimo (null se è l'ultimo)
export function gradoDi(p: Personaggio, l: Lavoro): { indice: number; nome: string; bonus: number; turni: number; prossimo: number | null } {
  const turni = p.mestieri?.[l.id] ?? 0, soglie = TURNI_GRADO[l.tipo];
  let indice = 0;
  while (indice + 1 < soglie.length && turni >= soglie[indice + 1]) indice++;
  return { indice, ...GRADI[indice], turni, prossimo: soglie[indice + 1] ?? null };
}

// Calcola la paga di un turno secondo il grado e la prova; un materiale che non esiste ancora diventa argento
export function pagaDi(p: Personaggio, l: Lavoro, esito: Esito | null = null): Compenso {
  const parte = esito === "venti" ? PAGA_VENTI : esito === "riuscita" ? PAGA_RIUSCITA : esito === "fallita" ? PAGA_FALLITA : 1;
  let valore = l.paga_argento + l.paga_oro * ARGENTO_PER_ORO, oggetto = l.paga_item_id;
  let quantita = oggetto && esito !== "fallita" ? l.paga_item_qty : 0;
  if (oggetto && !getItemById(oggetto)) { valore += quantita * (VALORE_MATERIALE[oggetto] ?? 0); quantita = 0; }
  if (!quantita) oggetto = null;
  valore = Math.round(valore * parte * (1 + gradoDi(p, l).bonus / 100));
  const oro = Math.min(l.paga_oro, Math.floor(valore / ARGENTO_PER_ORO));
  return { argento: valore - oro * ARGENTO_PER_ORO, oro, oggetto, quantita };
}

// Nome e disegno di un oggetto dato come paga
export function descriviOggetto(id: string): { nome: string; emoji: string } {
  const item = getItemById(id), materiale = MATERIALI_FARMING.find((m) => m.item_id === id);
  return { nome: item?.nome ?? materiale?.nome ?? "Materiale", emoji: materiale?.emoji ?? (item ? getIconaItem(item) : "📦") };
}

// Aggiunge al personaggio monete, oggetti ed esperienza, salendo di livello se basta
function accredita(p: Personaggio, c: Compenso, exp: number): Partial<Personaggio> {
  let inventario = p.inventario ?? [];
  for (let i = 0; c.oggetto && i < c.quantita; i++) inventario = aggiungiItem(inventario, c.oggetto);
  return {
    argento: (p.argento ?? 0) + c.argento, oro: (p.oro ?? 0) + c.oro,
    ...(c.oggetto ? { inventario } : {}),
    ...checkLevelUp({ ...p, exp: (p.exp ?? 0) + exp }),
  };
}

// Chiude un turno finito: tira la prova, paga, conta il turno per il grado e per gli incarichi. null se non è finito
export function chiudiTurno(p: Personaggio, tipo: TipoLavoro): { modifiche: Partial<Personaggio>; riepilogo: Riepilogo } | null {
  const turno = turnoInCorso(p, tipo), lavoro = turno ? getLavoroById(turno.lavoro_id) : undefined;
  if (!turno || !lavoro || mancano(turno, Date.now()) > 0) return null;
  const prova = lavoro.stat ? tiraProva(p, lavoro) : null, paga = pagaDi(p, lavoro, prova?.esito ?? null), exp = expConBonus(lavoro.exp, p.id_razza);
  const mestieri = { ...p.mestieri, [lavoro.id]: (p.mestieri?.[lavoro.id] ?? 0) + 1 };
  const prima = gradoDi(p, lavoro), dopo = gradoDi({ ...p, mestieri }, lavoro);
  const modifiche: Partial<Personaggio> = { ...accredita(p, paga, exp), mestieri, ...(tipo === "attivo" ? { lavoro_breve: null } : { lavoro_attivo: null }) };
  if (turno.citta) {
    const conto = contoDi(p, turno.citta);
    modifiche.incarichi_lavoro = salvaConto(p, turno.citta, { ...conto, turni: { ...conto.turni, [lavoro.id]: (conto.turni[lavoro.id] ?? 0) + 1 }, prove: conto.prove + (prova && prova.esito !== "fallita" ? 1 : 0) });
  }
  return { modifiche, riepilogo: { lavoro, prova, paga, exp, livello: modifiche.livello! > p.livello ? modifiche.livello! : null, grado: dopo.indice > prima.indice ? dopo.nome : null } };
}

// ── Incarichi del giorno ──────────────────────────────────────

export type Incarico = { numero: number; testo: string; fatti: number; quanti: number; premio: Compenso; exp: number; riscosso: boolean };

// Data di oggi del dispositivo, per esempio "2026-12-31": a mezzanotte gli incarichi cambiano
export function oggi(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Numero fisso ricavato da un testo: stessa città e stesso giorno danno sempre gli stessi incarichi
function semeDi(testo: string): number {
  let h = 2166136261;
  for (let i = 0; i < testo.length; i++) h = Math.imul(h ^ testo.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Legge quello che si è fatto oggi in una città
function contoDi(p: Personaggio, citta: string): ContoCitta {
  const i = p.incarichi_lavoro;
  return (i?.giorno === oggi() ? i.citta[citta] : undefined) ?? { turni: {}, prove: 0, riscossi: [] };
}

// Riscrive il conto di una città; quelli dei giorni passati si buttano
function salvaConto(p: Personaggio, citta: string, conto: ContoCitta): IncarichiLavoro {
  const i = p.incarichi_lavoro, giorno = oggi();
  return { giorno, citta: { ...(i?.giorno === giorno ? i.citta : {}), [citta]: conto } };
}

// Prepara i tre incarichi di oggi di una città, con i progressi
export function incarichiDi(p: Personaggio, citta: string, regione: string): Incarico[] {
  const conto = contoDi(p, citta), seme = semeDi(`${oggi()} ${citta}`);
  const lunghi = lavoriQui(regione, "passivo"), facili = lavoriQui(regione, "attivo").filter((l) => l.livello_min === 1), mestiere = facili[seme % facili.length];
  const turniDi = (ids: string[]) => ids.reduce((a, id) => a + (conto.turni[id] ?? 0), 0);
  const prove = 1 + (seme >>> 4) % 2, quanti = 3 + (seme >>> 6) % 2;
  // Il lavoro lungo si chiede solo dove ce n'è uno per tutti i livelli
  const terzo = lunghi[0]?.livello_min === 1 && (seme >>> 8) % 2
    ? { testo: "Porta a termine un lavoro lungo", fatti: turniDi(lunghi.map((l) => l.id)), quanti: 1, argento: 200, exp: 20 }
    : { testo: `Completa ${quanti} turni in questa città`, fatti: turniDi(Object.keys(conto.turni)), quanti, argento: 60 * quanti, exp: 6 * quanti };
  return [
    { testo: `Fai un turno da ${mestiere.nome}`, fatti: conto.turni[mestiere.id] ?? 0, quanti: 1, argento: 80, exp: 8 },
    { testo: prove === 1 ? "Supera una prova del dado" : `Supera ${prove} prove del dado`, fatti: conto.prove, quanti: prove, argento: 90 * prove, exp: 8 * prove },
    terzo,
  ].map(({ argento, ...i }, numero) => ({ ...i, numero, fatti: Math.min(i.fatti, i.quanti), premio: { argento, oro: 0, oggetto: null, quantita: 0 }, riscosso: conto.riscossi.includes(numero) }));
}

// Paga un incarico completato; null se non è finito o è già stato riscosso
export function riscuotiIncarico(p: Personaggio, citta: string, i: Incarico): Partial<Personaggio> | null {
  const conto = contoDi(p, citta);
  if (i.fatti < i.quanti || conto.riscossi.includes(i.numero)) return null;
  return { ...accredita(p, i.premio, i.exp), incarichi_lavoro: salvaConto(p, citta, { ...conto, riscossi: [...conto.riscossi, i.numero] }) };
}
