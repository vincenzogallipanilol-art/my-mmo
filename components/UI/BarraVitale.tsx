import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { norm, useOrizzontale } from "@/src/schermo";
import { formatNum } from "@/components/Condivisi/Formulario";

type Props = { nome: string; icona: React.ComponentProps<typeof Ionicons>["name"]; val: number; max: number; perc: number; color: string };

// Barra in piedi di vita, vigore o mana: si riempie dal basso; dentro il simbolo, sotto valore e massimo
export function BarraVitale({ nome, icona, val, max, perc, color }: Props) {
  const orizzontale = useOrizzontale(); // in orizzontale c'è meno altezza: barra più corta
  return (
    <View style={s.colonna} accessible accessibilityLabel={`${nome}: ${Math.round(val)} su ${max}`}>
      <View style={[s.barra, orizzontale && { height: norm(42) }]}>
        <View style={[s.pieno, { height: `${Math.max(0, Math.min(100, perc))}%`, backgroundColor: color }]} />
        <Ionicons name={icona} size={norm(12)} color="#FFFFFF" style={s.icona} />
      </View>
      <Text style={s.testo} numberOfLines={1}>{formatNum(val)}/{formatNum(max)}</Text>
    </View>
  );
}

const ombra = { textShadowColor: "#000", textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } };
const s = StyleSheet.create({
  colonna: { alignItems: "flex-start" },
  barra:   { width: norm(18), height: norm(54), justifyContent: "flex-end", alignItems: "center", borderRadius: norm(6), overflow: "hidden", backgroundColor: "rgba(5,5,8,0.78)", borderWidth: 1, borderColor: "rgba(255,255,255,0.4)" },
  pieno:   { position: "absolute", left: 0, right: 0, bottom: 0 },
  icona:   { marginBottom: norm(3), ...ombra },
  testo:   { color: "#FFFFFF", fontSize: norm(10), lineHeight: norm(13), fontWeight: "800", ...ombra },
});
