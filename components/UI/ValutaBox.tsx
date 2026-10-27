import React from "react";
import { View, Text, StyleSheet, PixelRatio, Dimensions } from "react-native";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

export function ValutaBox({ emoji, val, color }: { emoji: string; val: number; color: string }) {
  return (
    <View style={vb.wrap}>
      <Text style={vb.emoji}>{emoji}</Text>
      <Text style={[vb.val, { color }]}>{val}</Text>
    </View>
  );
}

const vb = StyleSheet.create({
  wrap:  { flexDirection: "row", alignItems: "center", gap: norm(4), paddingHorizontal: norm(8), paddingVertical: norm(4), backgroundColor: "rgba(0,0,0,0.4)", borderRadius: norm(8) },
  emoji: { fontSize: norm(14) },
  val:   { fontSize: norm(12), fontWeight: "bold" },
});
