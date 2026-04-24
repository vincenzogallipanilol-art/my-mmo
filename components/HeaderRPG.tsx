import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  PixelRatio,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD = "#D4AF37";
const BG_HEADER = "#0D0D0D";
const ROSSO = "#EF4444";
const BLU = "#3B82F6";
const GIALLO = "#EAB308";

type BarraProps = {
  valore: number;
  max: number;
  colore: string;
  etichetta: string;
};

function BarraVita({ valore, max, colore, etichetta }: BarraProps) {
  const perc = max > 0 ? Math.max(0, Math.min(1, valore / max)) : 0;
  return (
    <View style={s.barraWrapper}>
      <Text style={s.barraLabel}>{etichetta}</Text>
      <View style={s.barraTrack}>
        <View
          style={[
            s.barraFill,
            { width: `${Math.round(perc * 100)}%` as any, backgroundColor: colore },
          ]}
        />
      </View>
      <Text style={[s.barraValore, { color: colore }]}>
        {Math.round(valore)}/{max}
      </Text>
    </View>
  );
}

export default function HeaderRPG() {
  const insets = useSafeAreaInsets();
  const { personaggio } = useAuth();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (!personaggio) return null;

  const expPerc =
    personaggio.exp_max > 0
      ? personaggio.exp / personaggio.exp_max
      : 0;

  return (
    <View style={[s.container, { paddingTop: topPad + norm(4) }]}>
      <View style={s.riga1}>
        <View style={s.livelloBadge}>
          <Text style={s.livelloNum}>{personaggio.livello}</Text>
          <Text style={s.livelloLabel}>LVL</Text>
        </View>

        <View style={s.nomeInfo}>
          <Text style={s.nomeEroe} numberOfLines={1}>
            {personaggio.nome.toUpperCase()}
          </Text>
          <Text style={s.razzeInfo}>
            {personaggio.razza} • {personaggio.archetipo}
          </Text>
        </View>

        <View style={s.oro}>
          <Ionicons name="ellipse" size={norm(10)} color={GOLD} />
          <Text style={s.oroTxt}>{personaggio.oro}</Text>
        </View>
      </View>

      <View style={s.expBar}>
        <View
          style={[s.expFill, { width: `${Math.round(expPerc * 100)}%` as any }]}
        />
      </View>
      <Text style={s.expTxt}>
        EXP {personaggio.exp}/{personaggio.exp_max}
      </Text>

      <View style={s.barre}>
        <BarraVita
          valore={personaggio.hp}
          max={personaggio.hp_max}
          colore={ROSSO}
          etichetta="HP"
        />
        <BarraVita
          valore={personaggio.mana}
          max={personaggio.mana_max}
          colore={BLU}
          etichetta="MP"
        />
        <BarraVita
          valore={personaggio.vigore}
          max={personaggio.vigore_max}
          colore={GIALLO}
          etichetta="VIG"
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    backgroundColor: BG_HEADER,
    paddingHorizontal: norm(12),
    paddingBottom: norm(10),
    borderBottomWidth: 1,
    borderBottomColor: GOLD + "30",
  },
  riga1: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: norm(6),
  },
  livelloBadge: {
    width: norm(38),
    height: norm(38),
    borderRadius: norm(19),
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    marginRight: norm(10),
  },
  livelloNum: {
    color: "#000",
    fontWeight: "bold",
    fontSize: norm(14),
    lineHeight: norm(16),
  },
  livelloLabel: {
    color: "#000",
    fontSize: norm(7),
    fontWeight: "800",
    letterSpacing: 1,
  },
  nomeInfo: { flex: 1 },
  nomeEroe: {
    color: GOLD,
    fontWeight: "bold",
    fontSize: norm(14),
    letterSpacing: 1,
  },
  razzeInfo: { color: "#666", fontSize: norm(10), marginTop: 1 },
  oro: {
    flexDirection: "row",
    alignItems: "center",
    gap: norm(4),
    backgroundColor: GOLD + "15",
    paddingHorizontal: norm(8),
    paddingVertical: norm(4),
    borderRadius: norm(12),
    borderWidth: 1,
    borderColor: GOLD + "40",
  },
  oroTxt: { color: GOLD, fontWeight: "bold", fontSize: norm(12) },
  expBar: {
    height: norm(3),
    backgroundColor: "#222",
    borderRadius: 2,
    marginBottom: norm(2),
    overflow: "hidden",
  },
  expFill: {
    height: "100%",
    backgroundColor: GOLD,
    borderRadius: 2,
  },
  expTxt: {
    color: "#555",
    fontSize: norm(9),
    letterSpacing: 1,
    marginBottom: norm(8),
  },
  barre: {
    flexDirection: "row",
    gap: norm(8),
  },
  barraWrapper: {
    flex: 1,
  },
  barraLabel: {
    color: "#888",
    fontSize: norm(8),
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: norm(2),
  },
  barraTrack: {
    height: norm(6),
    backgroundColor: "#1A1A1A",
    borderRadius: 3,
    overflow: "hidden",
  },
  barraFill: {
    height: "100%",
    borderRadius: 3,
  },
  barraValore: {
    fontSize: norm(8),
    fontWeight: "600",
    marginTop: norm(1),
  },
});
