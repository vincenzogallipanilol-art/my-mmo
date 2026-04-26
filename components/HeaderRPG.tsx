import React from "react";
import {
  View, Text, StyleSheet, Dimensions, PixelRatio, Platform,
} from "react-native";
import type { DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD   = "#D4AF37";
const BG     = "#0D0D0D";
const HP_C   = "#C0392B";
const VIG_C  = "#F39C12";
const MANA_C = "#2980B9";
const EXP_C  = "#8E44AD";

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
      {/* Riga nome */}
      <View style={s.row1}>
        <View style={s.nomeBox}>
          <Text style={s.nome} numberOfLines={1}>{p.nome.toUpperCase()}</Text>
          <Text style={s.razze}>{p.nome_razza}</Text>
        </View>
        {/* Tre valute */}
        <View style={s.valuteRow}>
          <View style={s.valutaChip}>
            <Text style={s.valutaTxt}>🪙 {p.argento}Ag</Text>
          </View>
          <View style={s.valutaChip}>
            <Text style={s.valutaTxt}>⭕ {p.oro}Au</Text>
          </View>
          <View style={s.valutaChip}>
            <Text style={s.valutaTxt}>💎 {p.diamanti}Di</Text>
          </View>
        </View>
      </View>

      {/* Barre HP / Vigore / Mana */}
      <View style={s.bars}>
        {[
          { icon: "❤", v: p.hp,     max: p.hp_max,     c: HP_C   },
          { icon: "⚡",  v: p.vigore, max: p.vigore_max, c: VIG_C  },
          { icon: "💧",  v: p.mana,   max: p.mana_max,   c: MANA_C },
        ].map((b) => (
          <View key={b.icon} style={s.barRow}>
            <Text style={s.barIcon}>{b.icon}</Text>
            <Bar value={b.v} max={b.max} color={b.c} />
          </View>
        ))}
      </View>

      {/* EXP bar + livello */}
      <Text style={s.lvLabel}>Livello {p.livello}</Text>
      <View style={s.expTrack}>
        <View style={[s.expFill, { width: perc(p.exp, expMax), backgroundColor: EXP_C }]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    backgroundColor: BG,
    paddingHorizontal: norm(12),
    paddingBottom: norm(8),
    borderBottomWidth: 1,
    borderBottomColor: GOLD + "30",
  },
  row1:       { flexDirection: "row", alignItems: "center", gap: norm(8), marginBottom: norm(6) },
  nomeBox:    { flex: 1 },
  nome:       { color: GOLD, fontWeight: "bold", fontSize: norm(13), letterSpacing: 1 },
  razze:      { color: "#666", fontSize: norm(10), marginTop: 1 },

  valuteRow:  { flexDirection: "row", gap: norm(4) },
  valutaChip: { backgroundColor: GOLD + "12", paddingHorizontal: norm(6), paddingVertical: norm(3), borderRadius: norm(6), borderWidth: 1, borderColor: GOLD + "30" },
  valutaTxt:  { color: GOLD, fontSize: norm(9), fontWeight: "600" },

  bars:       { flexDirection: "row", gap: norm(8), marginBottom: norm(4) },
  barRow:     { flex: 1, flexDirection: "row", alignItems: "center", gap: norm(4) },
  barIcon:    { fontSize: norm(9) },
  barTrack:   { flex: 1, height: norm(6), backgroundColor: "#1a1a1a", borderRadius: 3, overflow: "hidden" },
  barFill:    { height: "100%", borderRadius: 3 },

  lvLabel:    { color: GOLD, fontSize: norm(11), textAlign: "center", marginBottom: norm(2) },
  expTrack:   { height: norm(4), backgroundColor: "#1a1a1a", borderRadius: 2, overflow: "hidden" },
  expFill:    { height: "100%", borderRadius: 2 },
});
