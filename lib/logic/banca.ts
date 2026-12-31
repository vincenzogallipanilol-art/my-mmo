// ─────────────────────────────────────────────────────────────
// BANCA — operazioni sui soldi: ognuna restituisce i campi del personaggio da salvare, oppure null se non si può fare
// ─────────────────────────────────────────────────────────────

import { ARGENTO_PER_ORO, type Investimento, type MovimentoBanca, type Personaggio } from "@/lib/personaggi";
import { calcolaRitiro, isScaduto, sorteggiaTassoVariabile, TASSI_FISSI, type Periodo } from "@/lib/data/finanza";
import { giornoDiOggi, PEZZI_PER_LIVELLO, prezzoMerce, ricavoMerce, type Merce } from "@/lib/data/merci";

export type Valuta = "argento" | "oro" | "diamanti";
export type Modifiche = Partial<Personaggio>;
export const VALUTE: Valuta[] = ["argento", "oro", "diamanti"];
export const NOMI_VALUTE: Record<Valuta, string> = { argento: "Argento", oro: "Oro", diamanti: "Diamanti" };
const MOVIMENTI_TENUTI = 20;

// Soldi che il personaggio porta addosso
export function inTasca(p: Personaggio, v: Valuta): number {
  return p[v] ?? 0;
}

// Soldi depositati in banca
export function inBanca(p: Personaggio, v: Valuta): number {
  return p[`banca_${v}`] ?? 0;
}

// Soldi spendibili dove si accetta anche il conto in banca
export function disponibile(p: Personaggio, v: Valuta): number {
  return inTasca(p, v) + inBanca(p, v);
}

// Vero per un importo intero e positivo
function valido(n: number): boolean {
  return Number.isSafeInteger(n) && n > 0;
}

// Aggiunge un'operazione in cima alla lista dei movimenti
function annota(p: Personaggio, testo: string, voci: MovimentoBanca["voci"]): Modifiche {
  return { movimenti_banca: [{ quando: Date.now(), testo, voci }, ...(p.movimenti_banca ?? [])].slice(0, MOVIMENTI_TENUTI) };
}

// Paga con i soldi addosso e, se non bastano, prende il resto dalla banca
export function paga(p: Personaggio, v: Valuta, costo: number): Modifiche | null {
  if (costo < 0 || disponibile(p, v) < costo) return null;
  const tasca = Math.min(inTasca(p, v), costo), resto = costo - tasca;
  return { [v]: inTasca(p, v) - tasca, ...(resto > 0 ? { [`banca_${v}`]: inBanca(p, v) - resto } : {}) };
}

// Paga un acquisto dello Store; se serve la banca lo scrive nei movimenti
export function pagaNelloStore(p: Personaggio, v: Valuta, costo: number, nome: string): Modifiche | null {
  const pagato = paga(p, v, costo), dallaBanca = costo - inTasca(p, v);
  return pagato && dallaBanca > 0 ? { ...pagato, ...annota(p, `Store: ${nome}`, [{ valuta: v, importo: -dallaBanca }]) } : pagato;
}

// Sposta soldi dalla tasca alla banca
export function deposita(p: Personaggio, v: Valuta, n: number): Modifiche | null {
  if (!valido(n) || n > inTasca(p, v)) return null;
  return { [v]: inTasca(p, v) - n, [`banca_${v}`]: inBanca(p, v) + n, ...annota(p, "Deposito", [{ valuta: v, importo: n }]) };
}

// Sposta soldi dalla banca alla tasca
export function preleva(p: Personaggio, v: Valuta, n: number): Modifiche | null {
  if (!valido(n) || n > inBanca(p, v)) return null;
  return { [v]: inTasca(p, v) + n, [`banca_${v}`]: inBanca(p, v) - n, ...annota(p, "Prelievo", [{ valuta: v, importo: -n }]) };
}

// Calcola un cambio: quanto si dà davvero e quanto si riceve (dall'argento passano solo monete d'oro intere)
export function calcolaCambio(da: "argento" | "oro", n: number): { dai: number; ricevi: number } {
  if (da === "oro") return { dai: n, ricevi: n * ARGENTO_PER_ORO };
  const oro = Math.floor(n / ARGENTO_PER_ORO);
  return { dai: oro * ARGENTO_PER_ORO, ricevi: oro };
}

// Cambia argento in oro o oro in argento, con i soldi addosso
export function cambia(p: Personaggio, da: "argento" | "oro", n: number): Modifiche | null {
  const { dai, ricevi } = calcolaCambio(da, n), a = da === "oro" ? "argento" : "oro";
  if (!valido(n) || !valido(ricevi) || n > inTasca(p, da)) return null;
  return { [da]: inTasca(p, da) - dai, [a]: inTasca(p, a) + ricevi, ...annota(p, "Cambio", [{ valuta: da, importo: -dai }, { valuta: a, importo: ricevi }]) };
}

// Apre un fondo: i soldi escono subito e tornano alla scadenza
export function apriFondo(p: Personaggio, tipo: Investimento["tipo"], valuta: Investimento["valuta"], importo: number, periodo: Periodo): Modifiche | null {
  const pagato = valido(importo) ? paga(p, valuta, importo) : null;
  if (!pagato) return null;
  const nuovo: Investimento = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    tipo, valuta, importo, periodo_giorni: periodo, started_at: Date.now(), completato: false, ritirato: false,
    tasso_perc: tipo === "fisso" ? TASSI_FISSI[periodo] : sorteggiaTassoVariabile(periodo),
    ...(tipo === "variabile" ? { tasso_nascosto: true } : {}),
  };
  return { ...pagato, investimenti: [...(p.investimenti ?? []), nuovo], ...annota(p, `Fondo aperto, ${periodo} giorni`, [{ valuta, importo: -importo }]) };
}

// Ritira un fondo scaduto: capitale e guadagno, o perdita, tornano in tasca
export function ritiraFondo(p: Personaggio, id: string): Modifiche | null {
  const f = (p.investimenti ?? []).find((i) => i.id === id);
  if (!f || f.ritirato || !isScaduto(f.started_at, f.periodo_giorni)) return null;
  const r = calcolaRitiro(f.valuta, f.importo, f.tasso_perc);
  const voci = VALUTE.filter((v) => r[v] > 0).map((v) => ({ valuta: v, importo: r[v] }));
  return {
    ...Object.fromEntries(voci.map((x) => [x.valuta, inTasca(p, x.valuta) + x.importo])),
    investimenti: (p.investimenti ?? []).map((i) => (i.id === id ? { ...i, completato: true, ritirato: true } : i)),
    ...annota(p, `Fondo ritirato, ${f.periodo_giorni} giorni`, voci),
  };
}

// Quanti pezzi di una merce il personaggio può ancora comprare, per limite e per soldi
export function pezziComprabili(p: Personaggio, m: Merce): number {
  const spazio = PEZZI_PER_LIVELLO * (p.livello ?? 1) - (p.merci?.[m.id]?.quantita ?? 0);
  return Math.max(0, Math.min(spazio, Math.floor(disponibile(p, "argento") / prezzoMerce(m, giornoDiOggi()))));
}

// Compra dei pezzi di una merce al prezzo di oggi
export function compraMerce(p: Personaggio, m: Merce, n: number): Modifiche | null {
  if (!valido(n) || n > pezziComprabili(p, m)) return null;
  const costo = prezzoMerce(m, giornoDiOggi()) * n, pagato = paga(p, "argento", costo), ora = p.merci?.[m.id] ?? { quantita: 0, spesa: 0 };
  return pagato && { ...pagato, merci: { ...p.merci, [m.id]: { quantita: ora.quantita + n, spesa: ora.spesa + costo } }, ...annota(p, `Borsa: comprate ${n} ${m.nome}`, [{ valuta: "argento", importo: -costo }]) };
}

// Argento speso in media per una parte dei pezzi posseduti: serve a dire se una vendita è in guadagno
export function spesaPer(p: Personaggio, m: Merce, n: number): number {
  const ora = p.merci?.[m.id];
  return ora && ora.quantita > 0 ? Math.round((ora.spesa * n) / ora.quantita) : 0;
}

// Vende dei pezzi di una merce al prezzo di oggi, tolta la commissione
export function vendiMerce(p: Personaggio, m: Merce, n: number): Modifiche | null {
  const ora = p.merci?.[m.id];
  if (!ora || !valido(n) || n > ora.quantita) return null;
  const ricavo = ricavoMerce(prezzoMerce(m, giornoDiOggi()), n), merci = { ...p.merci };
  if (n === ora.quantita) delete merci[m.id];
  else merci[m.id] = { quantita: ora.quantita - n, spesa: ora.spesa - spesaPer(p, m, n) };
  return { argento: inTasca(p, "argento") + ricavo, merci, ...annota(p, `Borsa: vendute ${n} ${m.nome}`, [{ valuta: "argento", importo: ricavo }]) };
}
