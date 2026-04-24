import { db } from "./firebase";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
} from "firebase/firestore";
import { EquipSlots, EQUIP_VUOTO, ItemInventario } from "./data/items";

export type Personaggio = {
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
  oro: number;
  for: number;
  int: number;
  vel: number;
  res: number;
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
  creato_il: number;
};

function percRef(uid: string) {
  return doc(db, "personaggi", uid);
}

export async function getPersonaggio(uid: string): Promise<Personaggio | null> {
  const snap = await getDoc(percRef(uid));
  return snap.exists() ? (snap.data() as Personaggio) : null;
}

export async function salvaPersonaggio(
  uid: string,
  personaggio: Partial<Personaggio>
): Promise<void> {
  await setDoc(percRef(uid), personaggio, { merge: true });
}

export async function aggiornaPersonaggio(
  uid: string,
  updates: Partial<Personaggio>
): Promise<void> {
  await updateDoc(percRef(uid), updates as Record<string, unknown>);
}

export function listenPersonaggio(
  uid: string,
  callback: (p: Personaggio | null) => void
): () => void {
  return onSnapshot(percRef(uid), (snap) => {
    callback(snap.exists() ? (snap.data() as Personaggio) : null);
  });
}

export function nuovoPersonaggioBase(
  uid: string,
  nome: string,
  razza: { id: string; nome: string; hp: number; mana: number; vigore: number; carico: number; for: number; int: number; vel: number; res: number; luk: number; loc_nascita: string; abilita: [string, string, string] }
): Personaggio {
  const now = Date.now();
  return {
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
    oro: 100,
    for: razza.for,
    int: razza.int,
    vel: razza.vel,
    res: razza.res,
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
    creato_il: now,
  };
}
