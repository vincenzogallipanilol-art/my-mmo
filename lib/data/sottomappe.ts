import ironBastion from "./sottomappa-iron-bastion.json";

// ─────────────────────────────────────────────────────────────
// SOTTOMAPPE — l'interno di una regione, visto dall'alto
// Le coordinate sono le stesse unità Azgaar della mappa del mondo.
// Per aggiungere una regione: un JSON, un'immagine quadrata e una riga in SOTTOMAPPE
// ─────────────────────────────────────────────────────────────

export type Insediamento = { nome: string; x: number; y: number; tipo: string; tribu: string };
export type Tribu = { nome: string; x: number; y: number; descrizione: string };

export type Sottomappa = {
  immagine: number;
  x: number;                  // angolo in alto a sinistra del riquadro
  y: number;
  lato: number;               // lato del riquadro
  insediamenti: Insediamento[];
  tribu: Tribu[];
};

const SOTTOMAPPE: Record<string, Sottomappa> = {
  "Iron-Bastion": { ...ironBastion, immagine: require("../../attached_assets/mappa/sottomappe/iron-bastion.jpg") },
};

// Restituisce la sottomappa di una regione, se è già stata disegnata
export function sottomappaDi(regione?: string): Sottomappa | undefined {
  return regione ? SOTTOMAPPE[regione] : undefined;
}
