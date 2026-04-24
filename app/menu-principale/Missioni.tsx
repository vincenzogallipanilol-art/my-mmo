import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, PixelRatio, Alert,
} from "react-native";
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
        <View style={[s.tipoBadge, { backgroundColor: badgeColor + "25" }]}>
          <Text style={[s.tipoTxt, { color: badgeColor }]}>{quest.tipo}</Text>
        </View>
        {quest.cooldown !== "0" && (
          <Text style={s.cooldown}>⏱ Cooldown: {quest.cooldown}</Text>
        )}
      </View>
      <Text style={s.cardTitle}>{quest.titolo}</Text>
      <Text style={s.cardDesc}>{quest.descrizione}</Text>
      <View style={s.obiettivo}>
        <Text style={s.obiettivoIcon}>📍</Text>
        <Text style={s.obiettivoTxt}>{quest.obiettivo}</Text>
      </View>
      <View style={s.premi}>
        <View style={s.premioBox}>
          <Text style={s.premioIcon}>🪙</Text>
          <Text style={s.premioVal}>{quest.premio_oro}</Text>
        </View>
        <View style={s.premioBox}>
          <Text style={s.premioIcon}>⭐</Text>
          <Text style={s.premioVal}>{quest.premio_exp} EXP</Text>
        </View>
        <TouchableOpacity style={s.btnInizio} onPress={onStart}>
          <Text style={s.btnInizioTxt}>Inizia</Text>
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
      `⚔️ ${q.titolo}`,
      `Missione avviata!\n\n${q.obiettivo}\n\nRicompensa: ${q.premio_oro} 🪙 + ${q.premio_exp} EXP`,
      [{ text: "OK" }]
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>📜 Missioni</Text>
        {personaggio && (
          <Text style={s.headerSub}>Lv.{personaggio.livello} • {personaggio.nome_razza}</Text>
        )}
      </View>

      <View style={s.tabBar}>
        {(["attive", "completate"] as TabQ[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[s.tabBtn, tabQ === t && s.tabActive]}
            onPress={() => setTabQ(t)}
          >
            <Text style={[s.tabTxt, tabQ === t && s.tabTxtActive]}>
              {t === "attive" ? "Attive" : "Completate"}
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
            <Text style={s.emptyIcon}>📜</Text>
            <Text style={s.emptyTxt}>Nessuna missione completata.</Text>
            <Text style={s.emptyHint}>Completa le missioni attive per vederle qui!</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:  { flex: 1, backgroundColor: BG },
  header:     { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(14), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  headerTitle:{ color: GOLD, fontSize: norm(16), fontWeight: "700" },
  headerSub:  { color: DIM, fontSize: norm(11) },
  tabBar:     { flexDirection: "row", backgroundColor: "#0D0D0D", borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  tabBtn:     { flex: 1, paddingVertical: norm(12), alignItems: "center" },
  tabActive:  { borderBottomWidth: 2, borderBottomColor: GOLD },
  tabTxt:     { color: DIM, fontSize: norm(13), fontWeight: "600" },
  tabTxtActive: { color: GOLD },
  content:    { padding: norm(14), gap: norm(12), paddingBottom: norm(80) },
  card:       { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: norm(16), gap: norm(10) },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tipoBadge:  { paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: 6 },
  tipoTxt:    { fontSize: norm(10), fontWeight: "700", letterSpacing: 1 },
  cooldown:   { color: DIM, fontSize: norm(10) },
  cardTitle:  { color: GOLD, fontSize: norm(15), fontWeight: "700" },
  cardDesc:   { color: "#999", fontSize: norm(12), lineHeight: norm(18) },
  obiettivo:  { flexDirection: "row", alignItems: "flex-start", gap: 6, backgroundColor: "#1A1A1A", borderRadius: 8, padding: norm(10) },
  obiettivoIcon: { fontSize: 12 },
  obiettivoTxt:  { color: "#aaa", fontSize: norm(11), flex: 1 },
  premi:      { flexDirection: "row", alignItems: "center", gap: norm(8) },
  premioBox:  { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#1A1A1A", paddingHorizontal: norm(8), paddingVertical: norm(5), borderRadius: 6 },
  premioIcon: { fontSize: norm(11) },
  premioVal:  { color: TEXT, fontSize: norm(11), fontWeight: "600" },
  btnInizio:  { marginLeft: "auto", backgroundColor: GOLD, paddingHorizontal: norm(14), paddingVertical: norm(8), borderRadius: 8 },
  btnInizioTxt: { color: "#000", fontSize: norm(12), fontWeight: "800" },
  emptyBox:   { alignItems: "center", gap: 12, paddingVertical: 60 },
  emptyIcon:  { fontSize: 64 },
  emptyTxt:   { color: DIM, fontSize: norm(14) },
  emptyHint:  { color: "#333", fontSize: norm(12) },
});
