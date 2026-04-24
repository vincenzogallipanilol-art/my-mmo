import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  PixelRatio,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD = "#D4AF37";
const BG = "#0A0A0A";
const ROSSO = "#EF4444";
const BLU = "#3B82F6";
const GIALLO = "#EAB308";
const VERDE = "#22C55E";

type StatBlockProps = { label: string; valore: number; colore?: string };

function StatBlock({ label, valore, colore = GOLD }: StatBlockProps) {
  return (
    <View style={s.statBlock}>
      <Text style={[s.statVal, { color: colore }]}>{valore}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

export default function Eroe() {
  const { personaggio } = useAuth();

  if (!personaggio) {
    return (
      <View style={s.centered}>
        <Text style={s.vuoto}>Nessun personaggio trovato.</Text>
      </View>
    );
  }

  const oraMs = Date.now();
  const msPassati = oraMs - personaggio.ultimo_pasto;
  const orePassate = msPassati / (1000 * 60 * 60);
  const oreRimanenti = Math.max(0, 72 - orePassate);
  const famePerc = Math.max(0, 1 - orePassate / 72);

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.intestazione}>
        <View style={s.avatarCircle}>
          <Ionicons name="person" size={norm(36)} color={GOLD} />
        </View>
        <View>
          <Text style={s.nomeEroe}>{personaggio.nome}</Text>
          <Text style={s.razzeEroe}>
            {personaggio.razza} • {personaggio.archetipo}
          </Text>
        </View>
        <View style={s.oroBox}>
          <Ionicons name="ellipse" size={norm(12)} color={GOLD} />
          <Text style={s.oroTxt}>{personaggio.oro}</Text>
        </View>
      </View>

      <View style={s.sezione}>
        <Text style={s.sezioneTitolo}>VITALITÀ</Text>
        <View style={s.barre}>
          {[
            { label: "HP", v: personaggio.hp, max: personaggio.hp_max, colore: ROSSO },
            { label: "MANA", v: personaggio.mana, max: personaggio.mana_max, colore: BLU },
            { label: "VIGORE", v: personaggio.vigore, max: personaggio.vigore_max, colore: GIALLO },
          ].map((b) => (
            <View key={b.label} style={s.barraRow}>
              <Text style={[s.barraLabel, { color: b.colore }]}>{b.label}</Text>
              <View style={s.barraTrack}>
                <View
                  style={[
                    s.barraFill,
                    {
                      width: `${Math.round((b.v / b.max) * 100)}%` as any,
                      backgroundColor: b.colore,
                    },
                  ]}
                />
              </View>
              <Text style={[s.barraNum, { color: b.colore }]}>
                {Math.round(b.v)}/{b.max}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={s.sezione}>
        <Text style={s.sezioneTitolo}>FAME</Text>
        <View style={s.barraRow}>
          <Text style={[s.barraLabel, { color: VERDE }]}>SAZIETÀ</Text>
          <View style={s.barraTrack}>
            <View
              style={[
                s.barraFill,
                {
                  width: `${Math.round(famePerc * 100)}%` as any,
                  backgroundColor: famePerc > 0.3 ? VERDE : ROSSO,
                },
              ]}
            />
          </View>
          <Text style={[s.barraNum, { color: VERDE }]}>
            {Math.round(oreRimanenti)}h
          </Text>
        </View>
        {oreRimanenti < 12 && (
          <Text style={s.avviso}>
            ⚠ Hai fame! Mangia entro {Math.round(oreRimanenti)} ore o morirai.
          </Text>
        )}
      </View>

      <View style={s.sezione}>
        <Text style={s.sezioneTitolo}>STATISTICHE</Text>
        <View style={s.griglia}>
          <StatBlock label="FOR" valore={personaggio.stat_for} />
          <StatBlock label="INT" valore={personaggio.stat_int} colore={BLU} />
          <StatBlock label="VEL" valore={personaggio.stat_vel} colore={VERDE} />
          <StatBlock label="RES" valore={personaggio.stat_res} colore={ROSSO} />
          <StatBlock label="LUK" valore={personaggio.stat_luk} colore={GIALLO} />
        </View>
      </View>

      <View style={s.sezione}>
        <Text style={s.sezioneTitolo}>ESPERIENZA</Text>
        <View style={s.barraRow}>
          <Text style={[s.barraLabel, { color: GOLD }]}>LVL {personaggio.livello}</Text>
          <View style={s.barraTrack}>
            <View
              style={[
                s.barraFill,
                {
                  width: `${Math.round((personaggio.exp / personaggio.exp_max) * 100)}%` as any,
                  backgroundColor: GOLD,
                },
              ]}
            />
          </View>
          <Text style={[s.barraNum, { color: GOLD }]}>
            {personaggio.exp}/{personaggio.exp_max}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  content: { padding: norm(16), paddingBottom: norm(100) },
  centered: { flex: 1, backgroundColor: BG, alignItems: "center", justifyContent: "center" },
  vuoto: { color: "#444", fontSize: norm(14) },
  intestazione: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GOLD + "30",
    padding: norm(16),
    marginBottom: norm(16),
    gap: norm(12),
  },
  avatarCircle: {
    width: norm(56),
    height: norm(56),
    borderRadius: norm(28),
    backgroundColor: GOLD + "15",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: GOLD + "40",
  },
  nomeEroe: { color: GOLD, fontWeight: "bold", fontSize: norm(18) },
  razzeEroe: { color: "#666", fontSize: norm(11), marginTop: 2 },
  oroBox: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: norm(4),
    backgroundColor: GOLD + "15",
    paddingHorizontal: norm(10),
    paddingVertical: norm(6),
    borderRadius: norm(12),
    borderWidth: 1,
    borderColor: GOLD + "40",
  },
  oroTxt: { color: GOLD, fontWeight: "bold", fontSize: norm(14) },
  sezione: {
    backgroundColor: "#111",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#1E1E1E",
    padding: norm(14),
    marginBottom: norm(10),
    gap: norm(10),
  },
  sezioneTitolo: {
    color: "#444",
    fontSize: norm(10),
    letterSpacing: 3,
    fontWeight: "600",
  },
  barre: { gap: norm(10) },
  barraRow: { flexDirection: "row", alignItems: "center", gap: norm(8) },
  barraLabel: { fontSize: norm(10), fontWeight: "bold", width: norm(44) },
  barraTrack: {
    flex: 1,
    height: norm(8),
    backgroundColor: "#1A1A1A",
    borderRadius: 4,
    overflow: "hidden",
  },
  barraFill: { height: "100%", borderRadius: 4 },
  barraNum: { fontSize: norm(10), fontWeight: "600", width: norm(50), textAlign: "right" },
  avviso: { color: ROSSO, fontSize: norm(11), marginTop: norm(4) },
  griglia: {
    flexDirection: "row",
    justifyContent: "space-around",
    flexWrap: "wrap",
    gap: norm(12),
  },
  statBlock: { alignItems: "center", minWidth: norm(50) },
  statVal: { fontSize: norm(24), fontWeight: "bold" },
  statLabel: { color: "#555", fontSize: norm(10), letterSpacing: 1, marginTop: 2 },
});
