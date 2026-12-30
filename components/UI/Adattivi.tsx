import React from "react";
import { ScrollView, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { norm, useOrizzontale } from "@/src/schermo";

// Elenco di schede: una colonna in verticale, due affiancate in orizzontale
export function Griglia({ children, gap = norm(10) }: { children: React.ReactNode; gap?: number }) {
  const orizzontale = useOrizzontale();
  return (
    <View style={[{ gap }, orizzontale && s.griglia]}>
      {React.Children.map(children, (figlio) =>
        React.isValidElement(figlio) ? <View style={orizzontale && s.meta}>{figlio}</View> : null
      )}
    </View>
  );
}

// Intestazione di una schermata: titolo sopra il sottotitolo in verticale, sulla stessa riga in orizzontale
export function Intestazione({ style, children }: { style: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const orizzontale = useOrizzontale();
  return <View style={[style, orizzontale && s.intestazione]}>{children}</View>;
}

// Due blocchi: uno sotto l'altro in verticale, affiancati in orizzontale
export function DueColonne({ children, gap = norm(12), separa = norm(20) }: { children: React.ReactNode; gap?: number; separa?: number }) {
  const orizzontale = useOrizzontale();
  return (
    <View style={[s.colonne, orizzontale ? { flexDirection: "row", gap: separa } : { gap }]}>
      {React.Children.map(children, (figlio) =>
        React.isValidElement(figlio) ? <View style={[{ gap }, orizzontale && s.colonna]}>{figlio}</View> : null
      )}
    </View>
  );
}

// Contenitore di una finestra: la tiene al centro e la fa scorrere quando è più alta dello schermo.
// Con "larga" in orizzontale usa più larghezza, per il contenuto su due colonne
export function FinestraScorrevole({ children, larga = false }: { children: React.ReactNode; larga?: boolean }) {
  const orizzontale = useOrizzontale();
  return (
    <ScrollView style={[s.finestra, larga && orizzontale && s.finestraLarga]} contentContainerStyle={s.finestraIn} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  griglia:      { flexDirection: "row", flexWrap: "wrap" },
  meta:         { flexBasis: "45%", flexGrow: 1, maxWidth: "49.4%" },
  intestazione: { flexDirection: "row", alignItems: "baseline", gap: norm(12), paddingTop: norm(8), paddingBottom: norm(6) },
  finestra:     { width: "100%", maxWidth: norm(420), flexGrow: 0, alignSelf: "center" },
  finestraLarga: { maxWidth: norm(680) },
  colonne:      { width: "100%" },
  colonna:      { flex: 1, justifyContent: "center" },
  finestraIn:   { alignItems: "center" },
});
