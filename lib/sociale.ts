import { supabase } from "./supabase";
import type { Aspetto } from "./data/aspetto";

// ─────────────────────────────────────────────────────────────
// SOCIALE — chat del mondo, giocatori vicini e codice di recupero dell'account
// ─────────────────────────────────────────────────────────────

export type Messaggio = { id: number; pg_id: string; nome: string; livello: number; luogo: string | null; testo: string; creato_il: string };
export type Vicino = { id: string; nome: string; livello: number; id_razza: string; nome_razza: string; archetipo: string | null; aspetto?: Aspetto | null; x: number; y: number; distanza: number };
export type Presenze = { online: number; vicini: Vicino[] };

export const MAX_TESTO = 200;    // lettere in un messaggio
const MESSAGGI_LETTI = 50;       // messaggi caricati all'apertura e tenuti in memoria

// Aggiunge un messaggio in fondo, senza ripeterlo, e tiene solo gli ultimi
export function accodaMessaggio(lista: Messaggio[], nuovo: Messaggio): Messaggio[] {
  return lista.some((m) => m.id === nuovo.id) ? lista : [...lista, nuovo].sort((a, b) => a.id - b.id).slice(-MESSAGGI_LETTI);
}

// Legge gli ultimi messaggi, dal più vecchio al più recente
export async function leggiChat(): Promise<Messaggio[]> {
  const { data, error } = await supabase.from("mmo_chat")
    .select("id, pg_id, nome, livello, luogo, testo, creato_il").order("id", { ascending: false }).limit(MESSAGGI_LETTI);
  if (error) throw error;
  return ((data ?? []) as Messaggio[]).reverse();
}

// Avvisa a ogni messaggio nuovo e a ogni collegamento riuscito; restituisce la funzione per smettere
export function ascoltaChat(arrivato: (m: Messaggio) => void, collegato: () => void): () => void {
  const canale = supabase.channel(`mmo-chat-${Date.now()}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "mmo_chat" }, (e) => arrivato(e.new as Messaggio))
    .subscribe((stato) => { if (stato === "SUBSCRIBED") collegato(); });
  return () => { supabase.removeChannel(canale); };
}

// Manda un messaggio con il personaggio indicato
export async function scriviChat(pgId: string, testo: string): Promise<void> {
  const { error } = await supabase.rpc("mmo_scrivi_chat", { p_id: pgId, p_testo: testo });
  if (error) throw new Error(error.message);
}

// Dice al server dove si trova il personaggio e riceve chi gioca adesso e chi è vicino
export async function segnalaPresenza(pgId: string, x: number, y: number): Promise<Presenze> {
  const { data, error } = await supabase.rpc("mmo_presenza", { p_id: pgId, p_x: x, p_y: y });
  if (error) throw new Error(error.message);
  return data as Presenze;
}

// Dice se l'account ha già un codice di recupero; in caso di errore risponde di sì, per non insistere
export async function haCodiceRecupero(): Promise<boolean> {
  const { data, error } = await supabase.rpc("mmo_ha_codice_recupero");
  return error ? true : data === true;
}

// Crea un nuovo codice di recupero: quello vecchio smette di valere
export async function creaCodiceRecupero(): Promise<string> {
  const { data, error } = await supabase.rpc("mmo_crea_codice_recupero");
  if (error) throw new Error(error.message);
  return String(data);
}

// Cambia la password con username e codice di recupero; restituisce il motivo se non riesce
export async function recuperaPassword(username: string, codice: string, password: string): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke("mmo-recupera", { body: { username, codice, password } });
  if (!error && data?.ok) return null;
  const dettaglio = await (error as any)?.context?.json?.().catch(() => null);
  return dettaglio?.errore ?? data?.errore ?? "Recupero non riuscito, riprova.";
}
