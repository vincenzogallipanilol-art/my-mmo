import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { norm } from "@/src/schermo";

// Numero intero con i punti delle migliaia, per esempio 12.500
function conPunti(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");
}

// Una valuta: simbolo, quantità intera e nome per intero
export function ValutaBox({ emoji, val, nome, color }: { emoji: string; val: number; nome: string; color: string }) {
  return (
    <View style={vb.wrap} accessible accessibilityLabel={`${nome}: ${val}`}>
      <Text style={vb.emoji}>{emoji}</Text>
      <Text style={[vb.val, { color }]}>{conPunti(val)}</Text>
      <Text style={vb.nome}>{nome}</Text>
    </View>
  );
}

const vb = StyleSheet.create({
  wrap:  { flexDirection: "row", alignItems: "center", gap: norm(4), paddingHorizontal: norm(8), height: norm(22), backgroundColor: "rgba(5,5,8,0.78)", borderRadius: norm(6) },
  emoji: { fontSize: norm(13) },
  val:   { fontSize: norm(13), fontWeight: "800" },
  nome:  { fontSize: norm(10), color: "#D8D2C6", fontWeight: "600" },
});
