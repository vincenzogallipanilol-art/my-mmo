import { db } from "../firebase";
import { collection, getDocs, query } from "firebase/firestore";

export type Abilita = {
  id: string;
  nome: string;
  tipo: string;
  descrizione: string;
  livello_necessario: number;
};

export let ABILITA: Abilita[] = [];
let _abilitaCaricate = false;

export const fetchAbilitaFromFirestore = async (): Promise<Abilita[]> => {
  if (_abilitaCaricate) return ABILITA;
  try {
    const snap = await getDocs(query(collection(db, "Abilita")));
    const fetched: Abilita[] = [];
    snap.forEach((doc) => {
      const d = doc.data();
      fetched.push({
        id:                  doc.id,
        nome:                d.Nome_abilita        ?? d.nome_abilita        ?? doc.id,
        tipo:                d.Tipo_Abilita        ?? d.tipo_abilita        ?? "",
        descrizione:         d.Descrizione_abilita ?? d.descrizione_abilita ?? "",
        livello_necessario:  Number(d.Livello_Pg_necessario ?? d.livello_necessario ?? 1),
      });
    });
    ABILITA = fetched;
    _abilitaCaricate = true;
    console.log(`⚡ Abilità caricate: ${ABILITA.length}`);
    return ABILITA;
  } catch (e) {
    console.error("Errore fetch Abilità:", e);
    return ABILITA;
  }
};

export function getAbilitaById(id: string): Abilita | undefined {
  return ABILITA.find(a => a.id === id);
}

/** Restituisce il nome da mostrare: se l'ID è in ABILITA usa il nome, altrimenti formatta l'ID */
export function getAbilitaNome(id: string): string {
  const ab = getAbilitaById(id);
  if (ab) return ab.nome;
  // Fallback: rimuovi prefisso ID (es. "Abilita_Umano_01" → "Umano 01")
  return id.replace(/^Abilita[_-]?/i, "").replace(/_/g, " ").trim() || id;
}
