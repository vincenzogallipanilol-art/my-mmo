/**
 * incontri.ts — regole degli incontri nel mondo: missioni di un NPC, fuga e persuasione.
 * Solo funzioni pure: restituiscono i campi da passare ad aggiornaStat().
 */

import type { Personaggio } from "../personaggi";
import type { NpcRecord } from "../data/Npc";
import { getQuestDisponibili, type Quest } from "../data/Quest";
import type { CreaturaBattaglia } from "../data/Creature";
import { aggiungiItem, checkLevelUp, contaItem } from "@/components/Condivisi/Formulario";
import { accettaQuestUpdate, aggiornaProgressoLuogo, isQuestCompletata, registraInterazioneNpc, riscuotiPremioUpdate } from "./questLogic";

const BASE_PERSUASIONE = 35;            // probabilità di partenza, su 100
const PESO_INT = 3, PESO_LUK = 1;       // quanto contano intelligenza e fortuna in più rispetto al nemico
const MIN_PERSUASIONE = 10, MAX_PERSUASIONE = 85;

// "nuova" si può accettare, "in_corso" va finita, "da_consegnare" aspetta gli oggetti nello zaino, "pronta" si può riscuotere
export type StatoQuest = "nuova" | "in_corso" | "da_consegnare" | "pronta";
export type QuestNpc = { quest: Quest; stato: StatoQuest };

// Nome con cui le missioni chiamano un NPC
export function idPerQuest(n: NpcRecord): string {
  return n.id_quest ?? n.id;
}

// Unisce due gruppi di modifiche al personaggio, applicando la seconda sul risultato della prima
function inFila(pg: Personaggio, ...passi: ((pg: Personaggio) => Partial<Personaggio> | null)[]): Partial<Personaggio> {
  return passi.reduce<Partial<Personaggio>>((fatte, passo) => ({ ...fatte, ...(passo({ ...pg, ...fatte }) ?? {}) }), {});
}

// Registra che il giocatore ha parlato con l'NPC: sblocca le sue missioni e completa quelle che chiedevano di raggiungerlo
export function iniziaDialogo(pg: Personaggio, n: NpcRecord, quests: Quest[]): Partial<Personaggio> | null {
  const id = idPerQuest(n);
  const modifiche = inFila(pg, (p) => registraInterazioneNpc(p, id, quests), (p) => aggiornaProgressoLuogo(p, n.luogo_id, quests));
  return Object.keys(modifiche).length ? modifiche : null;
}

// Elenca le missioni che riguardano un NPC, prima quelle da chiudere
export function questDellNpc(pg: Personaggio, n: NpcRecord, quests: Quest[]): QuestNpc[] {
  const id = idPerQuest(n), attive = pg.quest_attive ?? [];
  const inCorso = quests.filter((q) => attive.includes(q.id) && (q.npc_consegna === id || q.npc_assegnatore === id)).map((quest): QuestNpc => {
    const qui = quest.npc_consegna === id;
    if (isQuestCompletata(pg, quest)) return { quest, stato: qui ? "pronta" : "in_corso" };
    const oggetti = quest.obiettivo_tipo === "consegna" || quest.obiettivo_tipo === "raccogli";
    return { quest, stato: qui && oggetti && contaItem(pg.inventario ?? [], quest.obiettivo_target) >= quest.obiettivo_quantita ? "da_consegnare" : "in_corso" };
  });
  const nuove = getQuestDisponibili(quests, [...(pg.npc_parlati ?? []), id], pg.id_razza, pg.livello, attive, pg.quest_completate ?? [])
    .filter((q) => (q.npc_assegnatore ?? q.npc_consegna) === id).map((quest): QuestNpc => ({ quest, stato: "nuova" }));
  const ordine: StatoQuest[] = ["pronta", "da_consegnare", "in_corso", "nuova"];
  return [...inCorso, ...nuove].sort((a, b) => ordine.indexOf(a.stato) - ordine.indexOf(b.stato));
}

// Accetta una missione dall'NPC con cui si sta parlando
export function accettaDaNpc(pg: Personaggio, n: NpcRecord, quest: Quest, quests: Quest[]): Partial<Personaggio> {
  return inFila(pg, (p) => accettaQuestUpdate(p, quest.id), (p) => iniziaDialogo(p, n, quests));
}

// Chiude una missione: consegna gli oggetti richiesti, dà il premio e fa salire di livello se serve
export function chiudiQuest(pg: Personaggio, { quest, stato }: QuestNpc): Partial<Personaggio> {
  return inFila(
    pg,
    (p) => stato !== "da_consegnare" ? null : {
      inventario: p.inventario.map((s) => (s.id_item === quest.obiettivo_target ? { ...s, quantita: s.quantita - quest.obiettivo_quantita } : s)).filter((s) => s.quantita > 0),
    },
    (p) => riscuotiPremioUpdate(p, quest),
    (p) => (quest.premio_item ? { inventario: aggiungiItem(p.inventario, quest.premio_item) } : null),
    checkLevelUp,
  );
}

// Probabilità su 100 di convincere un nemico ad andarsene
export function probabilitaPersuasione(int: number, luk: number, nemico: CreaturaBattaglia): number {
  const p = BASE_PERSUASIONE + (int - nemico.costituzione) * PESO_INT + (luk - nemico.luk) * PESO_LUK;
  return Math.round(Math.max(MIN_PERSUASIONE, Math.min(MAX_PERSUASIONE, p)));
}
