import { supabase } from "./supabase";

// ─────────────────────────────────────────────────────────────
// GILDA ONLINE — elenco dei membri veri e chat riservata a chi è iscritto (migrazione 015)
// ─────────────────────────────────────────────────────────────

export type Membro = { id: string; nome: string; livello: number; id_razza: string; nome_razza: string; rep: number; storia: number; online: boolean };
export type Membri = { totale: number; membri: Membro[] };
export type MessaggioGilda = { id: number; pg_id: string; nome: string; livello: number; testo: string; creato_il: string };

const MESSAGGI_LETTI = 50; // messaggi caricati all'apertura e tenuti in memoria

// Legge i membri della propria gilda, dal più stimato
export async function leggiMembri(pgId: string): Promise<Membri> {
  const { data, error } = await supabase.rpc("mmo_gilda_membri", { p_id: pgId });
  if (error) throw new Error(error.message);
  return data as Membri;
}

// Aggiunge un messaggio in fondo, senza ripeterlo, e tiene solo gli ultimi
export function accoda(lista: MessaggioGilda[], nuovo: MessaggioGilda): MessaggioGilda[] {
  return lista.some((m) => m.id === nuovo.id) ? lista : [...lista, nuovo].sort((a, b) => a.id - b.id).slice(-MESSAGGI_LETTI);
}

// Legge gli ultimi messaggi della gilda, dal più vecchio al più recente
export async function leggiChatGilda(gilda: string): Promise<MessaggioGilda[]> {
  const { data, error } = await supabase.from("mmo_gilda_chat")
    .select("id, pg_id, nome, livello, testo, creato_il").eq("gilda", gilda).order("id", { ascending: false }).limit(MESSAGGI_LETTI);
  if (error) throw error;
  return ((data ?? []) as MessaggioGilda[]).reverse();
}

// Avvisa a ogni messaggio nuovo e a ogni collegamento riuscito; restituisce la funzione per smettere
export function ascoltaChatGilda(gilda: string, arrivato: (m: MessaggioGilda) => void, collegato: () => void): () => void {
  const canale = supabase.channel(`mmo-gilda-${gilda}-${Date.now()}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "mmo_gilda_chat", filter: `gilda=eq.${gilda}` }, (e) => arrivato(e.new as MessaggioGilda))
    .subscribe((stato) => { if (stato === "SUBSCRIBED") collegato(); });
  return () => { supabase.removeChannel(canale); };
}

// Manda un messaggio alla propria gilda
export async function scriviChatGilda(pgId: string, testo: string): Promise<void> {
  const { error } = await supabase.rpc("mmo_scrivi_gilda", { p_id: pgId, p_testo: testo });
  if (error) throw new Error(error.message);
}
