// ─────────────────────────────────────────────────────────────
// VESTITI INIZIALI — collega ogni modello del menu di creazione al suo oggetto (1 moneta d'oro l'uno)
// Gli oggetti sono creati da supabase/migrations/006_vestiti_iniziali.sql
// ─────────────────────────────────────────────────────────────

import { EquipSlots, EQUIP_VUOTO } from "./items";
import type { Aspetto } from "./aspetto";

const PARTI: { chiave: string; slot: keyof EquipSlots; oggetti: Record<string, string> }[] = [
  { chiave: "busto", slot: "Corazza", oggetti: { tradizionale: "Itm_0446", tunica: "Itm_0447", camicia: "Itm_0448", casacca: "Itm_0449", gilet: "Itm_0450", farsetto: "Itm_0451", veste_lunga: "Itm_0452" } },
  { chiave: "gambe", slot: "Gambali", oggetti: { pantaloni: "Itm_0453", pantaloni_larghi: "Itm_0454", brache_corte: "Itm_0455", gonna: "Itm_0456", gonnellino: "Itm_0457" } },
  { chiave: "piedi", slot: "Stivali", oggetti: { stivali: "Itm_0458", scarpe: "Itm_0459", sandali: "Itm_0460", fasce: "Itm_0461" } },
  { chiave: "mani", slot: "Guanti", oggetti: { polsini: "Itm_0462", fasce: "Itm_0463", mezzi_guanti: "Itm_0464" } },
  { chiave: "testa", slot: "Elmo", oggetti: { bandana: "Itm_0465", cappuccio: "Itm_0466", cappello_di_paglia: "Itm_0467" } },
];

// Restituisce l'equipaggiamento di partenza con i vestiti scelti nel menu di creazione
export function equipIniziale(aspetto?: Aspetto): EquipSlots {
  const equip: EquipSlots = { ...EQUIP_VUOTO };
  if (aspetto) for (const p of PARTI) equip[p.slot] = p.oggetti[String(aspetto[p.chiave])] ?? null;
  return equip;
}
