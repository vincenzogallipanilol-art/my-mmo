import type { Personaggio } from "../personaggi";
import { BORGO } from "../data/questRazza";
import { getQuestDisponibili, type Quest } from "../data/Quest";
import { ospiteDi } from "../data/accoglienza";
import { contaItem } from "@/components/Condivisi/Formulario";
import { fuoriPorta, postoBorgo, postoLuogo, postoNpc, type Punto } from "../game/posti";
import { UNITA } from "../game/rilievo";
import { getProgressoTesto, isQuestCompletata } from "./questLogic";
import { PRIMO_NEMICO, inTutorial, tappaTutorial } from "./tutorial";

// ─────────────────────────────────────────────────────────────
// TRACCIA — cosa mostrare nel riquadro degli obiettivi e dove punta la freccia nel mondo.
// Ordine: tutorial, ciò che il giocatore ha scelto di tracciare, prima missione attiva, prossima missione del popolo
// ─────────────────────────────────────────────────────────────

// Cosa segue la freccia: una missione o un luogo della mappa (x e y in unità della mappa)
export type Traccia = { quest?: string; luogo?: { nome: string; x: number; y: number } };
// "meta" è dove andare, in caselle; "nemico" è la creatura da cercare; "sfida" quella da far comparire vicino a un punto
export type Obiettivo = { chiave: string; sopra: string; titolo: string; testo: string; meta: Punto | null; nemico?: string; sfida?: Punto & { nome: string }; tutorial?: boolean; npc?: string }; // npc: chi si deve raggiungere, che può camminare

const META = "luogo"; // inizio della chiave di un obiettivo scelto sulla mappa

// Punto da mostrare sulla bussola: la meta scelta sulla mappa, in caselle; null se l'obiettivo è un altro
export function metaScelta(o: Obiettivo | null): Punto | null {
  return o?.chiave.startsWith(`${META} `) ? o.meta : null;
}

// Punto in cui si trova un NPC, o niente se non esiste
function versoNpc(id: string | null): Punto | null {
  const n = id ? postoNpc(id) : null;
  return n && { x: n.x, y: n.y };
}

// Crea l'obiettivo di sconfiggere una creatura che compare fuori dall'abitato di un NPC
function contro(nome: string, npc: string): Pick<Obiettivo, "meta" | "nemico" | "sfida"> {
  const casa = postoNpc(npc), punto = casa && fuoriPorta(casa.fisso);
  return punto ? { meta: punto, nemico: nome, sfida: { ...punto, nome } } : { meta: null, nemico: nome };
}

// Dice dove andare per una missione attiva
function versoQuest(p: Personaggio, q: Quest): Pick<Obiettivo, "testo" | "meta" | "nemico" | "sfida" | "npc"> {
  const consegna = q.npc_consegna ?? q.npc_assegnatore, oggetti = q.obiettivo_tipo === "consegna" || q.obiettivo_tipo === "raccogli";
  if (isQuestCompletata(p, q) || (oggetti && contaItem(p.inventario ?? [], q.obiettivo_target) >= q.obiettivo_quantita)) {
    const n = consegna ? postoNpc(consegna) : null;
    return { testo: n ? `Torna da ${n.nome} per il premio` : "Pronta da riscuotere", meta: n && { x: n.x, y: n.y }, npc: consegna ?? undefined };
  }
  const testo = getProgressoTesto(p, q);
  if (q.obiettivo_tipo === "parla") return { testo, meta: versoNpc(q.obiettivo_target), npc: q.obiettivo_target };
  if (q.obiettivo_tipo === "raggiungi") {
    if (!q.obiettivo_target.startsWith(BORGO)) return { testo, meta: postoLuogo(q.obiettivo_target) };
    return { testo, meta: postoBorgo(q.obiettivo_target.slice(BORGO.length), versoNpc(consegna) ?? postoLuogo(p.loc_attuale)) };
  }
  if (q.obiettivo_tipo === "uccidi") return q.vicino_a ? { testo, ...contro(q.obiettivo_target, q.vicino_a) } : { testo, meta: null, nemico: q.obiettivo_target };
  return { testo, meta: null };
}

// Sceglie l'obiettivo da mostrare; null se non c'è niente da seguire
export function obiettivoAttuale(p: Personaggio, quests: Quest[], passi: number): Obiettivo | null {
  if (inTutorial(p)) {
    const t = tappaTutorial(p, passi), ospite = ospiteDi(p.id_razza).npc;
    return {
      chiave: `tutorial ${t.numero}`, sopra: `Primi passi ${t.numero} di 4`, titolo: t.titolo, testo: t.testo, tutorial: true,
      ...(t.numero === 1 ? { meta: null } : t.numero === 4 ? contro(PRIMO_NEMICO, ospite) : { meta: versoNpc(ospite), npc: ospite }),
    };
  }
  const { luogo, quest } = p.traccia ?? {};
  if (luogo) return { chiave: `${META} ${luogo.nome} ${luogo.x} ${luogo.y}`, sopra: "La tua meta", titolo: luogo.nome, testo: "Segui la freccia dorata", meta: { x: luogo.x * UNITA, y: luogo.y * UNITA } };
  const attive = quests.filter((q) => p.quest_attive?.includes(q.id)), scelta = attive.find((q) => q.id === quest) ?? attive[0];
  if (scelta) return { chiave: scelta.id, sopra: "Missione", titolo: scelta.titolo, ...versoQuest(p, scelta) };
  // Nessuna missione in corso: indica chi ha la prossima del popolo, anche se non ci si è ancora parlato
  const nuova = getQuestDisponibili(quests.filter((q) => q.dopo), quests.map((q) => q.npc_assegnatore ?? ""), p.id_razza, p.livello, [], p.quest_completate ?? [])[0];
  const chi = nuova?.npc_assegnatore ? postoNpc(nuova.npc_assegnatore) : null;
  return nuova && chi ? { chiave: `nuova ${nuova.id}`, sopra: "Nuova missione", titolo: nuova.titolo, testo: `Parla con ${chi.nome}`, meta: { x: chi.x, y: chi.y }, npc: nuova.npc_assegnatore ?? undefined } : null;
}
