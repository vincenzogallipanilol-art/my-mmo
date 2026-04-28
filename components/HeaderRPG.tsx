import React from "react";
import {
  View, Text, StyleSheet, Dimensions, PixelRatio, Platform, TouchableOpacity,
} from "react-native";
import type { DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD  = "#D4AF37";
const BG    = "#0D0D0D";
const HP_C  = "#C0392B";
const VIG_C = "#2980B9";
const DIAM  = "#5DADE2";
const ORO   = "#D4AF37";
const ARG   = "#BDC3C7";

function perc(value: number, max: number): DimensionValue {
  if (max <= 0) return "0%";
  return `${Math.round(Math.max(0, Math.min(1, value / max)) * 100)}%`;
}

function StatBar({ value, max, color, height = 7 }: { value: number; max: number; color: string; height?: number }) {
  return (
    <View style={[s.barTrack, { height }]}>
      <View style={[s.barFill, { width: perc(value, max), backgroundColor: color }]} />
    </View>
  );
}

function ValutaChip({ emoji, value, color }: { emoji: string; value: number; color: string }) {
  return (
    <View style={[s.chip, { borderColor: color + "40" }]}>
      <Text style={[s.chipEmoji]}>{emoji}</Text>
      <Text style={[s.chipVal, { color }]}>{value}</Text>
    </View>
  );
}

export default function HeaderRPG() {
  const insets = useSafeAreaInsets();
  const { personaggio } = useAuth();
  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;

  if (!personaggio) return <View style={[s.container, { paddingTop: topPad + norm(6) }]} />;

  const p = personaggio;
  const expMax = p.livello * 100;

  return (
    <View style={[s.container, { paddingTop: topPad + norm(6) }]}>

      {/* ── Riga 1: gear | Livello X | EGO + nome ── */}
      <View style={s.row1}>
        <TouchableOpacity
          style={s.gearBtn}
          onPress={() => router.push("/SelezionePersonaggio")}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="settings-outline" size={norm(20)} color="#888" />
        </TouchableOpacity>

        <View style={s.lvCenter}>
          <Text style={s.lvText}>Livello {p.livello}</Text>
        </View>

        <View style={s.egoBox}>
          <Text style={s.egoLabel}>EGO</Text>
          <Text style={s.egoNome} numberOfLines={1}>{p.nome}</Text>
        </View>
      </View>

      {/* ── Riga 2: EXP bar ── */}
      <View style={s.expTrack}>
        <View style={[s.expFill, { width: perc(p.exp, expMax) }]} />
      </View>

      {/* ── Riga 3: barre sinistra | valute destra ── */}
      <View style={s.row3}>
        {/* Barre HP + Vigore */}
        <View style={s.barsCol}>
          <StatBar value={p.hp}     max={p.hp_max}     color={HP_C} />
          <View style={s.vigRow}>
            <Ionicons name="flash" size={norm(10)} color={VIG_C} />
            <StatBar value={p.vigore} max={p.vigore_max} color={VIG_C} height={7} />
          </View>
        </View>

        {/* Valute */}
        <View style={s.valute}>
          <ValutaChip emoji="💎" value={p.diamanti} color={DIAM} />
          <ValutaChip emoji="⭕" value={p.oro}      color={ORO}  />
          <ValutaChip emoji="⭕" value={p.argento}  color={ARG}  />
        </View>
      </View>

    </View>
  );
}

const s = StyleSheet.create({
  container: {
    backgroundColor: BG,
    paddingHorizontal: norm(14),
    paddingBottom: norm(10),
    borderBottomWidth: 1,
    borderBottomColor: GOLD + "25",
  },

  /* Riga 1 */
  row1:      { flexDirection: "row", alignItems: "center", marginBottom: norm(6) },
  gearBtn:   { width: norm(28), alignItems: "flex-start" },
  lvCenter:  { flex: 1, alignItems: "center" },
  lvText:    { color: GOLD, fontSize: norm(14), fontWeight: "600", letterSpacing: 0.5 },
  egoBox:    { width: norm(72), alignItems: "flex-end" },
  egoLabel:  { color: GOLD, fontSize: norm(9), fontWeight: "700", letterSpacing: 1.5 },
  egoNome:   { color: "#ccc", fontSize: norm(11), fontWeight: "500" },

  /* EXP bar */
  expTrack:  { height: norm(4), backgroundColor: "#1C1C1C", borderRadius: 2, overflow: "hidden", marginBottom: norm(8) },
  expFill:   { height: "100%", backgroundColor: GOLD, borderRadius: 2 },

  /* Riga 3 */
  row3:      { flexDirection: "row", alignItems: "flex-start", gap: norm(10) },
  barsCol:   { flex: 1, gap: norm(5) },
  vigRow:    { flexDirection: "row", alignItems: "center", gap: norm(4) },
  barTrack:  { flex: 1, backgroundColor: "#1C1C1C", borderRadius: 3, overflow: "hidden" },
  barFill:   { height: "100%", borderRadius: 3 },

  /* Valute */
  valute:    { gap: norm(4) },
  chip:      { flexDirection: "row", alignItems: "center", gap: norm(4), backgroundColor: "#1A1A1A", paddingHorizontal: norm(7), paddingVertical: norm(3), borderRadius: norm(5), borderWidth: 1, minWidth: norm(58) },
  chipEmoji: { fontSize: norm(10) },
  chipVal:   { fontSize: norm(10), fontWeight: "700" },
});
