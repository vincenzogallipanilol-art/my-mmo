import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, PixelRatio, Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { QUESTS, TIPO_BADGE } from "@/lib/data/quest";
import type { Quest } from "@/lib/data/quest";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG    = "#0A0A0A";
const PANEL = "#111111";
const GOLD  = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT  = "#F5F5F5";
const DIM   = "#666";

type TabQ = "attive" | "completate";

function QuestCard({ quest, onStart }: { quest: Quest; onStart: () => void }) {
  const badgeColor = TIPO_BADGE[quest.tipo];
  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <View style={[s.tipoBadge, { borderColor: badgeColor }]}>
          <Text style={[s.tipoTxt, { color: badgeColor }]}>{quest.tipo.toUpperCase()}</Text>
        </View>
        {quest.cooldown !== "0" && (
          <View style={s.cooldownBox}>
             <Ionicons name="time-outline" size={norm(10)} color={DIM} />
             <Text style={s.cooldown}>{quest.cooldown}</Text>
          </View>
        )}
      </View>

      <Text style={s.cardTitle}>{quest.titolo.toUpperCase()}</Text>
      <Text style={s.cardDesc}>{quest.descrizione}</Text>

      <View style={s.obiettivoBox}>
        <Ionicons name="map-outline" size={norm(12)} color={GOLD} />
        <Text style={s.obiettivoTxt}>{quest.obiettivo}</Text>
      </View>

      <View style={s.footer}>
        <View style={s.premioGroup}>
          <View style={s.premioMini}>
            <Ionicons name="sparkles" size={norm(10)} color={GOLD} />
            <Text style={s.premioVal}>{quest.premio_exp} XP</Text>
          </View>
          <View style={s.premioMini}>
            <Text style={s.coinIcon}>Ag</Text>
            <Text style={s.premioVal}>{quest.premio_oro}</Text>
          </View>
        </View>

        <TouchableOpacity style={s.btnInizio} onPress={onStart}>
          <Text style={s.btnInizioTxt}>ACCETTA</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function Missioni() {
  const { personaggio } = useAuth();
  const [tabQ, setTabQ] = useState<TabQ>("attive");

  function startQuest(q: Quest) {
    Alert.alert(
      `⚔️ MISSIONE AVVIATA`,
      `${q.titolo}\n\nObiettivo: ${q.obiettivo}`,
      [{ text: "AL LAVORO" }]
    );
  }

  return (
    <View style={s.container}>
      {/* Header coerente con Shop/Borsa */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>📜 Missioni</Text>
          {personaggio && (
            <Text style={s.headerSub}>{personaggio.nome_razza.toUpperCase()} · LV.{personaggio.livello}</Text>
          )}
        </View>
        <Ionicons name="document-text" size={norm(20)} color={GOLD} />
      </View>

      {/* Tab bar RPG Style */}
      <View style={s.tabBar}>
        {(["attive", "completate"] as TabQ[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[s.tabBtn, tabQ === t && s.tabActive]}
            onPress={() => setTabQ(t)}
          >
            <Text style={[s.tabTxt, tabQ === t && s.tabTxtActive]}>
              {t === "attive" ? "DISPONIBILI" : "ARCHIVIO"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {tabQ === "attive" ? (
          QUESTS.map((q) => (
            <QuestCard key={q.id} quest={q} onStart={() => startQuest(q)} />
          ))
        ) : (
          <View style={s.emptyBox}>
            <Ionicons name="archive-outline" size={norm(48)} color="#1A1A1A" />
            <Text style={s.emptyTxt}>Cronologia vuota</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: BG },
  header:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(16), backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: BORDER },
  headerTitle: { color: GOLD, fontSize: norm(16), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: DIM, fontSize: norm(10), fontWeight: "700", marginTop: 2 },

  tabBar:      { flexDirection: "row", backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  tabBtn:      { flex: 1, paddingVertical: norm(14), alignItems: "center" },
  tabActive:   { borderBottomWidth: 2, borderBottomColor: GOLD },
  tabTxt:      { color: DIM, fontSize: norm(11), fontWeight: "800", letterSpacing: 0.5 },
  tabTxtActive:{ color: GOLD },

  content:     { padding: norm(16), gap: norm(12), paddingBottom: norm(100) },

  card:        { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: norm(16), gap: norm(12) },
  cardHeader:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tipoBadge:   { paddingHorizontal: norm(8), paddingVertical: norm(3), borderRadius: 4, borderWidth: 1 },
  tipoTxt:     { fontSize: norm(9), fontWeight: "900", letterSpacing: 1 },
  cooldownBox: { flexDirection: "row", alignItems: "center", gap: 4 },
  cooldown:    { color: DIM, fontSize: norm(10), fontWeight: "700" },

  cardTitle:   { color: GOLD, fontSize: norm(14), fontWeight: "900", letterSpacing: 0.5 },
  cardDesc:    { color: "#aaa", fontSize: norm(11), lineHeight: norm(16), fontWeight: "500" },

  obiettivoBox: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#000", borderRadius: 6, padding: norm(10), borderWidth: 1, borderColor: "#1A1A1A" },
  obiettivoTxt: { color: "#888", fontSize: norm(10), fontWeight: "700", flex: 1 },

  footer:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: norm(4) },
  premioGroup: { flexDirection: "row", gap: norm(8) },
  premioMini:  { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#000", paddingHorizontal: norm(8), paddingVertical: norm(5), borderRadius: 4, borderWidth: 1, borderColor: "#1A1A1A" },
  coinIcon:    { color: GOLD, fontSize: norm(9), fontWeight: "900" },
  premioVal:   { color: TEXT, fontSize: norm(10), fontWeight: "800" },

  btnInizio:   { backgroundColor: GOLD, paddingHorizontal: norm(16), paddingVertical: norm(8), borderRadius: 4 },
  btnInizioTxt:{ color: "#000", fontSize: norm(10), fontWeight: "900", letterSpacing: 0.5 },

  emptyBox:    { alignItems: "center", justifyContent: "center", paddingVertical: norm(80), gap: 12 },
  emptyTxt:    { color: DIM, fontSize: norm(13), fontWeight: "700" },
});