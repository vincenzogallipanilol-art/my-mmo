import type { Quest } from "./Quest";
import { getRazzaById } from "./razze";

// ─────────────────────────────────────────────────────────────
// ACCOGLIENZA — chi consegna la prima missione in ogni regione di partenza.
// Barnaby sta a Mythalia: chi nasce altrove riceve il suo messaggio da un oste della propria città
// ─────────────────────────────────────────────────────────────

const PRIMA_QUEST = "qst_p01";
const MITTENTE = "npc_barnaby"; // chi dà le missioni successive della storia

export type Ospite = { npc: string; nome: string; citta: string };

const OSPITI: Record<string, Ospite> = {
  Loc_0001: { npc: "NPC_004", nome: "Hilda", citta: "Iron-Bastion" },
  Loc_0003: { npc: "NPC_027", nome: "Ciro il Cuoco", citta: "Sirusei" },
  Loc_0005: { npc: "NPC_047", nome: "Oste Marina", citta: "Riva June" },
  Loc_0006: { npc: "NPC_057", nome: "Innkeeper Aura", citta: "Aethelgard" },
  Loc_0007: { npc: "NPC_065", nome: "Oste Karim", citta: "Helion-Oasis" },
  Loc_0008: { npc: "NPC_075", nome: "Oste Gronk", citta: "Xylos-Vam" },
  Loc_0009: { npc: "NPC_086", nome: "Cuoca Seela", citta: "Luminalis" },
  Loc_0010: { npc: "NPC_095", nome: "Oste Lo Zoppo", citta: "Obsidian-Bay" },
  Loc_0011: { npc: "NPC_105", nome: "Birra Nori", citta: "Karak-Zul" },
  Loc_0012: { npc: "NPC_115", nome: "Oste Nimbus", citta: "Zenith-Atra" },
  Loc_0013: { npc: "NPC_127", nome: "Oste Pip", citta: "Elowen-Vale" },
};

// Dice chi accoglie i nuovi arrivati di una razza: un oste della sua città, o Barnaby a Mythalia
export function ospiteDi(idRazza: string): Ospite {
  return OSPITI[getRazzaById(idRazza)?.loc_nascita ?? ""] ?? { npc: MITTENTE, nome: "Barnaby", citta: "Mythalia" };
}

// Riscrive la prima missione con la persona e la città in cui nasce la razza; le altre restano uguali
export function adattaQuest(quests: Quest[], idRazza: string): Quest[] {
  const luogo = getRazzaById(idRazza)?.loc_nascita ?? "";
  const ospite = OSPITI[luogo];
  if (!ospite) return quests;
  return quests.map((q) => q.id !== PRIMA_QUEST ? q : {
    ...q,
    npc_consegna: ospite.npc,
    obiettivo_target: ospite.npc,
    luogo_assegnatore: luogo,
    obiettivo_testo: `Parla con ${ospite.nome} a ${ospite.citta}`,
    descrizione: `${ospite.nome}, a ${ospite.citta}, ha un messaggio per te da parte di Barnaby, l'oste di Mythalia. Si vocifera siano informazioni urgenti.`,
    lore: `${q.lore} Mythalia è lontana, così il suo messaggio ti aspetta a ${ospite.citta}, da ${ospite.nome}.`,
    sblocca_npc: MITTENTE,
  });
}
