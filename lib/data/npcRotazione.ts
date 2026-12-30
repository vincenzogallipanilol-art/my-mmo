// lib/data/npcRotazione.ts
// Rotazione giornaliera degli item venduti dagli NPC
// Ogni NPC ha un "tipo_commercio" che definisce quali categorie vende.
// Ogni 24h viene rigenerata una lista di 5 item casuali per ogni NPC attivo.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { ITEMS } from "./items";
import type { NpcRecord } from "./Npc";

const STORAGE_KEY = "npc_rotazione_v1";
const TTL_MS = 24 * 60 * 60 * 1000; // 24 ore

// ── Mappa: ruolo NPC → categorie item che vende ─────────────────────────────
const RUOLO_CATEGORIE: Record<string, string[]> = {
  // Commercianti specializzati
  "Gioielliere":   ["ANELLO", "COLLANA"],
  "Armaiolo":      ["ARMA", "SCUDO"],
  "Fabbro":        ["CORAZZA", "ELMO", "GUANTI", "GAMBALI", "STIVALI"],
  "Alchimista":    ["CONSUMABILE"],
  "Mercante":      ["ARMA", "CORAZZA", "CONSUMABILE", "COLLEZIONABILE"],
  "Erborista":     ["CONSUMABILE"],
  "Venditore":     ["CONSUMABILE", "COLLEZIONABILE", "UTILITA'"],
  // NPC generici / ruolo Negozio senza specializzazione
  "Negoziante":    ["ARMA", "CORAZZA", "CONSUMABILE"],
  "Commerciante":  ["ARMA", "COLLANA", "ANELLO", "CONSUMABILE"],
};

const CATEGORIE_DEFAULT = ["CONSUMABILE", "ARMA", "COLLANA"];

function getCategoriePerRuolo(ruolo: string): string[] {
  for (const [key, cats] of Object.entries(RUOLO_CATEGORIE)) {
    if (ruolo.toLowerCase().includes(key.toLowerCase())) return cats;
  }
  return CATEGORIE_DEFAULT;
}

function generaItemPerNpc(ruolo: string, count = 5): string[] {
  const categorie = getCategoriePerRuolo(ruolo);
  const pool = ITEMS.filter(i => !i.iniziale && categorie.includes(i.categoria.toUpperCase().trim()));
  if (pool.length === 0) return [];
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length)).map(i => i.id);
}

export interface RotazioneNpc {
  npc_id: string;
  item_ids: string[];
  scadenza: number; // timestamp ms
}

interface StoredRotazione {
  rotazioni: RotazioneNpc[];
  generata_il: number;
}

let _cache: StoredRotazione | null = null;

/** Carica la rotazione da AsyncStorage (o rigenera se scaduta) */
export async function getRotazioneNpc(npcs: NpcRecord[]): Promise<RotazioneNpc[]> {
  const now = Date.now();

  // Usa cache in memoria se valida
  if (_cache && now < _cache.generata_il + TTL_MS) return _cache.rotazioni;

  // Tenta lettura da AsyncStorage
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored: StoredRotazione = JSON.parse(raw);
      if (now < stored.generata_il + TTL_MS) {
        _cache = stored;
        return stored.rotazioni;
      }
    }
  } catch {}

  // Rigenera
  const rotazioni: RotazioneNpc[] = npcs
    .filter(n => n.tipo === "Negozio")
    .map(n => ({
      npc_id:   n.id,
      item_ids: generaItemPerNpc(n.ruolo),
      scadenza: now + TTL_MS,
    }));

  const stored: StoredRotazione = { rotazioni, generata_il: now };
  _cache = stored;

  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {}

  return rotazioni;
}

/** Restituisce gli item_id venduti oggi da un NPC specifico */
export function getItemsVendutiOggi(npc_id: string, rotazione: RotazioneNpc[]): string[] {
  return rotazione.find(r => r.npc_id === npc_id)?.item_ids ?? [];
}

/** Dato un item_id, restituisce il nome dell'NPC che lo vende oggi (se esiste) */
export function trovaNpcPerItem(item_id: string, rotazione: RotazioneNpc[], npcs: NpcRecord[]): NpcRecord | null {
  const rot = rotazione.find(r => r.item_ids.includes(item_id));
  if (!rot) return null;
  return npcs.find(n => n.id === rot.npc_id) ?? null;
}
