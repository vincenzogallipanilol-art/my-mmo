/**
 * usePlayerStats.ts
 * ─────────────────────────────────────────────────────────────
 * Hook che centralizza il calcolo delle statistiche totali del personaggio
 * (base + bonus equipaggiamento) e di tutti i valori derivati.
 * Usa le funzioni di Formulario.ts come unica fonte di verità.
 * ─────────────────────────────────────────────────────────────
 */

import { useMemo } from "react";
import {
  calcolaStatTotali,
  calcolaExpMax,
  calcolaExpPerc,
  calcolaFameOre,
  calcolaFamePerc,
  calcolaPercVitale,
} from "@/components/Condivisi/Formulario";
import type { Personaggio } from "@/lib/personaggi";

export interface StatTotali {
  for: number;
  int: number;
  vel: number;
  res: number;
  luk: number;
  hp_max: number;
  mana_max: number;
  vigore_max: number;
}

export interface UsePlayerStatsResult {
  /** Statistiche totali (base + bonus equip). Null se nessun personaggio. */
  statTotali: StatTotali | null;
  /** EXP necessaria per il prossimo livello */
  expMax: number;
  /** Percentuale EXP attuale (0–100) */
  expPerc: number;
  /** Ore di sazietà rimanenti */
  fameOre: number;
  /** Percentuale sazietà (0–1) */
  famePct: number;
  /** Percentuale HP correnti (0–100) */
  hpPerc: number;
  /** Percentuale Mana correnti (0–100) */
  manaPerc: number;
  /** Percentuale Vigore correnti (0–100) */
  vigorePerc: number;
}

export function usePlayerStats(personaggio: Personaggio | null): UsePlayerStatsResult {

  // Statistiche totali (base + bonus da equip)
  const statTotali = useMemo((): StatTotali | null => {
    if (!personaggio) return null;
    return calcolaStatTotali(personaggio);
  }, [personaggio]);

  // EXP soglia livello successivo
  const expMax = useMemo(() => {
    if (!personaggio) return 100;
    return calcolaExpMax(personaggio.livello);
  }, [personaggio]);

  // Percentuale EXP corrente
  const expPerc = useMemo(() => {
    if (!personaggio) return 0;
    return calcolaExpPerc(personaggio.exp, personaggio.livello);
  }, [personaggio]);

  // Fame
  const fameOre = useMemo(() => {
    if (!personaggio) return 0;
    return calcolaFameOre(personaggio.contatore_fame);
  }, [personaggio]);

  const famePct = useMemo(() => {
    if (!personaggio) return 0;
    return calcolaFamePerc(personaggio.contatore_fame);
  }, [personaggio]);

  // Barre vitali
  const hpPerc = useMemo(() => {
    if (!personaggio) return 0;
    return calcolaPercVitale(personaggio.hp, personaggio.hp_max);
  }, [personaggio]);

  const manaPerc = useMemo(() => {
    if (!personaggio) return 0;
    return calcolaPercVitale(personaggio.mana, personaggio.mana_max);
  }, [personaggio]);

  const vigorePerc = useMemo(() => {
    if (!personaggio) return 0;
    return calcolaPercVitale(personaggio.vigore, personaggio.vigore_max);
  }, [personaggio]);

  return {
    statTotali,
    expMax,
    expPerc,
    fameOre,
    famePct,
    hpPerc,
    manaPerc,
    vigorePerc,
  };
}