import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";
import { Platform } from "react-native";
import { leggiRaccolta, supabase } from "./supabase";
import type { Aspetto } from "./data/aspetto";
import { leggiCasa, type Casa } from "./data/Case";
import { GIA_PRESENTI, SOLO_QUEST } from "./data/personaggiQuest";
import type { Passo } from "./game/routine";

// ─────────────────────────────────────────────────────────────
// ADMIN — lettura e salvataggio di personaggi e case dal pannello admin
// ─────────────────────────────────────────────────────────────

// Parte della scheda che i giocatori non possono leggere
export const CAMPI_RISERVATI = ["storia", "personalita", "descrizione_aspetto", "relazioni", "segreti", "simbolo", "note", "stato"] as const;
export type CampoRiservato = (typeof CAMPI_RISERVATI)[number];

export const STATISTICHE = ["HP", "VIG", "MNA", "FOR", "INT", "VEL", "COS", "LUK"] as const;

// Scheda come si scrive nel modulo: tutto testo, tranne elenchi, visibilità e aspetto
export type Modulo = {
  id: string | null; // null = personaggio nuovo
  nome: string; titolo: string; ruolo: string; id_razza: string; sesso: string;
  id_luogo_attuale: string; id_fazione: string; tipo_interazione: string; servizi: string[];
  orario_attivita: string; budget_oro: string; descrizione_social: string; visibile: boolean;
  classe: string; livello: string; rarita: string; statistiche: Record<string, string>;
  aspetto: Aspetto | null; // null = aspetto generico
  casa: string; lavoro: string; gesto: string; // id della casa in cui abita e di quella in cui lavora, cosa fa mentre lavora
  routine: Passo[];                            // vuota = giornata tipica del mestiere
  vende: string[]; compra: string[];           // id degli oggetti, categorie
  riservati: Record<CampoRiservato, string>;
};

export const TIPI = ["Dialogo", "Negozio", "Servizio", "Quest"];

export const FAZIONI: Record<string, string> = {
  FAZ_01: "Consiglio dei Saggi", FAZ_02: "Legione d'Acciaio", FAZ_03: "Ordine della Luce", FAZ_04: "Consorzio Mercantile", FAZ_05: "Sindacato Ombra",
  FAZ_06: "Culto dell'Abisso", FAZ_07: "Gilda degli Artisti", FAZ_08: "Tribù del Sole", FAZ_09: "Unione Ingranaggi", FAZ_10: "Santuario Eterno",
  FAZ_11: "Gilda Artigiani", FAZ_12: "Clan Martello", FAZ_13: "Ordine Vento", FAZ_14: "Comunità Rurale", FAZ_15: "Accademia Elementale",
};

const RITORNO = "torna-al-pannello"; // segnalibro per tornare al pannello dopo l'accesso

// Ricorda di riaprire il pannello appena fatto l'accesso
export function ricordaPannello() {
  if (Platform.OS === "web") window.sessionStorage.setItem(RITORNO, "si");
}

// Dice se dopo l'accesso si deve tornare al pannello; vale una volta sola
export function tornaAlPannello(): boolean {
  if (Platform.OS !== "web" || !window.sessionStorage.getItem(RITORNO)) return false;
  window.sessionStorage.removeItem(RITORNO);
  return true;
}

// Impronta SHA-256 dell'email che vede la voce Admin nel menu: l'email non si scrive qui perché il codice è pubblico
const IMPRONTA_EMAIL_ADMIN = "84075eb62ed59a03bd6cb40c074ffa6c829638877bdc72f79119a8ba4c455c21";

// Dice se l'email dell'account è quella che deve vedere la voce Admin nel menu di gioco
export async function vedeVoceAdmin(email: string | null | undefined): Promise<boolean> {
  if (!email) return false;
  return (await digestStringAsync(CryptoDigestAlgorithm.SHA256, email.trim().toLowerCase())) === IMPRONTA_EMAIL_ADMIN;
}

// Chiede al database se l'utente è un amministratore
export async function sonoAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc("mmo_sono_admin");
  if (error) throw error;
  return data === true;
}

// Trasforma un valore del database in testo per il modulo
const testo = (v: unknown) => (v === null || v === undefined ? "" : String(v));

// Prepara un modulo vuoto, tenendo i campi indicati
export function moduloVuoto(tieni: Partial<Modulo> = {}): Modulo {
  return {
    id: null, nome: "", titolo: "", ruolo: "", id_razza: "Razza_01", sesso: "", id_luogo_attuale: "Loc_0002", id_fazione: "",
    tipo_interazione: "", servizi: [], orario_attivita: "", budget_oro: "", descrizione_social: "", visibile: true,
    classe: "", livello: "", rarita: "", statistiche: {}, aspetto: null,
    casa: "", lavoro: "", gesto: "", routine: [], vende: [], compra: [],
    riservati: Object.fromEntries(CAMPI_RISERVATI.map((c) => [c, ""])) as Modulo["riservati"], ...tieni,
  };
}

// Trasforma una riga del database in modulo
function inModulo(id: string, d: Record<string, any>, r: Record<string, any>): Modulo {
  const campi = ["nome", "titolo", "ruolo", "id_razza", "sesso", "id_luogo_attuale", "id_fazione", "tipo_interazione", "orario_attivita", "budget_oro", "descrizione_social", "classe", "livello", "rarita", "casa", "lavoro", "gesto"], elenco = (v: unknown) => (Array.isArray(v) ? v : []);
  return moduloVuoto({
    id, ...Object.fromEntries(campi.map((c) => [c, testo(d[c])])),
    servizi: testo(d.lista_servizi).split(",").map((x) => x.trim()).filter(Boolean),
    visibile: d.visibile !== false, aspetto: d.aspetto ?? null,
    routine: elenco(d.routine), vende: elenco(d.vende), compra: elenco(d.compra),
    statistiche: Object.fromEntries(Object.entries(d.statistiche ?? {}).map(([k, v]) => [k, testo(v)])),
    riservati: Object.fromEntries(CAMPI_RISERVATI.map((c) => [c, testo(r[c])])) as Modulo["riservati"],
  });
}

// Legge tutti i personaggi con la loro parte riservata
export async function leggiPersonaggi(): Promise<Modulo[]> {
  const [righe, schede] = await Promise.all([leggiRaccolta("Npc"), supabase.from("mmo_npc_schede").select("id, dati")]);
  if (schede.error) throw schede.error;
  const riservate = new Map((schede.data ?? []).map((r) => [r.id, r.dati]));
  return righe.map((r) => inModulo(r.id, r.dati, riservate.get(r.id) ?? {}));
}

// Salva come numero ciò che è un numero intero, altrimenti lascia il testo; vuoto diventa null
const numero = (v: string) => (/^\d+$/.test(v.trim()) ? Number(v) : v.trim() || null);

// Salva un personaggio nuovo o modificato e restituisce il suo id
export async function salvaPersonaggioNpc(m: Modulo): Promise<string> {
  const { id, servizi, riservati, statistiche, budget_oro, livello, ...resto } = m;
  const stat = Object.fromEntries(Object.entries(statistiche).filter(([, v]) => v.trim() !== "").map(([k, v]) => [k, Number(v)]));
  const dati = {
    ...resto, nome: m.nome.trim(), ruolo: m.ruolo.trim(), titolo: m.titolo.trim(), lista_servizi: servizi.join(","), budget_oro: numero(budget_oro), livello: numero(livello),
    tipo_interazione: m.tipo_interazione || "Dialogo", orario_attivita: m.orario_attivita.trim() || "Sempre", statistiche: Object.keys(stat).length ? stat : null,
  };
  const scheda = Object.fromEntries(Object.entries(riservati).filter(([, v]) => v.trim()));
  const { data, error } = await supabase.rpc("mmo_salva_npc", { p_id: id, p_dati: dati, p_scheda: scheda });
  if (error) throw error;
  return data as string;
}

// Legge tutte le case del pannello
export async function leggiCase(): Promise<Casa[]> {
  return (await leggiRaccolta("Case")).flatMap((r) => leggiCasa(r.id, r.dati) ?? []);
}

// Salva una casa nuova (id nullo) o modificata e restituisce il suo id
export async function salvaCasa(id: string | null, casa: Omit<Casa, "id">): Promise<string> {
  const { data, error } = await supabase.rpc("mmo_salva_casa", { p_id: id, p_dati: { ...casa, nome: casa.nome.trim() } });
  if (error) throw error;
  return data as string;
}

// Elimina una casa; il database la toglie anche a chi ci abitava o ci lavorava
export async function eliminaCasa(id: string): Promise<void> {
  const { error } = await supabase.rpc("mmo_elimina_casa", { p_id: id });
  if (error) throw error;
}

// Trova il nome con cui le missioni chiamano un personaggio, se lo usano
export function nomeNelleMissioni(id: string | null): string | undefined {
  return GIA_PRESENTI.find((g) => g.id === id)?.id_quest;
}

// Cerca un altro personaggio con lo stesso nome, anche tra quelli che esistono solo nelle missioni
export function doppione(m: Modulo, tutti: Modulo[]): string | null {
  const chiave = (n: string) => n.trim().toLowerCase().replace(/\s+/g, " ");
  if (!m.nome.trim()) return null;
  const altro = tutti.find((p) => p.id !== m.id && chiave(p.nome) === chiave(m.nome));
  return altro?.id ?? SOLO_QUEST.find((q) => chiave(q.nome) === chiave(m.nome))?.id ?? null;
}

// Trova il valore più usato di un campo tra i personaggi indicati
function piuUsato(gruppo: Modulo[], campo: (m: Modulo) => string): string {
  const conta = new Map<string, number>();
  gruppo.map(campo).filter(Boolean).forEach((v) => conta.set(v, (conta.get(v) ?? 0) + 1));
  return [...conta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

// Propone tipo, servizi, orario e oro copiandoli da chi fa lo stesso lavoro, solo dove il campo è vuoto
export function completaDaLavoro(m: Modulo, tutti: Modulo[]): Modulo {
  const colleghi = tutti.filter((p) => p.id !== m.id && p.ruolo.toLowerCase() === m.ruolo.trim().toLowerCase());
  if (!colleghi.length) return m;
  return {
    ...m,
    tipo_interazione: m.tipo_interazione || piuUsato(colleghi, (p) => p.tipo_interazione),
    servizi: m.servizi.length ? m.servizi : piuUsato(colleghi, (p) => p.servizi.join(",")).split(",").filter(Boolean),
    orario_attivita: m.orario_attivita || piuUsato(colleghi, (p) => p.orario_attivita),
    budget_oro: m.budget_oro || piuUsato(colleghi, (p) => p.budget_oro),
  };
}
