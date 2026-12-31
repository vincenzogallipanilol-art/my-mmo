import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { norm } from "@/src/schermo";
import { IconaValuta, type Valuta } from "@/components/UI/IconaValuta";

// Numero intero con i punti delle migliaia, per esempio 12.500
function conPunti(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");
}

// Una valuta: quantità e icona a destra; il nome lo leggono i lettori di schermo
export function ValutaBox({ valuta, val, color }: { valuta: Valuta; val: number; color: string }) {
  return (
    <View style={vb.wrap} accessible accessibilityLabel={`${valuta}: ${val}`}>
      <Text style={[vb.val, { color }]}>{conPunti(val)}</Text>
      <IconaValuta valuta={valuta} lato={norm(16)} />
    </View>
  );
}

const vb = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: norm(5), paddingHorizontal: norm(7), height: norm(22), backgroundColor: "rgba(5,5,8,0.78)", borderRadius: norm(6) },
  val:  { fontSize: norm(13), fontWeight: "800" },
});
