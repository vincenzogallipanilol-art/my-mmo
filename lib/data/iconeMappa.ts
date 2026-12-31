import type { ImageSourcePropType } from "react-native";

// ─────────────────────────────────────────────────────────────
// ICONE DEI LUOGHI sulla minimappa — provvisorie
// Per mettere quelle definitive basta aggiungere "immagine: require(...)" alla riga giusta:
// quando c'è un'immagine viene usata al posto del simbolo; "tracciato" è un disegno su una griglia di 12 punti
// ─────────────────────────────────────────────────────────────

export type TipoLuogo = "villaggio" | "citta" | "capitale" | "speciale" | "ignoto" | "scoperta" | "carovana" | "quest" | "passo" | "rifugio" | "galleria";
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
  quest:     { simbolo: "star", colore: "#FFE08A", misura: 15 },
};
