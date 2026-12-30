/**
 * questLogic.ts — Logica pura del sistema quest
 *
 * Questo file contiene SOLO funzioni pure che operano su dati e
 * restituiscono Partial<Personaggio> da passare ad aggiornaStat().
 * Nessun import da React, nessun side-effect.
 *
 * Punti di integrazione nel progetto:
 *  - Battaglia.tsx (vittoria)     → aggiornaProgressoUccisione
 *  - Interazione NPC (World.tsx)  → registraInterazioneNpc
 *  - Cambio posizione (Home/Mappa)→ aggiornaProgressoLuogo
 *  - Consegna item (Missioni)     → aggiornaProgressoConsegna
 *  - Missioni.tsx (pulsante)      → riscuotiPremioUpdate
 */

import type { Personaggio } from "../personaggi";
import type { Quest } from "../data/Quest";

// ─────────────────────────────────────────────────────────────
// ACCETTA QUEST
// ─────────────────────────────────────────────────────────────

export type AccettaResult = { ok: boolean; motivo?: string };

/** Verifica se il personaggio può accettare una quest. */
export function puoAccettareQuest(pg: Personaggio, quest: Quest): AccettaResult {
  if (pg.quest_attive?.includes(quest.id))
    return { ok: false, motivo: "Quest già attiva" };
  if (quest.cooldown_ore === 0 && pg.quest_completate?.includes(quest.id))
    return { ok: false, motivo: "Quest già completata" };
  if (pg.livello < quest.livello_min)
    return { ok: false, motivo: `Livello ${quest.livello_min} richiesto` };
  return { ok: true };
}

/** Ritorna i fields da passare ad aggiornaStat per accettare la quest. */
export function accettaQuestUpdate(pg: Personaggio, questId: string): Partial<Personaggio> {
  return {
    quest_attive: [...(pg.quest_attive ?? []), questId],
  };
}

// ─────────────────────────────────────────────────────────────
// PROGRESSO — Kill (chiamare da Battaglia.tsx alla vittoria)
// ─────────────────────────────────────────────────────────────

/**
 * Incrementa il contatore delle quest "uccidi" attive che matchano la creatura.
 * Il target "_qualsiasi_" conta per qualsiasi nemico.
 * Ritorna null se nessuna quest è aggiornata.
 */
export function aggiornaProgressoUccisione(
  pg: Personaggio,
  nomeCreatura: string,
  questsAll: Quest[]
): Partial<Personaggio> | null {
  const rilevanti = questsAll.filter(q =>
    pg.quest_attive?.includes(q.id) &&
    q.obiettivo_tipo === "uccidi" &&
    (
      q.obiettivo_target === "_qualsiasi_" ||
      q.obiettivo_target.toLowerCase() === nomeCreatura.toLowerCase()
    )
  );
  if (rilevanti.length === 0) return null;

  const prog = { ...(pg.quest_progresso ?? {}) };
  let changed = false;
  for (const q of rilevanti) {
    const cur = prog[q.id] ?? 0;
    if (cur < q.obiettivo_quantita) {
      prog[q.id] = cur + 1;
      changed = true;
    }
  }
  return changed ? { quest_progresso: prog } : null;
}

// ─────────────────────────────────────────────────────────────
// PROGRESSO — Parla con NPC + sblocco quest
// ─────────────────────────────────────────────────────────────

/**
 * Chiamare quando il giocatore interagisce con un NPC.
 * Gestisce due cose:
 *  1. Aggiunge npcId a npc_parlati → sblocca le quest assegnate da questo NPC
 *  2. Aggiorna progresso delle quest "parla" attive che hanno target = npcId
 */
export function registraInterazioneNpc(
  pg: Personaggio,
  npcId: string,
  questsAll: Quest[]
): Partial<Personaggio> | null {
  const updates: Partial<Personaggio> = {};

  // 1. npc_parlati
  if (!pg.npc_parlati?.includes(npcId)) {
    updates.npc_parlati = [...(pg.npc_parlati ?? []), npcId];
  }

  // 2. quest "parla" attive che puntano a questo NPC
  const rilevanti = questsAll.filter(q =>
    pg.quest_attive?.includes(q.id) &&
    q.obiettivo_tipo === "parla" &&
    q.obiettivo_target === npcId
  );
  if (rilevanti.length > 0) {
    const prog = { ...(pg.quest_progresso ?? {}) };
    for (const q of rilevanti) prog[q.id] = 1; // parla = binario
    updates.quest_progresso = prog;
  }

  return Object.keys(updates).length > 0 ? updates : null;
}

// ─────────────────────────────────────────────────────────────
// PROGRESSO — Raggiungi Luogo (chiamare al cambio loc_attuale)
// ─────────────────────────────────────────────────────────────

export function aggiornaProgressoLuogo(
  pg: Personaggio,
  luogoId: string,
  questsAll: Quest[]
): Partial<Personaggio> | null {
  const rilevanti = questsAll.filter(q =>
    pg.quest_attive?.includes(q.id) &&
    q.obiettivo_tipo === "raggiungi" &&
    q.obiettivo_target === luogoId
  );
  if (rilevanti.length === 0) return null;

  const prog = { ...(pg.quest_progresso ?? {}) };
  for (const q of rilevanti) prog[q.id] = 1;
  return { quest_progresso: prog };
}

// ─────────────────────────────────────────────────────────────
// PROGRESSO — Consegna / Raccolta Item
// ─────────────────────────────────────────────────────────────

/**
 * Chiamare quando il giocatore consegna o raccoglie un item.
 * quantita = quanti item vengono consegnati/raccolti in questa operazione.
 */
export function aggiornaProgressoConsegna(
  pg: Personaggio,
  itemId: string,
  quantita: number,
  questsAll: Quest[]
): Partial<Personaggio> | null {
  const rilevanti = questsAll.filter(q =>
    pg.quest_attive?.includes(q.id) &&
    (q.obiettivo_tipo === "consegna" || q.obiettivo_tipo === "raccogli") &&
    q.obiettivo_target === itemId
  );
  if (rilevanti.length === 0) return null;

  const prog = { ...(pg.quest_progresso ?? {}) };
  for (const q of rilevanti) {
    prog[q.id] = Math.min((prog[q.id] ?? 0) + quantita, q.obiettivo_quantita);
  }
  return { quest_progresso: prog };
}

// ─────────────────────────────────────────────────────────────
// COMPLETAMENTO & PREMIO
// ─────────────────────────────────────────────────────────────

/** Ritorna true se l'obiettivo è stato raggiunto. */
export function isQuestCompletata(pg: Personaggio, quest: Quest): boolean {
  return (pg.quest_progresso?.[quest.id] ?? 0) >= quest.obiettivo_quantita;
}

/**
 * Riscuoti il premio della quest.
 * Rimuove la quest da attive, la aggiunge a completate,
 * azzera il progresso, assegna exp/oro/diamanti.
 *
 * NOTA: non gestisce level-up. Dopo aggiornaStat, chiama
 * checkLevelUp(personaggio) da Formulario se necessario.
 */
export function riscuotiPremioUpdate(
  pg: Personaggio,
  quest: Quest
): Partial<Personaggio> {
  const prog = { ...(pg.quest_progresso ?? {}) };
  delete prog[quest.id];

  return {
    quest_attive:     (pg.quest_attive ?? []).filter(id => id !== quest.id),
    quest_completate: [...(pg.quest_completate ?? []), quest.id],
    quest_progresso:  prog,
    exp:              (pg.exp ?? 0) + quest.premio_exp,
    oro:              (pg.oro ?? 0) + quest.premio_oro,
    ...(quest.premio_diamanti > 0
      ? { diamanti: (pg.diamanti ?? 0) + quest.premio_diamanti }
      : {}),
    ...(quest.sblocca_npc && !pg.npc_parlati?.includes(quest.sblocca_npc)
      ? { npc_parlati: [...(pg.npc_parlati ?? []), quest.sblocca_npc] }
      : {}),
  };
}

// ─────────────────────────────────────────────────────────────
// DISPLAY
// ─────────────────────────────────────────────────────────────

/** Percentuale completamento 0–100. */
export function getProgressoPercent(pg: Personaggio, quest: Quest): number {
  const prog = pg.quest_progresso?.[quest.id] ?? 0;
  return Math.min(100, Math.round((prog / quest.obiettivo_quantita) * 100));
}

/** Testo progresso leggibile (es. "Sconfiggi i Lupi (3/5)"). */
export function getProgressoTesto(pg: Personaggio, quest: Quest): string {
  const prog = pg.quest_progresso?.[quest.id] ?? 0;
  const max  = quest.obiettivo_quantita;
  if (max <= 1) return prog >= 1 ? "✓ Completato" : quest.obiettivo_testo;
  return `${quest.obiettivo_testo} (${prog}/${max})`;
}