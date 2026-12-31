import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { norm } from "@/src/schermo";
import { formatNum } from "@/components/Condivisi/Formulario";

type Props = { nome: string; icona: React.ComponentProps<typeof Ionicons>["name"]; val: number; max: number; perc: number; color: string };

// Barra verticale di vita, vigore o mana: si riempie dal basso; dentro il simbolo, sotto il valore e il massimo
export function BarraVitale({ nome, icona, val, max, perc, color }: Props) {
  return (
    <View style={s.colonna} accessible accessibilityLabel={`${nome}: ${Math.round(val)} su ${max}`}>
      <View style={s.barra}>
        <View style={[s.pieno, { height: `${Math.max(0, Math.min(100, perc))}%`, backgroundColor: color }]} />
        <Ionicons name={icona} size={norm(12)} color="#FFFFFF" style={s.icona} />
      </View>
      <Text style={s.valore} numberOfLines={1}>{formatNum(val)}</Text>
      <Text style={s.massimo} numberOfLines={1}>/{formatNum(max)}</Text>
    </View>
  );
}

const ombra = { textShadowColor: "#000", textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } };
const s = StyleSheet.create({
  colonna: { width: norm(28), alignItems: "center" },
  barra:   { width: norm(18), height: norm(66), justifyContent: "flex-end", alignItems: "center", borderRadius: norm(6), overflow: "hidden", backgroundColor: "rgba(5,5,8,0.78)", borderWidth: 1, borderColor: "rgba(255,255,255,0.4)" },
  pieno:   { position: "absolute", left: 0, right: 0, bottom: 0 },
  icona:   { marginBottom: norm(3), ...ombra },
  valore:  { color: "#FFFFFF", fontSize: norm(11.5), lineHeight: norm(14), fontWeight: "800", ...ombra },
  massimo: { color: "#E6E0D4", fontSize: norm(9.5), lineHeight: norm(11), fontWeight: "700", ...ombra },
});
