import type { ImageSourcePropType } from "react-native";
import type { Attivita } from "./attivita";

// ─────────────────────────────────────────────────────────────
// ICONE DEI LUOGHI sulla minimappa — provvisorie
// Per mettere quelle definitive basta aggiungere "immagine: require(...)" alla riga giusta:
// quando c'è un'immagine viene usata al posto del simbolo; "tracciato" è un disegno su una griglia di 12 punti
// ─────────────────────────────────────────────────────────────

export type TipoLuogo = "villaggio" | "citta" | "capitale" | "speciale" | "ignoto" | "scoperta" | "carovana" | "quest" | "passo" | "rifugio" | "galleria" | Attivita;
export type IconaLuogo = { simbolo: string; colore: string; misura: number; tracciato?: string; immagine?: ImageSourcePropType };

export const ICONE_LUOGHI: Record<TipoLuogo, IconaLuogo> = {
  villaggio: { simbolo: "home", colore: "#EDE8DC", misura: 10 },
  citta:     { simbolo: "business", colore: "#E8C97A", misura: 12 },
  capitale:  { simbolo: "flag", colore: "#E8C97A", misura: 18 }, // le capitali con uno stemma mostrano quello
  speciale:  { simbolo: "skull", colore: "#FF8A7A", misura: 13 },
  ignoto:    { simbolo: "help-circle", colore: "#D9CDB4", misura: 13 },   // luogo in cui non si è ancora entrati
  scoperta:  { simbolo: "help", colore: "#C9A6FF", misura: 8 },           // cassa, rovina, evento...
  carovana:  { simbolo: "bus", colore: "#F0C27A", misura: 11 },
  passo:     { simbolo: "trail-sign", colore: "#EAD9B0", misura: 11 },    // passo di montagna
  galleria:  { simbolo: "enter", colore: "#FFB765", misura: 14, tracciato: "M1 11.5 V6 A5 5 0 0 1 11 6 V11.5 H8.4 V6.4 A2.4 2.4 0 0 0 3.6 6.4 V11.5 Z" }, // arco di pietra
  rifugio:   { simbolo: "bed", colore: "#F2B880", misura: 11 },
  fucina:    { simbolo: "hammer", colore: "#FF9A5C", misura: 13, tracciato: "M0.8 2.6 H10.8 V5 C8.6 5 7.6 6 7.6 7.4 L9.6 8.6 V10.6 H2.6 V8.6 L4.6 7.4 C4.6 5.6 2.6 5 0.8 2.6 Z" }, // incudine
  banca:     { simbolo: "cash", colore: "#FFD666", misura: 13, tracciato: "M6 0.8 L11.4 3.8 V5 H0.6 V3.8 Z M1.8 5.8 H3.6 V9 H1.8 Z M5.1 5.8 H6.9 V9 H5.1 Z M8.4 5.8 H10.2 V9 H8.4 Z M0.8 9.6 H11.2 V11.2 H0.8 Z" }, // tempietto con colonne
  arena:     { simbolo: "trophy", colore: "#FF7D7D", misura: 14, tracciato: "M0.8 0.8 H3 L6 3.9 L9 0.8 H11.2 V3 L8.1 6 L9.4 7.3 L10.4 6.4 L11.3 7.4 L9.9 8.7 L11.3 10.2 L10.2 11.3 L8.7 9.9 L7.4 11.3 L6.4 10.4 L7.3 9.4 L6 8.1 L4.7 9.4 L5.6 10.4 L4.6 11.3 L3.3 9.9 L1.8 11.3 L0.7 10.2 L2.1 8.7 L0.7 7.4 L1.6 6.4 L2.6 7.3 L3.9 6 L0.8 3 Z" }, // spade incrociate
  gilda:     { simbolo: "shield-half", colore: "#8FC8FF", misura: 13, tracciato: "M6 0.6 L11 2.2 V6 C11 8.8 8.8 10.6 6 11.6 C3.2 10.6 1 8.8 1 6 V2.2 Z" }, // scudo
  bacheca:   { simbolo: "document-text", colore: "#F3E2B4", misura: 11, tracciato: "M2 0.8 H7.6 L10 3.2 V11.2 H2 Z" }, // foglio
  raccolta:  { simbolo: "leaf", colore: "#8FE08A", misura: 11, tracciato: "M10.8 1.2 C5 1 1.4 3.4 1.4 7.4 C1.4 8.4 1.6 9 2 9.6 L1 11 L2 11.6 L3 10.4 C7.8 11.4 11.2 8 10.8 1.2 Z" }, // foglia
  quest:     { simbolo: "star", colore: "#FFE08A", misura: 15 },
};
