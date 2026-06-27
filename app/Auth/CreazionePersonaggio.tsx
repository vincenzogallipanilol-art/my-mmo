import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Platform, ActivityIndicator, Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RAZZE, Razza, fetchRazzeFromFirestore } from "@/lib/data/razze";
import { nuovoPersonaggioBase } from "@/lib/firestore";
import { useAuth } from "@/contexts/AuthContext";

const BG = "#0A0A0A";
const GOLD = "#D4AF37";
const PANEL = "#111111";
const BORDER = "rgba(212,175,55,0.3)";
const TEXT = "#F5F5F5";
const DIM = "#888";
const CONFIRM_GREEN = "#2ECC71"; // Verde per la conferma

const STAT_COLORS: Record<string, string> = {
  for: "#E74C3C", int: "#3498DB", vel: "#2ECC71", cos: "#95A5A6", luk: "#F1C40F",
};

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.min(value / 10, 1);
  return (
    <View style={s.statRow}>
      <Text style={s.statLabel}>{label}</Text>
      <View style={s.statTrack}>
        <View style={[s.statFill, { width: `${pct * 100}%` as `${number}%`, backgroundColor: color }]} />
      </View>
      <Text style={s.statVal}>{value}</Text>
    </View>
  );
}

// Props aggiornate per gestire la conferma
function RazzaCard({ 
  razza, 
  selected, 
  onSelect, 
  onConfirm 
}: { 
  razza: Razza; 
  selected: boolean; 
  onSelect: () => void;
  onConfirm: () => void;
}) {
  return (
    <View style={[s.card, selected && s.cardSelected]}>
      <Text style={s.cardTitle}>{razza.nome}</Text>
      <View style={s.statsGrid}>
        <StatBar label="FOR" value={razza.for} color={STAT_COLORS.for} />
        <StatBar label="INT" value={razza.int} color={STAT_COLORS.int} />
        <StatBar label="VEL" value={razza.vel} color={STAT_COLORS.vel} />
        <StatBar label="COS" value={razza.cos} color={STAT_COLORS.cos} />
        <StatBar label="LUK" value={razza.luk} color={STAT_COLORS.luk} />
      </View>
      <View style={s.cardMeta}>
        <View style={s.row}>
          <Text style={s.metaLabel}>❤️ HP</Text><Text style={s.metaVal}>{razza.hp}</Text>
          <Text style={s.metaLabel}>  ⚡ VIG</Text><Text style={s.metaVal}>{razza.vigore}</Text>
          <Text style={s.metaLabel}>  💧 MANA</Text><Text style={s.metaVal}>{razza.mana}</Text>
        </View>
        <Text style={s.abilitaText}>✨ {razza.abilita.join(" · ")}</Text>
        <Text style={s.bonusText}>▲ {razza.bonus}</Text>
        <Text style={s.malusText}>▼ {razza.malus}</Text>
      </View>

      {/* Pulsante Dinamico */}
      <TouchableOpacity 
        style={[s.btn, selected ? s.btnConfirm : null]} 
        onPress={selected ? onConfirm : onSelect}
      >
        <Text style={s.btnText}>{selected ? "CONFERMA" : "Scegli questa Razza"}</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function CreazionePersonaggio() {
  const { slot } = useLocalSearchParams<{ slot?: string }>();
  const insets = useSafeAreaInsets();
  const { creaPersonaggio, utente } = useAuth();

  const [step, setStep] = useState<"razza" | "nome">("razza");
  const [razzaScelta, setRazzaScelta] = useState<Razza | null>(null);
  const [nome, setNome] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [razzeLoaded, setRazzeLoaded] = useState(RAZZE.length > 0);

  // Carica le razze da Firestore (no-op se già caricate)
  useEffect(() => {
    if (razzeLoaded) return;
    fetchRazzeFromFirestore().then(() => setRazzeLoaded(true));
  }, []);

  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  function validaNome(t: string) {
    return /^[A-Za-zÀ-ÿ0-9 ]{2,20}$/.test(t.trim());
  }

  async function handleCrea() {
    if (!utente || !razzaScelta || !validaNome(nome)) return;
    setSalvando(true);
    try {
      const pg = nuovoPersonaggioBase(utente.uid, nome.trim(), razzaScelta);
      await creaPersonaggio(pg);
      router.replace("/menu-principale/Home");
    } catch (e: unknown) {
      Alert.alert("Errore", e instanceof Error ? e.message : "Errore creazione personaggio.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <View style={[s.container, { paddingTop: topPad }]}>
      {step === "razza" ? (
        <>
          <View style={s.header}>
            <Text style={s.title}>Scegli la tua Razza</Text>
            <Text style={s.subtitle}>
              {slot ? `Slot ${slot} — ` : ""}La razza determina le tue statistiche base
            </Text>
          </View>
          <ScrollView style={s.scroll} contentContainerStyle={{ paddingBottom: botPad + 24 }}>
            {!razzeLoaded ? (
              <View style={{ alignItems: "center", marginTop: 60 }}>
                <ActivityIndicator size="large" color={GOLD} />
                <Text style={{ color: DIM, marginTop: 12, fontSize: 13 }}>Caricamento razze…</Text>
              </View>
            ) : RAZZE.filter(r => r.tipo === "Personaggio").map((r) => (
              <RazzaCard
                key={r.id}
                razza={r}
                selected={razzaScelta?.id === r.id}
                onSelect={() => setRazzaScelta(r)}
                onConfirm={() => setStep("nome")}
              />
            ))}
          </ScrollView>
        </>
      ) : (
        <View style={[s.nomeContainer, { paddingBottom: botPad + 24 }]}>
          <TouchableOpacity onPress={() => { setStep("razza"); setRazzaScelta(null); }} style={s.backBtn}>
            <Text style={s.backText}>← Cambia Razza</Text>
          </TouchableOpacity>
          <Text style={s.title}>Nome Personaggio</Text>
          <View style={s.razzaBadge}>
            <Text style={s.razzaBadgeText}>Razza: {razzaScelta?.nome}</Text>
          </View>
          <TextInput
            style={s.input}
            placeholder="Il tuo nome nell'avventura..."
            placeholderTextColor={DIM}
            value={nome}
            onChangeText={(t) => setNome(t.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, "").slice(0, 20))}
            maxLength={20}
            autoFocus
          />
          <Text style={s.hint}>{nome.length}/20 caratteri — solo lettere, numeri e spazi</Text>
          <TouchableOpacity
            style={[s.continueBtn, (!validaNome(nome) || salvando) && s.disabled]}
            onPress={handleCrea}
            disabled={!validaNome(nome) || salvando}
          >
            {salvando
              ? <ActivityIndicator color={BG} />
              : <Text style={s.continueBtnText}>⚔️ Inizia l'Avventura</Text>
            }
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container:       { flex: 1, backgroundColor: BG },
  header:          { paddingHorizontal: 20, paddingVertical: 16, alignItems: "center" },
  title:           { color: GOLD, fontSize: 24, fontWeight: "700", textAlign: "center" },
  subtitle:        { color: DIM, fontSize: 13, marginTop: 4, textAlign: "center" },
  scroll:          { flex: 1, paddingHorizontal: 16 },
  card:            { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, marginBottom: 16, padding: 16 },
  cardSelected:    { borderColor: GOLD, borderWidth: 2 },
  cardTitle:       { color: GOLD, fontSize: 20, fontWeight: "700", marginBottom: 12 },
  statsGrid:       { gap: 4, marginBottom: 12 },
  statRow:         { flexDirection: "row", alignItems: "center", gap: 8 },
  statLabel:       { color: DIM, fontSize: 11, fontWeight: "700", width: 28 },
  statTrack:       { flex: 1, height: 6, backgroundColor: "#222", borderRadius: 3, overflow: "hidden" },
  statFill:        { height: 6, borderRadius: 3 },
  statVal:         { color: TEXT, fontSize: 12, fontWeight: "600", width: 20, textAlign: "right" },
  cardMeta:        { gap: 4, marginBottom: 12 },
  row:             { flexDirection: "row", flexWrap: "wrap" },
  metaLabel:       { color: DIM, fontSize: 12 },
  metaVal:         { color: TEXT, fontSize: 12, fontWeight: "600" },
  abilitaText:     { color: "#A8D8A8", fontSize: 12, marginTop: 4 },
  bonusText:       { color: "#4ECDC4", fontSize: 12 },
  malusText:       { color: "#E74C3C", fontSize: 12 },

  // Stili pulsante card
  btn:             { backgroundColor: BORDER, borderRadius: 8, paddingVertical: 12, alignItems: "center" },
  btnConfirm:      { backgroundColor: CONFIRM_GREEN },
  btnText:         { color: TEXT, fontWeight: "800", fontSize: 14, letterSpacing: 1 },

  continueBtn:     { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 16, alignItems: "center", marginVertical: 16 },
  continueBtnText: { color: BG, fontSize: 16, fontWeight: "800" },
  disabled:        { opacity: 0.4 },
  nomeContainer:   { flex: 1, paddingHorizontal: 24, paddingTop: 24, gap: 16 },
  backBtn:         { alignSelf: "flex-start" },
  backText:        { color: GOLD, fontSize: 14 },
  razzaBadge:      { backgroundColor: PANEL, borderRadius: 8, padding: 12, borderWidth: 1, borderColor: BORDER, alignSelf: "flex-start" },
  razzaBadgeText:  { color: GOLD, fontWeight: "700" },
  input:           { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, color: TEXT, fontSize: 18, padding: 16 },
  hint:            { color: DIM, fontSize: 12 },
});