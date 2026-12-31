import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { norm } from "@/src/schermo";
import { formatNum } from "@/components/Condivisi/Formulario";

// Barra di vita, vigore o mana: nome a sinistra, valore e massimo a destra, riempimento in proporzione
export function BarraVitale({ nome, val, max, perc, color }: { nome: string; val: number; max: number; perc: number; color: string }) {
  return (
    <View style={s.barra} accessible accessibilityLabel={`${nome}: ${Math.round(val)} su ${max}`}>
      <View style={[s.pieno, { width: `${Math.max(0, Math.min(100, perc))}%`, backgroundColor: color }]} />
      <Text style={s.testo}>{nome}</Text>
      <Text style={s.testo}>{formatNum(val)}/{formatNum(max)}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  barra: { width: norm(128), height: norm(15), flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: norm(7), borderRadius: norm(5), overflow: "hidden", backgroundColor: "rgba(5,5,8,0.78)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
  pieno: { position: "absolute", left: 0, top: 0, bottom: 0 },
  testo: { color: "#FFFFFF", fontSize: norm(11), lineHeight: norm(13), fontWeight: "800", textShadowColor: "#000", textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
});
