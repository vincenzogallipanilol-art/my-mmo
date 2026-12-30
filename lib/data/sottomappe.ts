import ironBastion from "./sottomappa-iron-bastion.json";
import altre from "./sottomappe.json";

// ─────────────────────────────────────────────────────────────
// SOTTOMAPPE — l'interno di una regione, visto dall'alto
// Le coordinate sono le stesse unità Azgaar della mappa del mondo.
// sottomappe.json e le immagini nascono da genera_sottomappe.py; Iron-Bastion è disegnata a parte, con le sue tribù
// ─────────────────────────────────────────────────────────────

export type Insediamento = { nome: string; x: number; y: number; tipo: string; tribu?: string };
export type Tribu = { nome: string; x: number; y: number; descrizione: string };

export type Sottomappa = {
  immagine: number;
  x: number;                  // angolo in alto a sinistra del riquadro
  y: number;
  lato: number;               // lato del riquadro
  insediamenti: Insediamento[];
  tribu?: Tribu[];
};

const SOTTOMAPPE: Record<string, Sottomappa> = {
  "Iron-Bastion": { ...ironBastion, immagine: require("../../attached_assets/mappa/sottomappe/iron-bastion.jpg") },
  "Aethelgard": { ...altre["Aethelgard"], immagine: require("../../attached_assets/mappa/sottomappe/aethelgard.jpg") },
  "Astrum-Nadir": { ...altre["Astrum-Nadir"], immagine: require("../../attached_assets/mappa/sottomappe/astrum-nadir.jpg") },
  "Eclissia": { ...altre["Eclissia"], immagine: require("../../attached_assets/mappa/sottomappe/eclissia.jpg") },
  "Elowen-Vale": { ...altre["Elowen-Vale"], immagine: require("../../attached_assets/mappa/sottomappe/elowen-vale.jpg") },
  "Helion-Oasis": { ...altre["Helion-Oasis"], immagine: require("../../attached_assets/mappa/sottomappe/helion-oasis.jpg") },
  "Karak-Zul": { ...altre["Karak-Zul"], immagine: require("../../attached_assets/mappa/sottomappe/karak-zul.jpg") },
  "Luminalis": { ...altre["Luminalis"], immagine: require("../../attached_assets/mappa/sottomappe/luminalis.jpg") },
  "Mythalia": { ...altre["Mythalia"], immagine: require("../../attached_assets/mappa/sottomappe/mythalia.jpg") },
  "Nox-Calyx": { ...altre["Nox-Calyx"], immagine: require("../../attached_assets/mappa/sottomappe/nox-calyx.jpg") },
  "Obsidian-Bay": { ...altre["Obsidian-Bay"], immagine: require("../../attached_assets/mappa/sottomappe/obsidian-bay.jpg") },
  "Riva June": { ...altre["Riva June"], immagine: require("../../attached_assets/mappa/sottomappe/riva-june.jpg") },
  "Sirusei": { ...altre["Sirusei"], immagine: require("../../attached_assets/mappa/sottomappe/sirusei.jpg") },
  "Terre Selvagge": { ...altre["Terre Selvagge"], immagine: require("../../attached_assets/mappa/sottomappe/terre-selvagge.jpg") },
  "Xylos-Vam": { ...altre["Xylos-Vam"], immagine: require("../../attached_assets/mappa/sottomappe/xylos-vam.jpg") },
  "Zenith-Atra": { ...altre["Zenith-Atra"], immagine: require("../../attached_assets/mappa/sottomappe/zenith-atra.jpg") },
};

// Restituisce la sottomappa di una regione, se è già stata disegnata
export function sottomappaDi(regione?: string): Sottomappa | undefined {
  return regione ? SOTTOMAPPE[regione] : undefined;
}
