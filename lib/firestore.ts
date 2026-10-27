import { db } from "./firebase";
import {
  doc, collection, getDoc, getDocs, setDoc,
  updateDoc, deleteDoc, onSnapshot,
} from "firebase/firestore";
import { EquipSlots, EQUIP_VUOTO, ItemInventario } from "./data/items";

export type Personaggio = {
  id: string;
  uid: string;
  nome: string;
  id_razza: string;
  nome_razza: string;
  loc_attuale: string;
  livello: number;
  exp: number;
  hp: number;
  hp_max: number;
  mana: number;
  mana_max: number;
  vigore: number;
  vigore_max: number;
  carico_max: number;
  argento: number;
  oro: number;
  diamanti: number;
  for: number;
  int: number;
  vel: number;
  cos: number;
  luk: number;
  abilita: [string, string, string];
  inventario: ItemInventario[];
  equip: EquipSlots;
  slot_permanenti: (string | null)[];
  contatore_fame: number;
  ultima_fame_update: number;
  ultima_regen_update: number;
  archetipo: string | null;
  elemento_a: string | null;
  elemento_b: string | null;
  assicurazioni: string[];
  quest_attive: string[];
  quest_completate: string[];
  quest_progresso: Record<string, number>;
  npc_parlati: string[];
  gilda_id: string | null;
  farming_attivo: { materiale_id: string; started_at: number; durata_minuti: number } | null;
  lavoro_attivo:  { lavoro_id:    string; started_at: number; durata_minuti: number } | null;
  torneo_attivo:  {
    tier_id:          string;
    round_corrente:   number;
    rounds_totali:    number;
    completato:       boolean;
    prize_riscosso:   boolean;
  } | null;
  npc_uccisi:   number;
  morti:        number;
  tornei_vinti: number;
  passi:        number;
  boss_livello: number;
  creato_il: number;

  // Campi estesi per compatibilità componenti
  quick_slots?: (string | null)[];
  elementi?: { elemento_id: string; livello: number }[];
  expProssimo?: number;
  expMax?: number;
  forza?: number;
  intelligenza?: number;
  velocita?: number;
  resistenza?: number;
  razza?: string;

  // ── FINANZA ────────────────────────────────────────────────
  banca_argento?: number;
  banca_oro?: number;
  banca_diamanti?: number;
  investimenti?: Investimento[];

  // Alias usati da alcuni componenti legacy
  hpMax?: number;
  mp?: number;
  mpMax?: number;
  equipaggiamento?: EquipSlots;
};

export type Investimento = {
  id: string;
  tipo: "fisso" | "variabile";
  valuta: "oro" | "diamanti";
  importo: number;
  tasso_perc: number;       // tasso applicato (calcolato al momento dell'apertura)
  periodo_giorni: number;   // 5 / 15 / 30 / 60
  started_at: number;       // timestamp ms
  completato: boolean;
  ritirato: boolean;
};

/** Tasso ufficiale di cambio: quanti Argento valgono 1 Oro. Usato da Store (Banca). */
export const ARGENTO_PER_ORO = 500;

// ── Path helpers ──────────────────────────────────────────────
function utenteDocRef(uid: string) {
  return doc(db, "utenti", uid);
}
function percRef(uid: string, pgId: string) {
  return doc(db, "utenti", uid, "personaggi", pgId);
}
function percColRef(uid: string) {
  return collection(db, "utenti", uid, "personaggi");
}

// ── Slot attivo ───────────────────────────────────────────────
export async function getSlotAttivo(uid: string): Promise<string | null> {
  const snap = await getDoc(utenteDocRef(uid));
  if (!snap.exists()) return null;
  return (snap.data() as { slot_attivo?: string | null }).slot_attivo ?? null;
}

export async function setSlotAttivo(uid: string, pgId: string | null): Promise<void> {
  await setDoc(utenteDocRef(uid), { slot_attivo: pgId }, { merge: true });
}

// ── Personaggi ────────────────────────────────────────────────
export async function getPersonaggi(uid: string): Promise<Personaggio[]> {
  const snap = await getDocs(percColRef(uid));
  return snap.docs.map((d) => d.data() as Personaggio);
}

export async function getPersonaggio(uid: string, pgId: string): Promise<Personaggio | null> {
  const snap = await getDoc(percRef(uid, pgId));
  return snap.exists() ? (snap.data() as Personaggio) : null;
}

export async function salvaPersonaggio(uid: string, personaggio: Personaggio): Promise<void> {
  await setDoc(percRef(uid, personaggio.id), personaggio);
}

export async function aggiornaPersonaggio(
  uid: string,
  pgId: string,
  updates: Partial<Personaggio>
): Promise<void> {
  await updateDoc(percRef(uid, pgId), updates as any);
}

export async function eliminaPersonaggio(uid: string, pgId: string): Promise<void> {
  await deleteDoc(percRef(uid, pgId));
}

export function listenPersonaggio(
  uid: string,
  pgId: string,
  callback: (p: Personaggio | null) => void
): () => void {
  return onSnapshot(percRef(uid, pgId), (snap) => {
    callback(snap.exists() ? (snap.data() as Personaggio) : null);
  });
}

// ── Nuovo personaggio ─────────────────────────────────────────
export function nuovoPersonaggioBase(
  uid: string,
  nome: string,
  razza: {
    id: string; nome: string; hp: number; mana: number; vigore: number;
    carico: number; for: number; int: number; vel: number; cos: number;
    luk: number; loc_nascita: string; abilita: [string, string, string];
  }
): Personaggio {
  const now = Date.now();
  const id = now.toString() + Math.random().toString(36).substr(2, 9);
  return {
    id,
    uid,
    nome,
    id_razza: razza.id,
    nome_razza: razza.nome,
    loc_attuale: razza.loc_nascita,
    livello: 1,
    exp: 0,
    hp: razza.hp,
    hp_max: razza.hp,
    mana: razza.mana,
    mana_max: razza.mana,
    vigore: razza.vigore,
    vigore_max: razza.vigore,
    carico_max: razza.carico,
    argento: 500,
    oro: 0,
    diamanti: 0,
    for: razza.for,
    int: razza.int,
    vel: razza.vel,
    cos: razza.cos,
    luk: razza.luk,
    abilita: razza.abilita,
    inventario: [],
    equip: { ...EQUIP_VUOTO },
    slot_permanenti: [null, null, null, null, null],
    contatore_fame: 259200,
    ultima_fame_update: now,
    ultima_regen_update: now,
    archetipo: null,
    elemento_a: null,
    elemento_b: null,
    assicurazioni: [],
    quest_attive: [],
    quest_completate: [],
    quest_progresso: {},
    npc_parlati: [],
    gilda_id: null,
    farming_attivo: null,
    lavoro_attivo: null,
    torneo_attivo: null,
    npc_uccisi:   0,
    morti:        0,
    tornei_vinti: 0,
    passi:        0,
    creato_il: now,
  };
}

// Nota: expPerLivello e checkLevelUp sono in components/Condivisi/Formulario.ts