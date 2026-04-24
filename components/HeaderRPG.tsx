import React from "react";
import {
  View, Text, StyleSheet, Dimensions, PixelRatio, Platform,
} from "react-native";
import type { DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD  = "#D4AF37";
const BG    = "#0D0D0D";
const ROSSO = "#EF4444";
const BLU   = "#3B82F6";
const GIALLO = "#EAB308";

function perc(value: number, max: number): DimensionValue {
  if (max <= 0) return "0%";
  return `${Math.round(Math.max(0, Math.min(1, value / max)) * 100)}%`;
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <View style={s.barTrack}>
      <View style={[s.barFill, { width: perc(value, max), backgroundColor: color }]} />
    </View>
  );
}

export default function HeaderRPG() {
  const insets = useSafeAreaInsets();
  const { personaggio } = useAuth();
  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;

  if (!personaggio) return <View style={[s.container, { paddingTop: topPad + norm(4) }]} />;

  const p = personaggio;
  const expMax = p.livello * 100;

  return (
    <View style={[s.container, { paddingTop: topPad + norm(4) }]}>
      <View style={s.row1}>
        <View style={s.lvBadge}>
          <Text style={s.lvNum}>{p.livello}</Text>
          <Text style={s.lvLabel}>LVL</Text>
        </View>
        <View style={s.nomeBox}>
          <Text style={s.nome} numberOfLines={1}>{p.nome.toUpperCase()}</Text>
          <Text style={s.razze}>{p.nome_razza}</Text>
        </View>
        <View style={s.oroBox}>
          <Text style={s.oroIcon}>🪙</Text>
          <Text style={s.oroVal}>{p.oro}</Text>
        </View>
      </View>
      <View style={s.expTrack}>
        <View style={[s.expFill, { width: perc(p.exp, expMax) }]} />
      </View>
      <Text style={s.expTxt}>EXP {p.exp}/{expMax}</Text>
      <View style={s.bars}>
        {[
          { icon: "❤️", v: p.hp,     max: p.hp_max,     c: ROSSO  },
          { icon: "⚡",  v: p.vigore, max: p.vigore_max, c: GIALLO },
          { icon: "💧",  v: p.mana,   max: p.mana_max,   c: BLU    },
        ].map((b) => (
          <View key={b.icon} style={s.barRow}>
            <Text style={s.barIcon}>{b.icon}</Text>
            <Bar value={b.v} max={b.max} color={b.c} />
            <Text style={[s.barNum, { color: b.c }]}>{Math.round(b.v)}/{b.max}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container:{ backgroundColor: BG, paddingHorizontal: norm(12), paddingBottom: norm(8), borderBottomWidth: 1, borderBottomColor: GOLD + "30" },
  row1:     { flexDirection: "row", alignItems: "center", gap: norm(10), marginBottom: norm(6) },
  lvBadge:  { width: norm(38), height: norm(38), borderRadius: norm(19), backgroundColor: GOLD, alignItems: "center", justifyContent: "center" },
  lvNum:    { color: "#000", fontWeight: "800", fontSize: norm(13) },
  lvLabel:  { color: "#000", fontSize: norm(7), fontWeight: "800", letterSpacing: 1 },
  nomeBox:  { flex: 1 },
  nome:     { color: GOLD, fontWeight: "bold", fontSize: norm(13), letterSpacing: 1 },
  razze:    { color: "#666", fontSize: norm(10), marginTop: 1 },
  oroBox:   { flexDirection: "row", alignItems: "center", gap: norm(4), backgroundColor: GOLD + "15", paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: norm(12), borderWidth: 1, borderColor: GOLD + "40" },
  oroIcon:  { fontSize: norm(12) },
  oroVal:   { color: GOLD, fontWeight: "bold", fontSize: norm(12) },
  expTrack: { height: norm(3), backgroundColor: "#222", borderRadius: 2, marginBottom: norm(2), overflow: "hidden" },
  expFill:  { height: "100%", backgroundColor: GOLD, borderRadius: 2 },
  expTxt:   { color: "#444", fontSize: norm(9), letterSpacing: 1, marginBottom: norm(6) },
  bars:     { flexDirection: "row", gap: norm(8) },
  barRow:   { flex: 1, flexDirection: "column", gap: norm(2) },
  barIcon:  { fontSize: norm(9) },
  barTrack: { flex: 1, height: norm(5), backgroundColor: "#1A1A1A", borderRadius: 3, overflow: "hidden" },
  barFill:  { height: "100%", borderRadius: 3 },
  barNum:   { fontSize: norm(8), fontWeight: "600" },
});
