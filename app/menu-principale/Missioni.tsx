import React, { useState, memo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  PixelRatio,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { QUESTS, TIPO_BADGE } from "@/lib/data/quest";
import type { Quest } from "@/lib/data/quest";
import { C, tabStyles } from "@/src/theme";

const { width: W } = Dimensions.get("window");
// Normalizza dimensioni in base alla larghezza schermo (riferimento 375pt)
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

// Tipo per le due tab della schermata missioni
type TabQ = "attive" | "completate";

// Card singola quest — memoizzata per evitare re-render inutili al cambio tab
const QuestCard = memo(function QuestCard({
  quest,
  onStart,
}: {
  quest: Quest;
  onStart: () => void;
}) {
  // Colore badge in base al tipo di quest
  const badgeColor = TIPO_BADGE[quest.tipo];

  return (
    <View style={s.card}>
      {/* Header card: tipo quest e cooldown */}
      <View style={s.cardHeader}>
        <View style={[s.tipoBadge, { borderColor: badgeColor }]}>
          <Text style={[s.tipoTxt, { color: badgeColor }]}>
            {quest.tipo.toUpperCase()}
          </Text>
        </View>
        {quest.cooldown !== "0" && (
          <View style={s.cooldownBox}>
            <Ionicons name="time-outline" size={norm(10)} color={C.DIM} />
            <Text style={s.cooldown}>{quest.cooldown}</Text>
          </View>
        )}
      </View>

      {/* Titolo e descrizione */}
      <Text style={s.cardTitle}>{quest.nome}</Text>
      <Text style={s.cardDesc}>{quest.descrizione}</Text>

      {/* Obiettivo della quest */}
      <View style={s.obiettivoBox}>
        <Ionicons name="map-outline" size={norm(12)} color={C.GOLD} />
        <Text style={s.obiettivoTxt}>{quest.obiettivo}</Text>
      </View>

      {/* Footer: premi e pulsante accetta */}
      <View style={s.footer}>
        <View style={s.premioGroup}>
          <View style={s.premioMini}>
            <Ionicons name="star" size={norm(10)} color={C.GOLD} />
            <Text style={s.premioVal}>{quest.premio_exp} XP</Text>
          </View>
          <View style={s.premioMini}>
            <Text style={s.premioVal}>{quest.premio_oro} Au</Text>
          </View>
        </View>
        <TouchableOpacity style={s.btnInizio} onPress={onStart}>
          <Text style={s.btnInizioTxt}>ACCETTA</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default function Missioni() {
  const { personaggio } = useAuth();
  // Stato tab attiva: attive o completate
  const [tabQ, setTabQ] = useState<TabQ>("attive");

  if (!personaggio) return null;
  const p = personaggio;

  // Mostra un alert di conferma avvio missione
  function startQuest(q: Quest) {
    Alert.alert(
      `⚔️ MISSIONE AVVIATA`,
      `"${q.nome}" — ${q.obiettivo}`,
      [{ text: "OK" }]
    );
  }

  // Filtra le quest in base alla tab selezionata
  const questeAttive     = QUESTS.filter((q) => !q.completata);
  const questeCompletate = QUESTS.filter((q) => q.completata);
  const listaVisibile    = tabQ === "attive" ? questeAttive : questeCompletate;

  return (
    <View style={s.container}>
      {/* Header schermata */}
      <View style={s.header}>
        <Text style={s.headerTitle}>📜 Missioni</Text>
        <Text style={s.headerSub}>
          {questeAttive.length} attive · {questeCompletate.length} completate
        </Text>
      </View>

      {/* Riga tab Attive / Completate — usa tabStyles condivisi */}
      <View style={tabStyles.row}>
        {(["attive", "completate"] as TabQ[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[tabStyles.btn, tabQ === t && tabStyles.btnActive]}
            onPress={() => setTabQ(t)}
          >
            <Text style={[tabStyles.label, tabQ === t && tabStyles.labelActive]}>
              {t.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Lista quest */}
      <ScrollView
        contentContainerStyle={s.lista}
        showsVerticalScrollIndicator={false}
      >
        {listaVisibile.length === 0 ? (
          <View style={s.emptyBox}>
            <Ionicons name="checkmark-done-circle-outline" size={norm(48)} color={C.DIM} />
            <Text style={s.emptyTxt}>
              {tabQ === "attive" ? "Nessuna missione disponibile" : "Nessuna missione completata"}
            </Text>
          </View>
        ) : (
          listaVisibile.map((q) => (
            <QuestCard key={q.id} quest={q} onStart={() => startQuest(q)} />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  // Contenitore principale schermata
  container:   { flex: 1, backgroundColor: C.BG },
  // Header con titolo e contatore
  header:      { padding: norm(16), backgroundColor: C.PANEL, borderBottomWidth: 1, borderBottomColor: C.BORDER },
  headerTitle: { color: C.GOLD, fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: C.DIM, fontSize: norm(11), marginTop: 2 },
  // Lista scrollabile
  lista:       { padding: norm(12), paddingBottom: norm(40), gap: norm(10) },
  // Card singola quest
  card:        { backgroundColor: C.PANEL, borderRadius: 12, borderWidth: 1, borderColor: C.BORDER, padding: norm(14), gap: norm(8) },
  cardHeader:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tipoBadge:   { paddingHorizontal: norm(8), paddingVertical: norm(3), borderRadius: 6, borderWidth: 1 },
  tipoTxt:     { fontSize: norm(9), fontWeight: "800", letterSpacing: 0.5 },
  cooldownBox: { flexDirection: "row", alignItems: "center", gap: 4 },
  cooldown:    { color: C.DIM, fontSize: norm(9) },
  cardTitle:   { color: C.TEXT, fontSize: norm(14), fontWeight: "800" },
  cardDesc:    { color: C.DIM, fontSize: norm(12) },
  // Box obiettivo
  obiettivoBox: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#000", padding: norm(8), borderRadius: 6 },
  obiettivoTxt: { color: C.GOLD, fontSize: norm(11), flex: 1 },
  // Footer premi e pulsante
  footer:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: norm(4) },
  premioGroup: { flexDirection: "row", gap: norm(10) },
  premioMini:  { flexDirection: "row", alignItems: "center", gap: 4 },
  premioVal:   { color: C.GOLD, fontSize: norm(11), fontWeight: "700" },
  btnInizio:   { backgroundColor: C.GOLD, paddingHorizontal: norm(16), paddingVertical: norm(8), borderRadius: 8 },
  btnInizioTxt:{ color: "#000", fontSize: norm(11), fontWeight: "900", letterSpacing: 0.5 },
  // Stato vuoto
  emptyBox:    { alignItems: "center", justifyContent: "center", paddingVertical: norm(60), gap: norm(10) },
  emptyTxt:    { color: C.DIM, fontSize: norm(13), fontWeight: "700" },
});