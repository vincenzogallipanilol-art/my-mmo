import { db } from "./firebase";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
} from "firebase/firestore";

export type Personaggio = {
  nome: string;
  razza: string;
  archetipo: string;
  livello: number;
  exp: number;
  exp_max: number;
  hp: number;
  hp_max: number;
  mana: number;
  mana_max: number;
  vigore: number;
  vigore_max: number;
  oro: number;
  posizione: string;
  ultimo_pasto: number;
  creato_il: number;
  stat_for: number;
  stat_int: number;
  stat_vel: number;
  stat_res: number;
  stat_luk: number;
};

export const PERSONAGGIO_INIZIALE: Omit<Personaggio, "nome" | "razza" | "archetipo"> = {
  livello: 1,
  exp: 0,
  exp_max: 100,
  hp: 100,
  hp_max: 100,
  mana: 50,
  mana_max: 50,
  vigore: 50,
  vigore_max: 50,
  oro: 10,
  posizione: "Loc_001",
  ultimo_pasto: Date.now(),
  creato_il: Date.now(),
  stat_for: 10,
  stat_int: 10,
  stat_vel: 10,
  stat_res: 10,
  stat_luk: 10,
};

function percRef(uid: string) {
  return doc(db, "users", uid, "personaggio", "main");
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
  await updateDoc(percRef(uid), updates);
}

export function listenPersonaggio(
  uid: string,
  callback: (p: Personaggio | null) => void
): () => void {
  return onSnapshot(percRef(uid), (snap) => {
    callback(snap.exists() ? (snap.data() as Personaggio) : null);
  });
}

export function calcolaStatDaRazza(
  razza: Record<string, string | number>,
  archetipo: Record<string, string | number>
): Pick<
  Personaggio,
  | "hp" | "hp_max" | "mana" | "mana_max" | "vigore" | "vigore_max"
  | "stat_for" | "stat_int" | "stat_vel" | "stat_res" | "stat_luk"
> {
  const hpMax = Number(razza.hp ?? 100);
  const vigMax = Number(razza.vig ?? 50);
  const manaMax = Number(razza.man ?? 50);

  return {
    hp: hpMax,
    hp_max: hpMax,
    mana: manaMax,
    mana_max: manaMax,
    vigore: vigMax,
    vigore_max: vigMax,
    stat_for: Number(razza.for ?? 10) + Number(archetipo.for ?? 0),
    stat_int: Number(razza.int ?? 10) + Number(archetipo.int ?? 0),
    stat_vel: Number(razza.vel ?? 10) + Number(archetipo.vel ?? 0),
    stat_res: Number(razza.res ?? 10) + Number(archetipo.res ?? 0),
    stat_luk: Number(razza.luk ?? 10) + Number(archetipo.luk ?? 0),
  };
}
