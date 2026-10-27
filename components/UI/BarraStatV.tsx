import React from "react";
import { View, Text, StyleSheet, PixelRatio, Dimensions } from "react-native";
import { formatNum } from "@/components/Condivisi/Formulario";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

export function BarraStatV({ label, val, max, perc, color }: { label: string; val: number; max: number; perc: number; color: string }) {
  const fillH = `${Math.max(2, perc)}%` as `${number}%`;
  return (
    <View style={bsv.wrap}>
      <View style={bsv.track}>
        <View style={[bsv.fill, { height: fillH, backgroundColor: color }]} />
      </View>
      <View style={bsv.valBox}>
        <Text style={[bsv.valTxt, { color }]}>{formatNum(val)}</Text>
      </View>
      <Text style={[bsv.label, { color: color + "CC" }]}>{label}</Text>
    </View>
  );
}

const bsv = StyleSheet.create({
  wrap:   { alignItems: "center", gap: norm(3) },
  track:  { width: norm(10), height: norm(70), backgroundColor: "rgba(0,0,0,0.55)", borderRadius: norm(5), overflow: "hidden", justifyContent: "flex-end", borderWidth: 2, borderColor: "#000000" },
  fill:   { width: "100%", borderRadius: norm(3) },
  valBox: { width: norm(36), height: norm(18), backgroundColor: "rgba(0,0,0,0.70)", borderRadius: norm(4), borderWidth: 1, borderColor: "#000", alignItems: "center", justifyContent: "center" },
  valTxt: { fontSize: norm(8), fontWeight: "900" },
  label:  { fontSize: norm(7), fontWeight: "800", letterSpacing: 0.5 },
});
