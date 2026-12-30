import type { ImageSourcePropType } from "react-native";

// ─────────────────────────────────────────────────────────────
// ICONE DEI LUOGHI sulla minimappa — provvisorie
// Per mettere quelle definitive basta aggiungere "immagine: require(...)" alla riga giusta:
// quando c'è un'immagine viene usata al posto del simbolo
// ─────────────────────────────────────────────────────────────

export type TipoLuogo = "villaggio" | "citta" | "capitale" | "speciale";
export type IconaLuogo = { simbolo: string; colore: string; misura: number; immagine?: ImageSourcePropType };

export const ICONE_LUOGHI: Record<TipoLuogo, IconaLuogo> = {
  villaggio: { simbolo: "home", colore: "#EDE8DC", misura: 10 },
  citta:     { simbolo: "business", colore: "#E8C97A", misura: 12 },
  capitale:  { simbolo: "flag", colore: "#E8C97A", misura: 18 }, // le capitali con uno stemma mostrano quello
  speciale:  { simbolo: "skull", colore: "#FF8A7A", misura: 13 },
};
