import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, PixelRatio, Modal,
} from "react-native";
import type { DimensionValue } from "react-native";
import Svg, { Polygon, Line, Text as SvgText } from "react-native-svg";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR, EquipSlots } from "@/lib/data/items";
import { getRazzaById } from "@/lib/data/razze";
import { Ionicons } from "@expo/vector-icons";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG    = "#0A0A0A";
const PANEL = "#111111";
const GOLD  = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT  = "#F5F5F5";
const DIM   = "#666";
const ROSSO = "#E74C3C";
const BLU   = "#3498DB";
const GIALLO = "#F1C40F";
const VERDE = "#27AE60";

type SubTab = "stats" | "equip" | "abilita" | "zaino";

function perc(v: number, max: number): DimensionValue {
  if (max <= 0) return "0%";
  return `${Math.round(Math.max(0, Math.min(1, v / max)) * 100)}%`;
}

const SLOT_LABELS: Array<{ key: keyof EquipSlots; label: string; icon: string }> = [
  { key: "Elmo",     label: "Elmo",    icon: "🪖" },
  { key: "Corazza",  label: "Corazza", icon: "🛡️" },
  { key: "Arma_Dx",  label: "Arma Dx", icon: "🗡️" },
  { key: "Arma_Sx",  label: "Arma Sx", icon: "🔱" },
  { key: "Guanti",   label: "Guanti",  icon: "🧤" },
  { key: "Gambali",  label: "Gambali", icon: "🦵" },
  { key: "Stivali",  label: "Stivali", icon: "👢" },
  { key: "Anello",   label: "Anello",  icon: "💍" },
  { key: "Collana",  label: "Collana", icon: "📿" },
];

function RadarChart({ values }: { values: Record<string, number> }) {
  const labels = Object.keys(values);
  const cx = 90; const cy = 90; const r = 60;
  const n = labels.length;
  const pts = labels.map((_, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    const v = Math.min((values[labels[i]] ?? 0) / 10, 1);
    return { x: cx + r * v * Math.cos(angle), y: cy + r * v * Math.sin(angle), lx: cx + (r + 18) * Math.cos(angle), ly: cy + (r + 18) * Math.sin(angle), label: labels[i] };
  });
  const polygon = pts.map((p) => `${p.x},${p.y}`).join(" ");
  return (
    <Svg width={180} height={180} viewBox="0 0 180 180">
      <Polygon points={pts.map((_, i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`; }).join(" ")} fill="none" stroke={GOLD + "20"} strokeWidth="1" />
      <Polygon points={polygon} fill={GOLD + "25"} stroke={GOLD} strokeWidth="1.5" />
      {pts.map((p, i) => <SvgText key={i} x={p.lx} y={p.ly + 3} fill={GOLD} fontSize="9" fontWeight="800" textAnchor="middle">{p.label}</SvgText>)}
    </Svg>
  );
}

export default function Eroe() {
  const { personaggio, aggiornaStat } = useAuth();
  const [tab, setTab] = useState<SubTab>("stats");
  const [slotSel, setSlotSel] = useState<keyof EquipSlots | null>(null);

  if (!personaggio) return null;

  const p = personaggio;
  const razza = getRazzaById(p.id_razza);
  const fameOre = Math.max(0, Math.round(p.contatore_fame / 3600));
  const famePct = Math.min(p.contatore_fame / 259200, 1);

  const tabs: { id: SubTab; label: string; icon: any }[] = [
    { id: "stats",   label: "Stats", icon: "analytics" },
    { id: "equip",   label: "Equip", icon: "shield" },
    { id: "abilita", label: "Abilità", icon: "flash" },
    { id: "zaino",   label: "Zaino", icon: "briefcase" },
  ];

  return (
    <View style={s.container}>
      {/* Header Profilo Coerente con Home */}
      <View style={s.profileHeader}>
        <View style={s.avatar}><Text style={{ fontSize: norm(24) }}>🧙</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={s.nomeEroe}>{p.nome}</Text>
          <Text style={s.razzaTxt}>{p.nome_razza} · Livello {p.livello}</Text>
        </View>
        <View style={s.oroBox}>
          <Text style={s.oroTxt}>🪙 {p.argento} Ag</Text>
        </View>
      </View>

      {/* Tab Bar Coerente */}
      <View style={s.tabBar}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[s.tabBtn, tab === t.id && s.tabBtnActive]}
            onPress={() => setTab(t.id)}
          >
            <Ionicons name={t.icon} size={norm(16)} color={tab === t.id ? GOLD : DIM} />
            <Text style={[s.tabBtnTxt, tab === t.id && s.tabBtnTxtActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>

        {tab === "stats" && (
          <View style={{ gap: norm(20) }}>
            <View style={s.chartContainer}>
               <RadarChart values={{ FOR: p.for, INT: p.int, VEL: p.vel, RES: p.res, LUK: p.luk }} />
            </View>

            <View style={s.statsGrid}>
              {[
                { k: "FOR", v: p.for, c: ROSSO },
                { k: "INT", v: p.int, c: BLU },
                { k: "VEL", v: p.vel, c: VERDE },
                { k: "RES", v: p.res, c: "#95A5A6" },
                { k: "LUK", v: p.luk, c: GIALLO },
              ].map((stat) => (
                <View key={stat.k} style={s.statBlock}>
                  <Text style={[s.statVal, { color: stat.c }]}>{stat.v}</Text>
                  <Text style={s.statLabel}>{stat.k}</Text>
                </View>
              ))}
            </View>

            {/* Barre Vitali - Stesso stile delle progress bar della Home */}
            <View style={s.vitalBox}>
              {[
                { l: "HP", v: p.hp, max: p.hp_max, c: ROSSO },
                { l: "MANA", v: p.mana, max: p.mana_max, c: BLU },
                { l: "VIGORE", v: p.vigore, max: p.vigore_max, c: GIALLO },
                { l: "FAME", v: famePct, max: 1, c: famePct > 0.3 ? VERDE : ROSSO, val: `${fameOre}h` },
              ].map((b) => (
                <View key={b.l} style={s.barContainer}>
                  <View style={s.barHeader}>
                    <Text style={[s.barLabel, { color: b.c }]}>{b.l}</Text>
                    <Text style={[s.barNum, { color: b.c }]}>{b.val ?? `${Math.round(b.v)}/${b.max}`}</Text>
                  </View>
                  <View style={s.barTrack}>
                    <View style={[s.barFill, { width: perc(b.v, b.max), backgroundColor: b.c }]} />
                  </View>
                </View>
              ))}

              {/* EXP Bar dedicata */}
              <View style={[s.barContainer, { marginTop: norm(6) }]}>
                <View style={s.barHeader}>
                  <Text style={[s.barLabel, { color: GOLD }]}>ESPERIENZA</Text>
                  <Text style={[s.barNum, { color: GOLD }]}>{p.exp}/{p.livello * 100}</Text>
                </View>
                <View style={s.barTrack}>
                  <View style={[s.barFill, { width: perc(p.exp, p.livello * 100), backgroundColor: GOLD }]} />
                </View>
              </View>
            </View>
          </View>
        )}

        {tab === "equip" && (
          <View style={s.equipGrid}>
            {SLOT_LABELS.map((sl) => {
              const itemId = p.equip[sl.key];
              const item = itemId ? ITEMS.find((i) => i.id === itemId) : null;
              return (
                <TouchableOpacity
                  key={sl.key}
                  style={[s.slotCard, item && { borderColor: RARITA_COLOR[item.rarita] }]}
                  onPress={() => item && setSlotSel(sl.key)}
                >
                  <Text style={s.slotIcon}>{item ? item.emoji : sl.icon}</Text>
                  <Text style={s.slotLabel} numberOfLines={1}>{item ? item.nome : sl.label}</Text>
                  {item && <View style={[s.raritaDot, { backgroundColor: RARITA_COLOR[item.rarita] }]} />}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {tab === "abilita" && (
          <View style={{ gap: norm(12) }}>
            {(razza?.abilita ?? p.abilita).map((ab, i) => (
              <View key={i} style={s.cardBase}>
                <View style={s.cardHeader}>
                  <Text style={s.cardTitle}>✦ {ab}</Text>
                  <Text style={s.cardTag}>Lv.{(i + 1) * 5}</Text>
                </View>
                <Text style={s.cardDesc}>Abilità razziale passiva. Si potenzia con l'avanzare del livello del personaggio.</Text>
              </View>
            ))}
          </View>
        )}

        {tab === "zaino" && (
          <View style={s.zainoGrid}>
            {p.inventario.length === 0 ? (
               <View style={s.emptyBox}><Text style={s.emptyTxt}>Zaino vuoto</Text></View>
            ) : (
              p.inventario.map((slot, idx) => {
                const item = ITEMS.find((i) => i.id === slot.id_item);
                if (!item) return null;
                return (
                  <View key={idx} style={[s.zainoCard, { borderColor: RARITA_COLOR[item.rarita] }]}>
                    <Text style={s.zainoEmoji}>{item.emoji}</Text>
                    <Text style={s.zainoNome} numberOfLines={1}>{item.nome}</Text>
                    <View style={s.qtaBadge}><Text style={s.qtaTxt}>x{slot.quantita}</Text></View>
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: BG },
  profileHeader: { flexDirection: "row", alignItems: "center", backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: BORDER, padding: norm(16), gap: norm(12) },
  avatar:        { width: norm(44), height: norm(44), borderRadius: 22, backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: BORDER },
  nomeEroe:      { color: GOLD, fontSize: norm(16), fontWeight: "800", letterSpacing: 0.5 },
  razzaTxt:      { color: DIM, fontSize: norm(12), marginTop: 2 },
  oroBox:        { backgroundColor: GOLD + "10", paddingHorizontal: norm(10), paddingVertical: norm(4), borderRadius: 6, borderWidth: 1, borderColor: GOLD + "30" },
  oroTxt:        { color: GOLD, fontWeight: "800", fontSize: norm(12) },

  tabBar:        { flexDirection: "row", backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  tabBtn:        { flex: 1, paddingVertical: norm(12), alignItems: "center", gap: 4 },
  tabBtnActive:  { borderBottomWidth: 2, borderBottomColor: GOLD },
  tabBtnTxt:     { color: DIM, fontSize: norm(10), fontWeight: "700", textTransform: "uppercase" },
  tabBtnTxtActive: { color: GOLD },

  scroll:        { flex: 1 },
  scrollContent: { padding: norm(16), paddingBottom: norm(40) },

  chartContainer: { alignItems: "center", paddingVertical: norm(10) },
  statsGrid:     { flexDirection: "row", justifyContent: "space-between", marginBottom: norm(10) },
  statBlock:     { alignItems: "center", width: "18%" },
  statVal:       { fontSize: norm(20), fontWeight: "900" },
  statLabel:     { color: DIM, fontSize: norm(9), fontWeight: "700", marginTop: 2 },

  vitalBox:      { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: norm(16), gap: norm(12) },
  barContainer:  { gap: norm(6) },
  barHeader:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  barLabel:      { fontSize: norm(10), fontWeight: "800", letterSpacing: 1 },
  barNum:        { fontSize: norm(10), fontWeight: "700" },
  barTrack:      { height: norm(6), backgroundColor: "#000", borderRadius: 3, overflow: "hidden", borderWidth: 1, borderColor: "#1A1A1A" },
  barFill:       { height: "100%", borderRadius: 3 },

  equipGrid:     { flexDirection: "row", flexWrap: "wrap", gap: norm(10) },
  slotCard:      { width: "31%", backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, borderColor: "#1A1A1A", padding: norm(12), alignItems: "center", gap: norm(6) },
  slotIcon:      { fontSize: norm(22) },
  slotLabel:     { color: DIM, fontSize: norm(10), fontWeight: "600" },
  raritaDot:     { position: "absolute", top: 8, right: 8, width: 6, height: 6, borderRadius: 3 },

  cardBase:      { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: norm(16), gap: 6 },
  cardHeader:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle:     { color: GOLD, fontSize: norm(14), fontWeight: "800" },
  cardTag:       { color: DIM, fontSize: norm(10), fontWeight: "700" },
  cardDesc:      { color: "#888", fontSize: norm(12), lineHeight: norm(18) },

  zainoGrid:     { flexDirection: "row", flexWrap: "wrap", gap: norm(10) },
  zainoCard:     { width: "31%", backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, padding: norm(12), alignItems: "center", gap: norm(6) },
  zainoEmoji:    { fontSize: norm(24) },
  zainoNome:     { color: TEXT, fontSize: norm(10), fontWeight: "600", textAlign: "center" },
  qtaBadge:      { backgroundColor: "#000", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  qtaTxt:        { color: GOLD, fontSize: norm(10), fontWeight: "800" },

  emptyBox:      { flex: 1, alignItems: "center", padding: 40 },
  emptyTxt:      { color: DIM, fontSize: norm(14) },
});