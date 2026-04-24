import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, PixelRatio, Modal,
} from "react-native";
import type { DimensionValue } from "react-native";
import Svg, { Polygon, Line, Text as SvgText } from "react-native-svg";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR, EquipSlots, SLOT_MAP } from "@/lib/data/items";
import { getRazzaById } from "@/lib/data/razze";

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
    return { x: cx + r * v * Math.cos(angle), y: cy + r * v * Math.sin(angle), lx: cx + (r + 14) * Math.cos(angle), ly: cy + (r + 14) * Math.sin(angle), label: labels[i] };
  });
  const polygon = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const grid = pts.map((p) => `${cx + r * 0.6 * Math.cos(Math.atan2(p.y - cy, p.x - cx))},${cy + r * 0.6 * Math.sin(Math.atan2(p.y - cy, p.x - cx))}`).join(" ");
  return (
    <Svg width={180} height={180} viewBox="0 0 180 180">
      <Polygon points={pts.map((_, i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`; }).join(" ")} fill="none" stroke={GOLD + "30"} strokeWidth="1" />
      <Polygon points={grid} fill="none" stroke={GOLD + "15"} strokeWidth="1" />
      {pts.map((p, i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return <Line key={i} x1={cx} y1={cy} x2={cx + r * Math.cos(a)} y2={cy + r * Math.sin(a)} stroke={GOLD + "20"} strokeWidth="1" />; })}
      <Polygon points={polygon} fill={GOLD + "30"} stroke={GOLD} strokeWidth="1.5" />
      {pts.map((p, i) => <SvgText key={i} x={p.lx} y={p.ly + 3} fill={GOLD} fontSize="8" fontWeight="bold" textAnchor="middle">{p.label}</SvgText>)}
    </Svg>
  );
}

export default function Eroe() {
  const { personaggio, aggiornaStat } = useAuth();
  const [tab, setTab] = useState<SubTab>("stats");
  const [slotSel, setSlotSel] = useState<keyof EquipSlots | null>(null);

  if (!personaggio) {
    return <View style={s.centered}><Text style={s.vuoto}>Nessun personaggio trovato.</Text></View>;
  }

  const p = personaggio;
  const razza = getRazzaById(p.id_razza);
  const fameOre = Math.max(0, Math.round(p.contatore_fame / 3600));
  const famePct = Math.min(p.contatore_fame / 259200, 1);

  async function rimuoviEquip(slotKey: keyof EquipSlots) {
    if (!p.equip[slotKey]) return;
    const newEquip = { ...p.equip, [slotKey]: null };
    await aggiornaStat({ equip: newEquip });
    setSlotSel(null);
  }

  const tabs: { id: SubTab; label: string }[] = [
    { id: "stats",  label: "📊 Stats" },
    { id: "equip",  label: "⚔️ Equip" },
    { id: "abilita",label: "✨ Abilità" },
    { id: "zaino",  label: "👜 Zaino" },
  ];

  return (
    <View style={s.container}>
      {/* Header profilo */}
      <View style={s.profileHeader}>
        <View style={s.avatar}><Text style={{ fontSize: norm(28) }}>🧙</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={s.nomeEroe}>{p.nome}</Text>
          <Text style={s.razzaTxt}>{p.nome_razza} · Lv.{p.livello}</Text>
          <Text style={s.fazione}>⚑ Fazione: Nessuna</Text>
        </View>
        <View style={s.oroBox}>
          <Text style={s.oroTxt}>🪙 {p.oro}</Text>
        </View>
      </View>

      {/* Sub-tabs */}
      <View style={s.tabBar}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[s.tabBtn, tab === t.id && s.tabBtnActive]}
            onPress={() => setTab(t.id)}
          >
            <Text style={[s.tabBtnTxt, tab === t.id && s.tabBtnTxtActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        {/* STATS */}
        {tab === "stats" && (
          <View style={{ alignItems: "center", gap: norm(16) }}>
            <RadarChart values={{ FOR: p.for, INT: p.int, VEL: p.vel, RES: p.res, LUK: p.luk }} />
            <View style={s.statsGrid}>
              {[
                { k: "FOR", v: p.for,    c: ROSSO  },
                { k: "INT", v: p.int,    c: BLU    },
                { k: "VEL", v: p.vel,    c: VERDE  },
                { k: "RES", v: p.res,    c: "#95A5A6" },
                { k: "LUK", v: p.luk,    c: GIALLO },
              ].map((stat) => (
                <View key={stat.k} style={s.statBlock}>
                  <Text style={[s.statVal, { color: stat.c }]}>{stat.v}</Text>
                  <Text style={s.statLabel}>{stat.k}</Text>
                </View>
              ))}
            </View>
            <View style={s.vitalBox}>
              {[
                { l: "HP",     v: p.hp,     max: p.hp_max,     c: ROSSO  },
                { l: "Mana",   v: p.mana,   max: p.mana_max,   c: BLU    },
                { l: "Vigore", v: p.vigore, max: p.vigore_max, c: GIALLO },
              ].map((b) => (
                <View key={b.l} style={s.barRow}>
                  <Text style={[s.barLabel, { color: b.c }]}>{b.l}</Text>
                  <View style={s.barTrack}>
                    <View style={[s.barFill, { width: perc(b.v, b.max), backgroundColor: b.c }]} />
                  </View>
                  <Text style={[s.barNum, { color: b.c }]}>{Math.round(b.v)}/{b.max}</Text>
                </View>
              ))}
              <View style={s.barRow}>
                <Text style={[s.barLabel, { color: famePct > 0.3 ? VERDE : ROSSO }]}>Fame</Text>
                <View style={s.barTrack}>
                  <View style={[s.barFill, { width: perc(famePct, 1), backgroundColor: famePct > 0.3 ? VERDE : ROSSO }]} />
                </View>
                <Text style={[s.barNum, { color: famePct > 0.3 ? VERDE : ROSSO }]}>{fameOre}h</Text>
              </View>
              <View style={s.barRow}>
                <Text style={s.barLabel}>Carico</Text>
                <Text style={s.barNum}>{p.inventario.length * 1}/{p.carico_max}</Text>
              </View>
              <View style={s.expRow}>
                <Text style={[s.barLabel, { color: GOLD }]}>EXP Lv.{p.livello}</Text>
                <View style={s.barTrack}>
                  <View style={[s.barFill, { width: perc(p.exp, p.livello * 100), backgroundColor: GOLD }]} />
                </View>
                <Text style={[s.barNum, { color: GOLD }]}>{p.exp}/{p.livello * 100}</Text>
              </View>
            </View>
          </View>
        )}

        {/* EQUIP */}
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
                  <Text style={s.slotLabel} numberOfLines={1}>
                    {item ? item.nome : sl.label}
                  </Text>
                  {item && (
                    <View style={[s.raritaDot, { backgroundColor: RARITA_COLOR[item.rarita] }]} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* ABILITÀ */}
        {tab === "abilita" && (
          <View style={{ gap: norm(10) }}>
            {(razza?.abilita ?? p.abilita).map((ab, i) => (
              <View key={i} style={s.abilitaCard}>
                <View style={s.abilitaHeader}>
                  <Text style={s.abilitaNum}>✦{i + 1}</Text>
                  <Text style={s.abilitaNome}>{ab}</Text>
                  <Text style={s.abilitaLvl}>Lv.{(i + 1) * 5}</Text>
                </View>
                <Text style={s.abilitaDesc}>
                  Abilità razziale passiva. Si potenzia con l'avanzare del livello.
                </Text>
              </View>
            ))}
            {razza && (
              <View style={s.infoCard}>
                <Text style={s.infoLabel}>▲ Bonus Razza</Text>
                <Text style={s.infoTxt}>{razza.bonus}</Text>
                <Text style={[s.infoLabel, { color: ROSSO, marginTop: 8 }]}>▼ Malus Razza</Text>
                <Text style={s.infoTxt}>{razza.malus}</Text>
              </View>
            )}
          </View>
        )}

        {/* ZAINO */}
        {tab === "zaino" && (
          <View>
            {p.inventario.length === 0 ? (
              <View style={s.emptyBox}>
                <Text style={s.emptyIcon}>🎒</Text>
                <Text style={s.emptyTxt}>L'inventario è vuoto.</Text>
              </View>
            ) : (
              <View style={s.zainoGrid}>
                {p.inventario.map((slot, idx) => {
                  const item = ITEMS.find((i) => i.id === slot.id_item);
                  if (!item) return null;
                  return (
                    <View key={idx} style={[s.zainoCard, { borderColor: RARITA_COLOR[item.rarita] }]}>
                      <Text style={s.zainoEmoji}>{item.emoji}</Text>
                      <Text style={s.zainoNome} numberOfLines={2}>{item.nome}</Text>
                      <Text style={s.zainoQta}>×{slot.quantita}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Modal rimuovi equip */}
      <Modal visible={!!slotSel} transparent animationType="fade" onRequestClose={() => setSlotSel(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {slotSel && (() => {
              const itemId = p.equip[slotSel];
              const item = itemId ? ITEMS.find((i) => i.id === itemId) : null;
              return (
                <>
                  <Text style={s.modalTitle}>{item?.emoji} {item?.nome}</Text>
                  <Text style={s.modalSub}>{item?.effetto}</Text>
                  <TouchableOpacity style={s.btnRimuovi} onPress={() => rimuoviEquip(slotSel)}>
                    <Text style={s.btnRimuoviTxt}>Rimuovi dall'equip</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.closeBtn} onPress={() => setSlotSel(null)}>
                    <Text style={s.closeBtnTxt}>Chiudi</Text>
                  </TouchableOpacity>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: BG },
  centered:      { flex: 1, backgroundColor: BG, alignItems: "center", justifyContent: "center" },
  vuoto:         { color: DIM, fontSize: norm(14) },
  profileHeader: { flexDirection: "row", alignItems: "center", backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: BORDER, padding: norm(14), gap: norm(10) },
  avatar:        { width: norm(48), height: norm(48), borderRadius: norm(24), backgroundColor: GOLD + "20", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: GOLD + "40" },
  nomeEroe:      { color: GOLD, fontSize: norm(16), fontWeight: "700" },
  razzaTxt:      { color: "#aaa", fontSize: norm(11), marginTop: 1 },
  fazione:       { color: DIM, fontSize: norm(10), marginTop: 1 },
  oroBox:        { backgroundColor: GOLD + "15", paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: 8, borderWidth: 1, borderColor: GOLD + "40" },
  oroTxt:        { color: GOLD, fontWeight: "700", fontSize: norm(12) },
  tabBar:        { flexDirection: "row", backgroundColor: "#0D0D0D", borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  tabBtn:        { flex: 1, paddingVertical: norm(10), alignItems: "center" },
  tabBtnActive:  { borderBottomWidth: 2, borderBottomColor: GOLD },
  tabBtnTxt:     { color: DIM, fontSize: norm(10), fontWeight: "600" },
  tabBtnTxtActive: { color: GOLD },
  scroll:        { flex: 1 },
  scrollContent: { padding: norm(14), paddingBottom: norm(80) },
  statsGrid:     { flexDirection: "row", justifyContent: "space-around", width: "100%" },
  statBlock:     { alignItems: "center", minWidth: norm(48) },
  statVal:       { fontSize: norm(22), fontWeight: "800" },
  statLabel:     { color: DIM, fontSize: norm(10), letterSpacing: 1 },
  vitalBox:      { width: "100%", gap: norm(8), backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, borderColor: BORDER, padding: norm(14) },
  barRow:        { flexDirection: "row", alignItems: "center", gap: norm(8) },
  expRow:        { flexDirection: "row", alignItems: "center", gap: norm(8), marginTop: 4 },
  barLabel:      { color: DIM, fontSize: norm(10), fontWeight: "700", width: norm(48) },
  barTrack:      { flex: 1, height: norm(6), backgroundColor: "#1A1A1A", borderRadius: 3, overflow: "hidden" },
  barFill:       { height: "100%", borderRadius: 3 },
  barNum:        { fontSize: norm(10), fontWeight: "600", width: norm(50), textAlign: "right" },
  equipGrid:     { flexDirection: "row", flexWrap: "wrap", gap: norm(8) },
  slotCard:      { width: "30%", backgroundColor: PANEL, borderRadius: 8, borderWidth: 1, borderColor: "#222", padding: norm(10), alignItems: "center", gap: 4 },
  slotIcon:      { fontSize: norm(20) },
  slotLabel:     { color: "#888", fontSize: norm(9), textAlign: "center" },
  raritaDot:     { width: 6, height: 6, borderRadius: 3 },
  abilitaCard:   { backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: 6 },
  abilitaHeader: { flexDirection: "row", alignItems: "center", gap: norm(8) },
  abilitaNum:    { color: GOLD, fontSize: norm(14), fontWeight: "800" },
  abilitaNome:   { color: TEXT, fontSize: norm(14), fontWeight: "700", flex: 1 },
  abilitaLvl:    { color: DIM, fontSize: norm(10) },
  abilitaDesc:   { color: "#777", fontSize: norm(11), lineHeight: norm(16) },
  infoCard:      { backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, borderColor: BORDER, padding: norm(14) },
  infoLabel:     { color: "#4ECDC4", fontSize: norm(10), fontWeight: "700", letterSpacing: 1, marginBottom: 4 },
  infoTxt:       { color: "#aaa", fontSize: norm(12) },
  emptyBox:      { alignItems: "center", gap: 12, paddingVertical: 40 },
  emptyIcon:     { fontSize: 48 },
  emptyTxt:      { color: DIM, fontSize: norm(13) },
  zainoGrid:     { flexDirection: "row", flexWrap: "wrap", gap: norm(8) },
  zainoCard:     { width: "30%", backgroundColor: PANEL, borderRadius: 8, borderWidth: 1, padding: norm(10), alignItems: "center", gap: 4 },
  zainoEmoji:    { fontSize: norm(22) },
  zainoNome:     { color: TEXT, fontSize: norm(9), textAlign: "center" },
  zainoQta:      { color: GOLD, fontSize: norm(10), fontWeight: "700" },
  overlay:       { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "center", padding: norm(20) },
  modal:         { backgroundColor: "#111", borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: norm(20), gap: norm(10) },
  modalTitle:    { color: GOLD, fontSize: norm(16), fontWeight: "700", textAlign: "center" },
  modalSub:      { color: DIM, fontSize: norm(12), textAlign: "center" },
  btnRimuovi:    { backgroundColor: ROSSO + "20", borderRadius: 8, borderWidth: 1, borderColor: ROSSO + "50", padding: norm(12), alignItems: "center" },
  btnRimuoviTxt: { color: ROSSO, fontWeight: "700", fontSize: norm(13) },
  closeBtn:      { backgroundColor: "#1A1A1A", borderRadius: 8, padding: norm(12), alignItems: "center" },
  closeBtnTxt:   { color: DIM, fontSize: norm(13) },
});
