// ============================================================
// FILE: app/SelezionePersonaggio.tsx
// MODIFICA: rimosso il pulsante "Elimina" dalle card personaggio
// Il resto rimane identico
// ============================================================

import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Platform, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";

const BG     = "#0D0D0D";
const GOLD   = "#D4AF37";
const PANEL  = "#111111";
const BORDER = "rgba(212,175,55,0.3)";
const TEXT   = "#F5F5F5";
const DIM    = "#666";

const MAX_SLOT = 3;

export default function SelezionePersonaggio() {
  const insets = useSafeAreaInsets();
  const top    = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;
  const bot    = Platform.OS === "web" ? 34 : insets.bottom;

  const { personaggi, setSlotAttivo, signOut } = useAuth();
  const [caricando, setCaricando] = useState<string | null>(null);

  async function seleziona(pgId: string) {
    setCaricando(pgId);
    try {
      await setSlotAttivo(pgId);
      router.replace("/menu-principale/Home");
    } finally {
      setCaricando(null);
    }
  }

  const slots = Array.from({ length: MAX_SLOT }, (_, i) => personaggi[i] ?? null);

  return (
    <View style={[s.container, { paddingTop: top, paddingBottom: bot }]}>
      <View style={s.header}>
        <Text style={s.title}>MYTHICA</Text>
        <Text style={s.sub}>Scegli il tuo Eroe</Text>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {slots.map((pg, idx) => {
          const slotNum = idx + 1;

          if (pg) {
            const loading = caricando === pg.id;
            return (
              <View key={pg.id} style={s.card}>
                <View style={s.cardHeader}>
                  <View style={s.slotBadge}>
                    <Text style={s.slotNum}>{slotNum}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.pgNome}>{pg.nome.toUpperCase()}</Text>
                    <Text style={s.pgRazza}>{pg.nome_razza}</Text>
                  </View>
                  <View style={s.lvBadge}>
                    <Text style={s.lvTxt}>Lv.{pg.livello}</Text>
                  </View>
                </View>

                <View style={s.statRow}>
                  <Text style={s.statTxt}>❤️ {pg.hp}/{pg.hp_max}</Text>
                  <Text style={s.statTxt}>⚡ {pg.vigore}/{pg.vigore_max}</Text>
                  <Text style={s.statTxt}>💧 {pg.mana}/{pg.mana_max}</Text>
                </View>

                {/* SOLO tasto Gioca — Elimina rimosso */}
                <TouchableOpacity
                  style={[s.btnGioca, loading && { opacity: 0.6 }]}
                  onPress={() => seleziona(pg.id)}
                  disabled={loading || caricando !== null}
                >
                  {loading
                    ? <ActivityIndicator color="#000" size="small" />
                    : <Text style={s.btnGiocaTxt}>▶ Gioca</Text>
                  }
                </TouchableOpacity>
              </View>
            );
          }

          return (
            <TouchableOpacity
              key={`vuoto-${slotNum}`}
              style={s.cardVuota}
              onPress={() => router.push({ pathname: "/CreazionePersonaggio", params: { slot: slotNum } })}
              disabled={caricando !== null}
            >
              <Text style={s.plusIcon}>+</Text>
              <Text style={s.creaText}>Slot {slotNum} — Crea Nuovo</Text>
              <Text style={s.creaSub}>Inizia una nuova avventura</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity style={s.btnEsci} onPress={signOut}>
        <Text style={s.btnEsciTxt}>Disconnetti</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: BG },
  header:      { alignItems: "center", paddingVertical: 24, borderBottomWidth: 1, borderBottomColor: "rgba(212,175,55,0.15)" },
  title:       { color: GOLD, fontSize: 32, fontWeight: "300", letterSpacing: 8 },
  sub:         { color: DIM, fontSize: 13, letterSpacing: 2, marginTop: 4 },
  scroll:      { padding: 20, gap: 16, paddingBottom: 80 },

  card:        { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1.5, borderColor: BORDER, padding: 18, gap: 12 },
  cardHeader:  { flexDirection: "row", alignItems: "center", gap: 12 },
  slotBadge:   { width: 32, height: 32, borderRadius: 16, backgroundColor: GOLD + "20", borderWidth: 1, borderColor: GOLD + "50", alignItems: "center", justifyContent: "center" },
  slotNum:     { color: GOLD, fontSize: 13, fontWeight: "700" },
  pgNome:      { color: GOLD, fontSize: 16, fontWeight: "700", letterSpacing: 1 },
  pgRazza:     { color: DIM, fontSize: 11, marginTop: 2 },
  lvBadge:     { backgroundColor: GOLD + "20", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: GOLD + "40" },
  lvTxt:       { color: GOLD, fontSize: 12, fontWeight: "700" },
  statRow:     { flexDirection: "row", gap: 14 },
  statTxt:     { color: "#aaa", fontSize: 12 },

  btnGioca:    { backgroundColor: GOLD, borderRadius: 8, paddingVertical: 14, alignItems: "center" },
  btnGiocaTxt: { color: "#000", fontWeight: "800", fontSize: 14 },

  cardVuota:   { backgroundColor: "#0D0D0D", borderRadius: 12, borderWidth: 1.5, borderColor: "rgba(212,175,55,0.15)", borderStyle: "dashed", padding: 32, alignItems: "center", gap: 8 },
  plusIcon:    { color: GOLD + "60", fontSize: 40, fontWeight: "200" },
  creaText:    { color: GOLD + "80", fontSize: 15, fontWeight: "600", letterSpacing: 1 },
  creaSub:     { color: DIM, fontSize: 11 },

  btnEsci:     { alignItems: "center", paddingVertical: 16, marginBottom: 4 },
  btnEsciTxt:  { color: "#333", fontSize: 12, letterSpacing: 1 },
});
