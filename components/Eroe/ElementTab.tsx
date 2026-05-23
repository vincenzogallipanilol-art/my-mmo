import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  PixelRatio,
} from "react-native";
import type { Personaggio } from "@/lib/firestore";
import {
  ELEMENTI_BASE,
  ELEMENTI_FUSI,
  getElementoById,
  getMagiaById,
  getMaestria,
  MAESTRIA_COLORE,
  type SlotElemento,
} from "@/lib/data/elementi";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#666";

interface ElementiTabProps {
  personaggio: Personaggio;
}

function renderElementoSlot(slot: SlotElemento | undefined) {
  if (!slot) {
    return (
      <View style={s.elemSlotEmpty}>
        <Text style={s.elemPlus}>＋</Text>
      </View>
    );
  }
  const el = getElementoById(slot.elemento_id);
  if (!el) return null;
  const maestria = getMaestria(slot.livello);
  return (
    <View style={[s.elemSlot, { borderColor: el.colore }]}>
      <Text style={s.elemEmoji}>{el.emoji}</Text>
      <Text style={s.elemLvl}>Lv {slot.livello}</Text>
      <Text style={[s.elemMastery, { color: MAESTRIA_COLORE[maestria] }]}>{maestria}</Text>
    </View>
  );
}

function renderMagie(elemento: any) {
  if (!elemento || !elemento.magia_id) {
    return (
      <View style={s.magiaEmpty}>
        <Text style={s.magiaEmptyTxt}>Nessuna magia</Text>
      </View>
    );
  }
  const magia = getMagiaById(elemento.magia_id);
  if (!magia) return null;
  return (
    <View style={s.magiaCard}>
      <Text style={s.magiaNome}>{magia.nome}</Text>
      <Text style={s.magiaDesc}>{magia.descrizione}</Text>
      <View style={s.magiaStatsRow}>
        <Text style={s.magiaStat}>🔥 {magia.danno_base}</Text>
        <Text style={s.magiaStat}>🔵 {magia.consumo_mana}</Text>
      </View>
    </View>
  );
}

export default function ElementiTab({ personaggio: p }: ElementiTabProps) {
  const slot1 = p.elementi?.[0];
  const slot2 = p.elementi?.[1];
  const elem1 = slot1 ? getElementoById(slot1.elemento_id) : null;
  const elem2 = slot2 ? getElementoById(slot2.elemento_id) : null;

  const altriElementi = [...ELEMENTI_BASE, ...ELEMENTI_FUSI];

  return (
    <View style={{ gap: norm(16) }}>
      <View style={s.elemTopRow}>
        {renderElementoSlot(slot1)}
        {renderElementoSlot(slot2)}
      </View>
      <View style={s.magieRow}>
        <View style={{ flex: 1 }}>{renderMagie(elem1)}</View>
        <View style={{ flex: 1 }}>{renderMagie(elem2)}</View>
      </View>
      <Text style={s.sectionLabel}>TUTTI GLI ELEMENTI</Text>
      <View style={s.elemList}>
        {altriElementi.map((el) => {
          const owned = p.elementi?.find((e) => e.elemento_id === el.id);
          return (
            <View key={el.id} style={s.elemRow}>
              <Text style={s.elemListEmoji}>{el.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[s.elemListNome, { color: el.colore }]}>{el.nome}</Text>
                <Text style={s.elemListSub}>{el.tipo}</Text>
              </View>
              <Text style={s.elemListLvl}>{owned ? `Lv ${owned.livello}` : "--"}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sectionLabel: { color: "#555", fontSize: norm(9), fontWeight: "800", letterSpacing: 1.5, marginBottom: norm(6) },

  elemTopRow: { flexDirection: "row", justifyContent: "space-between", gap: norm(12) },
  elemSlot: {
    flex: 1, backgroundColor: PANEL, borderRadius: 10, borderWidth: 2,
    padding: norm(12), alignItems: "center", gap: norm(4),
  },
  elemSlotEmpty: {
    flex: 1, backgroundColor: "#111", borderRadius: 10, borderWidth: 1,
    borderColor: "#333", alignItems: "center", justifyContent: "center", height: norm(90),
  },
  elemPlus:    { color: "#444", fontSize: norm(28) },
  elemEmoji:   { fontSize: norm(26) },
  elemLvl:     { color: TEXT, fontWeight: "800", fontSize: norm(12) },
  elemMastery: { fontSize: norm(10), fontWeight: "700" },

  magieRow: { flexDirection: "row", gap: norm(10) },
  magiaCard: {
    backgroundColor: PANEL, padding: norm(10), borderRadius: 10,
    borderWidth: 1, borderColor: BORDER, gap: norm(6),
  },
  magiaNome:     { color: GOLD, fontWeight: "800", fontSize: norm(12) },
  magiaDesc:     { color: DIM, fontSize: norm(10) },
  magiaStatsRow: { flexDirection: "row", justifyContent: "space-between" },
  magiaStat:     { color: TEXT, fontSize: norm(10) },
  magiaEmpty:    { backgroundColor: "#0D0D0D", borderRadius: 10, padding: norm(14), alignItems: "center" },
  magiaEmptyTxt: { color: DIM },

  elemList: { gap: norm(6) },
  elemRow: {
    flexDirection: "row", alignItems: "center", backgroundColor: PANEL,
    padding: norm(10), borderRadius: 8, gap: norm(10),
  },
  elemListEmoji: { fontSize: norm(18) },
  elemListNome:  { fontWeight: "700", fontSize: norm(11) },
  elemListSub:   { color: DIM, fontSize: norm(9) },
  elemListLvl:   { color: GOLD, fontWeight: "800" },
});