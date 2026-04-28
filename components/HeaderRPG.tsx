import React, { useState } from "react";
import {
  View, Text, StyleSheet, Dimensions, PixelRatio, Platform,
  TouchableOpacity, Modal,
} from "react-native";
import type { DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD   = "#D4AF37";
const BG     = "#0D0D0D";
const HP_C   = "#E74C3C";
const VIG_C  = "#F39C12";
const MANA_C = "#3498DB";
const DIAM   = "#5DADE2";
const ORO    = "#D4AF37";
const ARG    = "#BDC3C7";
const ROSSO  = "#E74C3C";

function perc(value: number, max: number): DimensionValue {
  if (max <= 0) return "0%";
  return `${Math.round(Math.max(0, Math.min(1, value / max)) * 100)}%`;
}

function StatBarRow({ label, value, max, color, icon }: { label: string; value: number; max: number; color: string; icon?: string }) {
  return (
    <View style={s.statBarWrapper}>
      <View style={s.barContainer}>
        {icon && <Ionicons name={icon as any} size={norm(10)} color={color} style={{ marginRight: 8 }} />}
        <View style={s.barTrack}>
          <View style={[s.barFill, { width: perc(value, max), backgroundColor: color }]} />
        </View>
      </View>
      <Text style={[s.statValueText, { color }]}>{value}/{max}</Text>
    </View>
  );
}

function ValutaChip({ emoji, value, color }: { emoji: string; value: number; color: string }) {
  return (
    <View style={[s.chip, { borderColor: "rgba(255,255,255,0.1)" }]}>
      <Text style={s.chipEmoji}>{emoji}</Text>
      <Text style={[s.chipVal, { color }]}>{value}</Text>
    </View>
  );
}

export default function HeaderRPG() {
  const insets = useSafeAreaInsets();
  const { personaggio, signOut, eliminaSlot } = useAuth();
  const topPad = Platform.OS === "web" ? Math.max(insets.top, 20) : insets.top;

  const [showSettings, setShowSettings] = useState(false);
  const [showElimina, setShowElimina]   = useState(false);
  const [eliminando, setEliminando]     = useState(false);

  if (!personaggio) return null;

  const p = personaggio;
  const expMax = p.livello * 100;

  async function confermaElimina() {
    if (!p || eliminando) return;
    setEliminando(true);
    try {
      await eliminaSlot(p.id);
      router.replace("/SelezionePersonaggio");
    } catch {
      setEliminando(false);
    }
  }

  return (
    <View style={[s.container, { paddingTop: topPad + norm(25) }]}>

      {/* ── Riga 1 ── */}
      <View style={s.row1}>
        <TouchableOpacity style={s.gearBtn} onPress={() => setShowSettings(true)}>
          <Ionicons name="settings-outline" size={norm(23)} color="#FFF" />
        </TouchableOpacity>
        <View style={s.lvCenter}>
          <Text style={s.lvText}>Livello {p.livello}</Text>
        </View>
        <View style={s.egoBox}>
          <Text style={s.egoLabel}>EGO</Text>
          <Text style={s.egoNome}>{p.nome}</Text>
        </View>
      </View>

      {/* ── Barra EXP ── */}
      <View style={s.expTrack}>
        <View style={[s.expFill, { width: perc(p.exp, expMax) }]} />
      </View>

      {/* ── Stat + Valute ── */}
      <View style={s.row3}>
        <View style={s.barsCol}>
          <StatBarRow value={p.hp}           max={p.hp_max}           color={HP_C}   icon="heart" label="HP" />
          <StatBarRow value={p.vigore}        max={p.vigore_max}       color={VIG_C}  icon="flash" label="VIG" />
          <StatBarRow value={p.mana ?? 0}     max={p.mana_max ?? 100}  color={MANA_C} icon="water" label="MANA" />
        </View>
        <View style={s.valute}>
          <ValutaChip emoji="💎" value={p.diamanti} color={DIAM} />
          <ValutaChip emoji="🟡" value={p.oro}      color={ORO} />
          <ValutaChip emoji="⚪" value={p.argento}  color={ARG} />
        </View>
      </View>

      {/* ══ Modal Impostazioni ══ */}
      <Modal visible={showSettings} transparent animationType="fade" onRequestClose={() => setShowSettings(false)}>
        <TouchableOpacity style={sm.overlay} activeOpacity={1} onPress={() => setShowSettings(false)}>
          <View style={sm.menu}>
            <Text style={sm.title}>⚙️ Impostazioni</Text>

            <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); router.push("/SelezionePersonaggio"); }}>
              <Ionicons name="people-outline" size={norm(18)} color={GOLD} />
              <Text style={sm.rowTxt}>Cambia Personaggio</Text>
            </TouchableOpacity>

            <View style={sm.sep} />

            <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); setShowElimina(true); }}>
              <Ionicons name="skull-outline" size={norm(18)} color={ROSSO} />
              <Text style={[sm.rowTxt, { color: ROSSO }]}>Elimina Personaggio</Text>
            </TouchableOpacity>

            <View style={sm.sep} />

            <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); signOut(); }}>
              <Ionicons name="log-out-outline" size={norm(18)} color="#888" />
              <Text style={[sm.rowTxt, { color: "#888" }]}>Esci dal Gioco</Text>
            </TouchableOpacity>

            <TouchableOpacity style={sm.closeBtn} onPress={() => setShowSettings(false)}>
              <Text style={sm.closeTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ══ Modal Conferma Eliminazione ══ */}
      <Modal visible={showElimina} transparent animationType="fade" onRequestClose={() => setShowElimina(false)}>
        <View style={se.overlay}>
          <View style={se.box}>
            <Text style={se.icon}>⚠️</Text>
            <Text style={se.title}>Sei sicuro?</Text>
            <Text style={se.body}>
              L'eliminazione del personaggio sarà definitiva e irreversibile.{"\n\n"}
              Perderai tutti i tuoi progressi con questo personaggio.
            </Text>
            <View style={se.btns}>
              <TouchableOpacity style={se.btnAnnulla} onPress={() => setShowElimina(false)}>
                <Text style={se.btnAnnullaTxt}>Annulla</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[se.btnConferma, eliminando && { opacity: 0.5 }]}
                onPress={confermaElimina}
                disabled={eliminando}
              >
                <Text style={se.btnConfermaTxt}>{eliminando ? "Eliminando…" : "Conferma"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const s = StyleSheet.create({
  container:      { backgroundColor: BG, paddingHorizontal: norm(16), paddingBottom: norm(12), borderBottomWidth: 1, borderBottomColor: "rgba(212,175,55,0.15)" },
  row1:           { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: norm(10) },
  gearBtn:        { width: norm(80) },
  lvCenter:       { flex: 1, alignItems: "center" },
  lvText:         { color: GOLD, fontSize: norm(16), fontWeight: "700", textTransform: "uppercase" },
  egoBox:         { width: norm(80), alignItems: "flex-end" },
  egoLabel:       { color: GOLD, fontSize: norm(15), fontWeight: "800" },
  egoNome:        { color: "#FFF", fontSize: norm(12), fontWeight: "400" },
  expTrack:       { height: norm(4), backgroundColor: "#333", borderRadius: 2, marginBottom: norm(15) },
  expFill:        { height: "100%", backgroundColor: GOLD },
  row3:           { flexDirection: "row", justifyContent: "space-between" },
  barsCol:        { flex: 1, marginRight: norm(20), gap: norm(10) },
  statBarWrapper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  barContainer:   { flexDirection: "row", alignItems: "center", flex: 1, marginRight: 8 },
  barTrack:       { flex: 1, height: norm(8), backgroundColor: "#222", borderRadius: 4, overflow: "hidden" },
  barFill:        { height: "100%" },
  statValueText:  { fontSize: norm(13), fontWeight: "600", width: norm(50), textAlign: "right" },
  valute:         { gap: norm(4) },
  chip:           { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.05)", paddingHorizontal: norm(8), paddingVertical: norm(3), borderRadius: 4, borderWidth: 1, minWidth: norm(65), justifyContent: "space-between" },
  chipEmoji:      { fontSize: norm(11) },
  chipVal:        { fontSize: norm(11), fontWeight: "700", marginLeft: 4 },
});

const sm = StyleSheet.create({
  overlay:  { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-start", alignItems: "flex-start", paddingTop: 80, paddingLeft: 16 },
  menu:     { backgroundColor: "#1A1A1A", borderRadius: 12, borderWidth: 1, borderColor: "rgba(212,175,55,0.3)", padding: norm(16), minWidth: 220, gap: norm(4) },
  title:    { color: GOLD, fontSize: norm(14), fontWeight: "700", marginBottom: norm(8) },
  row:      { flexDirection: "row", alignItems: "center", gap: norm(10), paddingVertical: norm(12) },
  rowTxt:   { color: "#F0F0F0", fontSize: norm(14), fontWeight: "600" },
  sep:      { height: 1, backgroundColor: "#2A2A2A", marginVertical: norm(2) },
  closeBtn: { marginTop: norm(8), backgroundColor: "#222", borderRadius: 8, padding: norm(10), alignItems: "center" },
  closeTxt: { color: "#666", fontSize: norm(12) },
});

const se = StyleSheet.create({
  overlay:      { flex: 1, backgroundColor: "rgba(0,0,0,0.92)", justifyContent: "center", alignItems: "center", padding: 24 },
  box:          { backgroundColor: "#111", borderRadius: 16, borderWidth: 1, borderColor: "#E74C3C55", padding: norm(24), width: "100%", alignItems: "center" },
  icon:         { fontSize: 40, marginBottom: norm(12) },
  title:        { color: "#E74C3C", fontSize: norm(20), fontWeight: "900", marginBottom: norm(12), textAlign: "center" },
  body:         { color: "#D0D0D0", fontSize: norm(13), textAlign: "center", lineHeight: 22, marginBottom: norm(24) },
  btns:         { flexDirection: "row", gap: norm(12), width: "100%" },
  btnAnnulla:   { flex: 1, backgroundColor: "#222", borderRadius: 10, paddingVertical: norm(14), alignItems: "center", borderWidth: 1, borderColor: "#333" },
  btnAnnullaTxt:{ color: "#F0F0F0", fontSize: norm(14), fontWeight: "700" },
  btnConferma:  { flex: 1, backgroundColor: "#E74C3C", borderRadius: 10, paddingVertical: norm(14), alignItems: "center" },
  btnConfermaTxt:{ color: "#FFF", fontSize: norm(14), fontWeight: "900" },
});
