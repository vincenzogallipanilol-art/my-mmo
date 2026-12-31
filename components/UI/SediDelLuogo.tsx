import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { P } from "@/src/theme";
import { ATTIVITA, SEDI_PER_GRANDEZZA } from "@/lib/data/attivita";
import { INSEDIAMENTI, UNITA } from "@/lib/game/rilievo";
import { ICONE_LUOGHI } from "@/lib/data/iconeMappa";

// Elenca gli edifici delle attività di un insediamento, con le stesse icone del radar; x e y sono in unità della mappa,
// senza x e y si cerca la capitale con quel nome
export function SediDelLuogo({ nome, x, y }: { nome: string; x?: number; y?: number }) {
  const e = INSEDIAMENTI.find((q) => q.nome === nome && (x === undefined || y === undefined ? q.grandezza === 2 : Math.hypot(q.x / UNITA - x, q.y / UNITA - y) < 3));
  if (!e) return null;
  return (
    <View style={s.righe}>
      {SEDI_PER_GRANDEZZA[e.grandezza].map((q) => (
        <View key={q} style={s.sede}>
          <Svg width={15} height={15} viewBox="0 0 12 12"><Path d={ICONE_LUOGHI[q].tracciato} fill={ICONE_LUOGHI[q].colore} stroke="#120E05" strokeWidth={0.8} /></Svg>
          <Text style={s.testo}>{ATTIVITA[q].nome}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  righe: { flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 4, marginVertical: 4 },
  sede:  { flexDirection: "row", alignItems: "center", gap: 5 },
  testo: { color: P.TEXT, fontSize: 13 },
});
