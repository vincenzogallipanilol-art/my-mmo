import React, { useState, memo } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, PixelRatio, Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { QUESTS, TIPO_BADGE } from "@/lib/data/quest";
import type { Quest } from "@/lib/data/quest";

const { width: W } = Dimensions.get("window");
// Normalizza le dimensioni in base alla larghezza dello schermo
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

// Palette dark fantasy — identica a Home
const BG      = "#050508";
const GOLD    = "#C9A84C";
const GOLD_LT = "#E8C97A";
const BORDER  = "rgba(201,168,76,0.18)";
const BORDER2 = "rgba(201,168,76,0.08)";
const TEXT    = "#EDE8DC";
const DIM     = "#4A4540";
const DIM2    = "#6B6560";
const PANEL   = "#0A0A0E";

type TabQ = "attive" | "completate";

// Card singola missione
const QuestCard = memo(function QuestCard({
  quest,
  onStart,
  accettata,
}: {
  quest: Quest;
  onStart: () => void;
  accettata: boolean;
}) {
  // Colore badge in base al tipo di missione
  const badgeColor = TIPO_BADGE[quest.tipo];

  return (
    <View style={[s.card, accettata && s.cardAccettata]}>
      {/* Riga superiore: badge tipo e cooldown */}
      <View style={s.cardHeader}>
        <View style={[s.tipoBadge, { borderColor: badgeColor }]}>
          <Text style={[s.tipoTxt, { color: badgeColor }]}>{quest.tipo.toUpperCase()}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: norm(8) }}>
          {accettata && (
            <View style={s.accettataBadge}>
              <Ionicons name="checkmark-circle" size={norm(10)} color={GOLD} />
              <Text style={s.accettataTxt}>ATTIVA</Text>
            </View>
          )}
          {quest.cooldown !== "0" && (
            <View style={s.cooldownBox}>
              <Ionicons name="time-outline" size={norm(10)} color={DIM2} />
              <Text style={s.cooldown}>{quest.cooldown}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Titolo e descrizione missione */}
      <Text style={s.cardTitle}>{quest.titolo}</Text>
      <Text style={s.cardDesc}>{quest.descrizione}</Text>

      {/* Obiettivo missione */}
      <View style={s.obiettivoBox}>
        <Ionicons name="map-outline" size={norm(12)} color={GOLD} />
        <Text style={s.obiettivoTxt}>{quest.obiettivo}</Text>
      </View>

      {/* Footer: premi e pulsante accetta */}
      <View style={s.footer}>
        <View style={s.premioGroup}>
          <View style={s.premioMini}>
            <Ionicons name="star" size={norm(10)} color={GOLD} />
            <Text style={s.premioVal}>{quest.premio_exp} XP</Text>
          </View>
          <View style={s.premioMini}>
            <Text style={s.premioVal}>{quest.premio_oro} Au</Text>
          </View>
        </View>
        {/* Pulsante accetta — disabilitato se missione già attiva */}
        <TouchableOpacity
          style={[s.btnAccetta, accettata && s.btnAccettaDisabled]}
          onPress={onStart}
          disabled={accettata}
        >
          <Text style={[s.btnAccettaTxt, accettata && s.btnAccettaTxtDisabled]}>
            {accettata ? "ATTIVA" : "ACCETTA"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default function Missioni() {
  const { personaggio, aggiornaStat } = useAuth();
  const [tabQ, setTabQ] = useState<TabQ>("attive");

  if (!personaggio) return null;

  // Salva la quest in personaggio.quest_attive su Firestore
  async function startQuest(q: Quest) {
    const giàAttiva = personaggio.quest_attive?.includes(q.id);
    if (giàAttiva) {
      Alert.alert("Missione già accettata", `"${q.titolo}" è già nella tua lista missioni attive.`);
      return;
    }
    Alert.alert(
      `⚔️ Accetta missione`,
      `"${q.titolo}"\n\nVuoi aggiungere questa missione alla tua lista?`,
      [
        { text: "Annulla", style: "cancel" },
        {
          text: "ACCETTA",
          onPress: async () => {
            const nuoveQuestAttive = [...(personaggio.quest_attive ?? []), q.id];
            await aggiornaStat({ quest_attive: nuoveQuestAttive });
          },
        },
      ]
    );
  }

  const questeAttive      = QUESTS;
  const questeCompletate: Quest[] = [];
  const listaVisibile     = tabQ === "attive" ? questeAttive : questeCompletate;

  return (
    <View style={s.container}>

      {/* Header — titolo e contatori senza box separato */}
      <View style={s.header}>
        <Text style={s.headerTitle}>📜 Missioni</Text>
        <Text style={s.headerSub}>{questeAttive.length} attive · {questeCompletate.length} completate</Text>
      </View>

      {/* Tab attive / completate */}
      <View style={s.tabRow}>
        {(["attive", "completate"] as TabQ[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[s.tabBtn, tabQ === t && s.tabBtnActive]}
            onPress={() => setTabQ(t)}
          >
            <Text style={[s.tabLabel, tabQ === t && s.tabLabelActive]}>
              {t.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Lista missioni */}
      <ScrollView contentContainerStyle={s.lista} showsVerticalScrollIndicator={false}>
        {listaVisibile.length === 0 ? (
          <View style={s.emptyBox}>
            <Ionicons name="checkmark-done-circle-outline" size={norm(48)} color={DIM} />
            <Text style={s.emptyTxt}>
              {tabQ === "attive" ? "Nessuna missione disponibile" : "Nessuna missione completata"}
            </Text>
          </View>
        ) : (
          listaVisibile.map((q) => (
            <QuestCard
              key={q.id}
              quest={q}
              accettata={personaggio.quest_attive?.includes(q.id) ?? false}
              onStart={() => startQuest(q)}
            />
          ))
        )}
      </ScrollView>

    </View>
  );
}

const s = StyleSheet.create({

  // Contenitore radice
  container: { flex: 1, backgroundColor: BG },

  // Header — nessun pannello separato, sfondo trasparente
  header:      { paddingHorizontal: norm(16), paddingTop: norm(14), paddingBottom: norm(10) },
  headerTitle: { color: GOLD_LT, fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: DIM2, fontSize: norm(11), marginTop: norm(2) },

  // Tab selezione
  tabRow:          { flexDirection: "row", paddingHorizontal: norm(16), gap: norm(8), marginBottom: norm(10) },
  tabBtn:          { flex: 1, paddingVertical: norm(8), borderRadius: norm(8), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", alignItems: "center", backgroundColor: "rgba(255,255,255,0.02)" },
  tabBtnActive:    { borderColor: BORDER, backgroundColor: GOLD + "12" },
  tabLabel:        { color: DIM2, fontSize: norm(10), fontWeight: "800", letterSpacing: 1 },
  tabLabelActive:  { color: GOLD_LT },

  // Lista scroll
  lista: { paddingHorizontal: norm(12), paddingBottom: norm(40), gap: norm(10) },

  // Card missione — bordo oro sottile, sfondo pannello scuro
  card:       { backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: norm(8) },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },

  // Badge tipo missione
  tipoBadge: { paddingHorizontal: norm(8), paddingVertical: norm(3), borderRadius: norm(6), borderWidth: 1 },
  tipoTxt:   { fontSize: norm(9), fontWeight: "800", letterSpacing: 0.5 },

  // Cooldown
  cooldownBox: { flexDirection: "row", alignItems: "center", gap: norm(4) },
  cooldown:    { color: DIM2, fontSize: norm(9) },

  // Testi card
  cardTitle: { color: TEXT, fontSize: norm(14), fontWeight: "800" },
  cardDesc:  { color: DIM2, fontSize: norm(12), lineHeight: norm(18) },

  // Box obiettivo
  obiettivoBox: { flexDirection: "row", alignItems: "center", gap: norm(6), backgroundColor: "rgba(0,0,0,0.4)", padding: norm(8), borderRadius: norm(6), borderWidth: 1, borderColor: BORDER2 },
  obiettivoTxt: { color: GOLD, fontSize: norm(11), flex: 1 },

  // Footer card
  footer:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: norm(4) },
  premioGroup: { flexDirection: "row", gap: norm(10) },
  premioMini:  { flexDirection: "row", alignItems: "center", gap: norm(4) },
  premioVal:   { color: GOLD_LT, fontSize: norm(11), fontWeight: "700" },

  // Pulsante accetta — coerente con btnPrimario di Home
  btnAccetta:         { backgroundColor: GOLD + "18", paddingHorizontal: norm(16), paddingVertical: norm(8), borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "55" },
  btnAccettaTxt:      { color: GOLD_LT, fontSize: norm(11), fontWeight: "900", letterSpacing: 0.5 },
  btnAccettaDisabled: { backgroundColor: "transparent", borderColor: "rgba(255,255,255,0.08)" },
  btnAccettaTxtDisabled: { color: DIM },

  // Card accettata — bordo oro più visibile
  cardAccettata: { borderColor: GOLD + "44" },

  // Badge "ATTIVA"
  accettataBadge: { flexDirection: "row", alignItems: "center", gap: norm(3) },
  accettataTxt:   { color: GOLD, fontSize: norm(8), fontWeight: "800", letterSpacing: 0.5 },

  // Stato vuoto
  emptyBox: { alignItems: "center", justifyContent: "center", paddingVertical: norm(60), gap: norm(10) },
  emptyTxt: { color: DIM2, fontSize: norm(13), fontWeight: "700" },
});