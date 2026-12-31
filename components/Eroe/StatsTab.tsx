import React from "react";
import {
  View,
  Text,
  StyleSheet,
} from "react-native";
import type { DimensionValue } from "react-native";
import Svg, { Polygon, Text as SvgText } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import type { Personaggio } from "@/lib/personaggi";
import { LIVELLO_ELEMENTO, getElementoById, getMaestria, MAESTRIA_COLORE, type SlotElemento } from "@/lib/data/elementi";
import { getElementoNascita } from "@/lib/data/razze";
import { CLASSI, getBonusClasse, leggiBonusClasse } from "@/lib/data/classi";
import type { EquipSlots } from "@/lib/data/items";
import { ITEMS } from "@/lib/data/items";
import { calcolaBonusEquip, calcolaLimiteMassimoStat } from "@/components/Condivisi/Formulario";
import { bonusPozioni } from "@/lib/logic/pozioni";
import { norm, useOrizzontale } from "@/src/schermo";


const BG     = "#0A0A0A";
const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#666";
const ROSSO  = "#E74C3C";
const BLU    = "#3498DB";
const GIALLO = "#F1C40F";
const VERDE  = "#27AE60";

function perc(v: number, max: number): DimensionValue {
  if (max <= 0) return "0%";
  return `${Math.round(Math.max(0, Math.min(1, v / max)) * 100)}%`;
}


function RadarChart({ values, livello }: { values: Record<string, number>; livello: number }) {
  const labels = Object.keys(values);
  const cx = 95, cy = 95, r = 65, n = labels.length;
  const limiteMassimo = calcolaLimiteMassimoStat(livello);

  const pts = labels.map((_, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    const v = Math.min((values[labels[i]] ?? 0) / limiteMassimo, 1);
    return {
      x: cx + r * v * Math.cos(angle),
      y: cy + r * v * Math.sin(angle),
      lx: cx + (r + 20) * Math.cos(angle),
      ly: cy + (r + 20) * Math.sin(angle),
      label: labels[i],
    };
  });

  const polygon = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const outer = pts.map((_, i) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(" ");

  return (
    <Svg width={190} height={190} viewBox="0 0 190 190">
      <Polygon points={outer} fill="none" stroke={GOLD + "20"} strokeWidth="1" />
      <Polygon
        points={pts.map((_, i) => {
          const a = (2 * Math.PI * i) / n - Math.PI / 2;
          return `${cx + r * 0.5 * Math.cos(a)},${cy + r * 0.5 * Math.sin(a)}`;
        }).join(" ")}
        fill="none" stroke={GOLD + "12"} strokeWidth="1"
      />
      <Polygon points={polygon} fill={GOLD + "28"} stroke={GOLD} strokeWidth="1.5" />
      {pts.map((p, i) => (
        <SvgText key={i} x={p.lx} y={p.ly + 3} fill={GOLD} fontSize="9" fontWeight="800" textAnchor="middle">
          {p.label}
        </SvgText>
      ))}
    </Svg>
  );
}

// Riquadro dell'elemento con cui nasce la razza, legato al segno zodiacale
function ElementoNascitaCard({ idRazza }: { idRazza: string }) {
  const el = getElementoNascita(idRazza);
  if (!el) return null;
  return (
    <View style={[es.slot, { borderColor: el.colore }]}>
      <Text style={es.slotLvl}>Nascita</Text>
      <View style={es.slotInner}>
        <Text style={es.slotEmoji}>{el.emoji}</Text>
        <Text style={[es.slotNome, { color: el.colore }]}>{el.nome}</Text>
        {el.segno ? <Text style={es.slotSegno}>{el.segno}</Text> : null}
      </View>
    </View>
  );
}

// Riquadro dell'elemento magico: quello scelto oppure quando si sblocca
function ElementoSlotCard({ slot, livello }: { slot: SlotElemento | undefined; livello: number }) {
  if (!slot) {
    const pronto = livello >= LIVELLO_ELEMENTO;
    return (
      <View style={es.emptySlot}>
        <Text style={es.emptyLvl}>Magia</Text>
        <View style={es.emptyInner}>
          <Text style={es.emptyIcon}>{pronto ? "✨" : "🔒"}</Text>
          <Text style={es.emptyTxt}>{pronto ? "Sceglilo nella scheda Elementi" : `Si sceglie al livello ${LIVELLO_ELEMENTO}`}</Text>
        </View>
      </View>
    );
  }
  const el = getElementoById(slot.elemento_id);
  if (!el) return null;
  const maestria = getMaestria(slot.livello);
  return (
    <View style={[es.slot, { borderColor: el.colore }]}>
      <Text style={es.slotLvl}>Lv {slot.livello}</Text>
      <View style={es.slotInner}>
        <Text style={es.slotEmoji}>{el.emoji}</Text>
        <Text style={[es.slotNome, { color: el.colore }]}>{el.nome}</Text>
        <Text style={[es.slotMaestria, { color: MAESTRIA_COLORE[maestria] }]}>{maestria}</Text>
      </View>
    </View>
  );
}

interface StatsTabProps {
  personaggio: Personaggio;
}

// Statistiche dell'eroe: una colonna in verticale, due in orizzontale
export default function StatsTab({ personaggio: p }: StatsTabProps) {
  const orizzontale = useOrizzontale();
  const equip  = calcolaBonusEquip(p.equip);
  const classe = getBonusClasse(p.archetipo);
  const nomeClasse = CLASSI.find((c) => c.id === p.archetipo && c.bonus);
  const pozioni = bonusPozioni(p);
  // Somma equipaggiamento, classe e pozioni attive: stessi totali usati in battaglia
  const bonus = {
    ...equip,
    for: equip.for + classe.for + pozioni.for, int: equip.int + classe.int, vel: equip.vel + classe.vel,
    cos: equip.cos + classe.cos + pozioni.cos, luk: equip.luk + classe.luk,
  };

  const forTot = (p.for ?? 0) + bonus.for;
  const intTot = (p.int ?? 0) + bonus.int;
  const velTot = (p.vel ?? 0) + bonus.vel;
  const cosTot = (p.cos ?? 0) + bonus.cos;
  const lukTot = (p.luk ?? 0) + bonus.luk;

  const npcUccisi: number   = p.npc_uccisi   ?? 0;
  const mortiTotali: number = p.morti         ?? 0;
  const torneiVinti: number = p.tornei_vinti  ?? 0;

  return (
    <View style={[{ gap: norm(16) }, orizzontale && { flexDirection: "row" }]}>
      <View style={[st.colonna, orizzontale && { flex: 1 }]}>
      <View style={st.topRow}>
        <View style={st.elementiCol}>
          <Text style={s.sectionLabel}>ELEMENTI</Text>
          <ElementoNascitaCard idRazza={p.id_razza} />
          <ElementoSlotCard slot={p.elementi?.[0]} livello={p.livello} />
          {p.elementi?.[1] ? <ElementoSlotCard slot={p.elementi[1]} livello={p.livello} /> : null}
        </View>
        <View style={st.chartCol}>
          <RadarChart
            values={{ FOR: forTot, INT: intTot, VEL: velTot, COS: cosTot, LUK: lukTot }}
            livello={p.livello}
          />
        </View>
      </View>

      <View style={s.statsGrid}>
        {[
          { k: "FOR", base: p.for, bonus: bonus.for, c: ROSSO      },
          { k: "INT", base: p.int, bonus: bonus.int, c: BLU        },
          { k: "VEL", base: p.vel, bonus: bonus.vel, c: VERDE      },
          { k: "COS", base: p.cos ?? 0, bonus: bonus.cos, c: "#95A5A6"  },
          { k: "LUK", base: p.luk ?? 0, bonus: bonus.luk, c: GIALLO     },
        ].map((stat) => (
          <View key={stat.k} style={s.statBlock}>
            <Text style={[s.statVal, { color: stat.c }]}>{stat.base + stat.bonus}</Text>
            {stat.bonus > 0 && <Text style={s.statBonus}>+{stat.bonus}</Text>}
            <Text style={s.statLabel}>{stat.k}</Text>
          </View>
        ))}
      </View>
      {nomeClasse ? <Text style={s.notaClasse}>Bonus {nomeClasse.nome}: {leggiBonusClasse(nomeClasse)}, già compreso</Text> : null}

      </View>

      <View style={[st.colonna, orizzontale && { flex: 1 }]}>
      <View style={s.vitalBox}>
        <Text style={s.sectionLabel}>INDICATORI VITALI</Text>
        {[
          { l: "HP",     v: p.hp     ?? 0, max: (p.hp_max     ?? 0) + bonus.hp,     c: ROSSO  },
          { l: "MANA",   v: p.mana   ?? 0, max: (p.mana_max   ?? 0) + bonus.mana,   c: BLU    },
          { l: "VIGORE", v: p.vigore ?? 0, max: (p.vigore_max ?? 0) + bonus.vigore, c: GIALLO },
        ].map((b) => (
          <View key={b.l} style={s.barContainer}>
            <View style={s.barHeader}>
              <Text style={[s.barLabel, { color: b.c }]}>{b.l}</Text>
              <Text style={[s.barNum,   { color: b.c }]}>{b.val ?? `${Math.round(b.v)}/${b.max}`}</Text>
            </View>
            <View style={s.barTrack}>
              <View style={[s.barFill, { width: perc(b.v, b.max), backgroundColor: b.c }]} />
            </View>
          </View>
        ))}
      </View>

      <View style={s.altreStatBox}>
        <Text style={s.sectionLabel}>STATISTICHE PARTITA</Text>
        {[
          { label: "NPC Sconfitti", valore: String(npcUccisi),   icon: "skull-outline"         },
          { label: "Morti",         valore: String(mortiTotali), icon: "heart-dislike-outline"  },
          { label: "Tornei Vinti",  valore: String(torneiVinti), icon: "trophy-outline"         },
        ].map((row) => (
          <View key={row.label} style={s.altreStatRow}>
            <Ionicons name={row.icon as any} size={norm(16)} color={DIM} />
            <Text style={s.altreStatLabel}>{row.label}</Text>
            <Text style={[s.altreStatValore, { color: row.valore !== "0" ? GOLD : DIM }]}>
              {row.valore}
            </Text>
          </View>
        ))}
      </View>
      </View>
    </View>
  );
}

const es = StyleSheet.create({
  emptySlot: {
    backgroundColor: "#0F0F0F", borderRadius: norm(12), borderWidth: 1,
    borderColor: "#2A2A2A", padding: norm(10), alignItems: "center",
    marginBottom: norm(8), minHeight: norm(80),
  },
  emptyLvl:   { color: "#777", fontSize: norm(9), fontWeight: "800", marginBottom: norm(4), alignSelf: "flex-start" },
  emptyInner: { flex: 1, alignItems: "center", justifyContent: "center", gap: norm(4) },
  emptyIcon:  { fontSize: norm(20), opacity: 0.6 },
  emptyTxt:   { color: "#999", fontSize: norm(9), fontWeight: "700", textAlign: "center" },
  slot: {
    backgroundColor: "#0F0F0F", borderRadius: norm(12), borderWidth: 2,
    padding: norm(10), alignItems: "center", marginBottom: norm(8), minHeight: norm(80),
  },
  slotLvl:      { color: GOLD, fontSize: norm(9), fontWeight: "800", marginBottom: norm(4), alignSelf: "flex-start" },
  slotInner:    { flex: 1, alignItems: "center", justifyContent: "center", gap: norm(3) },
  slotEmoji:    { fontSize: norm(24) },
  slotNome:     { fontSize: norm(10), fontWeight: "800", textAlign: "center" },
  slotSegno:    { color: "#999", fontSize: norm(9) },
  slotMaestria: { fontSize: norm(9), fontWeight: "700" },
});

const st = StyleSheet.create({
  colonna:     { gap: norm(16) },
  topRow:      { flexDirection: "row", gap: norm(10), alignItems: "flex-start" },
  elementiCol: { width: norm(90), gap: norm(4) },
  chartCol:    { flex: 1, alignItems: "center" },
});

const s = StyleSheet.create({
  sectionLabel: { color: "#555", fontSize: norm(9), fontWeight: "800", letterSpacing: 1.5, marginBottom: norm(6) },

  statsGrid:  { flexDirection: "row", justifyContent: "space-between" },
  statBlock:  { alignItems: "center", width: "18%" },
  statVal:    { fontSize: norm(22), fontWeight: "900" },
  statBonus:  { color: VERDE, fontSize: norm(9), fontWeight: "800" },
  notaClasse: { color: VERDE, fontSize: norm(10), textAlign: "center", marginTop: -norm(8) },
  statLabel:  { color: DIM, fontSize: norm(9), fontWeight: "700", marginTop: 1 },

  vitalBox: {
    backgroundColor: PANEL, borderRadius: 10, borderWidth: 1,
    borderColor: BORDER, padding: norm(10), gap: norm(7),
  },
  barContainer: { gap: norm(3) },
  barHeader:    { flexDirection: "row", justifyContent: "space-between" },
  barLabel:     { fontSize: norm(10), fontWeight: "800", letterSpacing: 1 },
  barNum:       { fontSize: norm(10), fontWeight: "700" },
  barTrack: {
    height: norm(6), backgroundColor: "#000", borderRadius: 3,
    overflow: "hidden", borderWidth: 1, borderColor: "#1A1A1A",
  },
  barFill: { height: "100%", borderRadius: 3 },

  altreStatBox: {
    backgroundColor: PANEL, borderRadius: 10, borderWidth: 1,
    borderColor: BORDER, padding: norm(14), gap: 0,
  },
  altreStatRow: {
    flexDirection: "row", alignItems: "center", gap: norm(10),
    paddingVertical: norm(6), borderBottomWidth: 1, borderBottomColor: "#1A1A1A",
  },
  altreStatLabel:  { flex: 1, color: TEXT, fontSize: norm(12), fontWeight: "600" },
  altreStatValore: { fontSize: norm(12), fontWeight: "700", marginRight: norm(4) },
});