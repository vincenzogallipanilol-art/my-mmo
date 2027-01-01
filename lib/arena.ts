import { calcolaStatTotali } from "@/components/Condivisi/Formulario";
import type { CreaturaBattaglia } from "./data/Creature";
import type { Personaggio } from "./personaggi";
import { supabase } from "./supabase";

// ─────────────────────────────────────────────────────────────
// ARENA — duelli contro la copia di un altro giocatore, punti e classifica
// ─────────────────────────────────────────────────────────────

export type Risultato = { punti: number; differenza: number };
export type InClassifica = { id: string; nome: string; livello: number; punti: number; vittorie: number; sconfitte: number; posto: number };
export type Sfidante = { id: string; livello: number; nome_razza: string; punti: number; creatura: CreaturaBattaglia };
export type StatoArena = {
  io: { punti: number; vittorie: number; sconfitte: number; posto: number | null }; // posto null: ancora nessun duello
  classifica: InClassifica[];
  avversari: Sfidante[];
};

// Numero valido oppure quello di riserva: i dati arrivano dai personaggi di altri giocatori
function numero(v: unknown, riserva = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : riserva;
}

// Trasforma la scheda di un altro giocatore nell'avversario da affrontare, con equipaggiamento e bonus compresi
function inSfidante(d: Record<string, any>): Sfidante {
  const base = Object.fromEntries(["for", "int", "vel", "cos", "luk", "hp_max", "mana_max", "vigore_max"].map((k) => [k, numero(d[k])]));
  const equip = d.equip && typeof d.equip === "object" ? d.equip : {}, stat = calcolaStatTotali({ ...base, equip, archetipo: d.archetipo ?? null, gilda_id: d.gilda_id ?? null, gilda_dati: d.gilda_dati } as unknown as Personaggio);
  const nome = String(d.nome || "Sconosciuto");
  return {
    id: String(d.id), livello: numero(d.livello, 1), nome_razza: String(d.nome_razza ?? ""), punti: numero(d.punti, 1000),
    creatura: {
      nome, emoji: "🤺", hp_max: Math.max(1, stat.hp_max), mana_max: stat.mana_max, vigore_max: stat.vigore_max,
      forza: stat.for, costituzione: stat.cos, velocita: stat.vel, luk: stat.luk,
      copia: { id_razza: String(d.id_razza ?? ""), aspetto: d.aspetto && typeof d.aspetto === "object" ? d.aspetto : undefined },
    },
  };
}

// Legge i propri punti, la classifica e gli avversari proposti
export async function leggiArena(pgId: string): Promise<StatoArena> {
  const { data, error } = await supabase.rpc("mmo_arena_stato", { p_id: pgId });
  if (error) throw new Error(error.message);
  return {
    io: data.io,
    classifica: (data.classifica as any[]).map((r) => ({ ...r, nome: String(r.nome || "Sconosciuto"), livello: numero(r.livello, 1) })),
    avversari: (data.avversari as any[]).map(inSfidante),
  };
}

// Duello in corso, tenuto in memoria per la schermata di battaglia
let inCorso: { id: string; creatura: CreaturaBattaglia } | null = null;

// Apre un duello sul server e restituisce il suo id; uno lasciato a metà conta come sconfitta
export async function iniziaDuello(pgId: string, avversario: Sfidante): Promise<string> {
  const { data, error } = await supabase.rpc("mmo_arena_inizia", { p_id: pgId, p_avversario: avversario.id });
  if (error) throw new Error(error.message);
  inCorso = { id: String(data), creatura: avversario.creatura };
  return inCorso.id;
}

// Avversario del duello indicato; null se l'app è stata ricaricata nel frattempo
export function getDuello(id: string): CreaturaBattaglia | null {
  return inCorso?.id === id ? inCorso.creatura : null;
}

// Registra il risultato e restituisce i nuovi punti; null se la connessione non c'è
export async function concludiDuello(id: string, vinto: boolean): Promise<Risultato | null> {
  const { data, error } = await supabase.rpc("mmo_arena_concludi", { p_duello: id, p_vinto: vinto });
  if (error) console.error("Duello non registrato:", error.message);
  return error ? null : (data as Risultato);
}
