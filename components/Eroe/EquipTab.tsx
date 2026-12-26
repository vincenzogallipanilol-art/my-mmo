import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  PixelRatio,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Personaggio } from "@/lib/personaggi";
import { ITEMS, RARITA_COLOR, SLOT_MAP, getCategoriaIcon } from "@/lib/data/items";
import type { Item, EquipSlots } from "@/lib/data/items";
import { getRazzaById } from "@/lib/data/razze";
import { formatBonus } from "@/components/Condivisi/Formulario";
import { getAbilitaById, getAbilitaNome } from "@/lib/data/abilita";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const TEXT   = "#F5F5F5";
const DIM    = "#666";

// ── SLOT_LABELS ──
const SLOT_LABELS: Array<{
  key: keyof EquipSlots | "Speciale";
  label: string;
  icon: string;
  categoryFilter?: string;
  locked?: boolean;
}> = [
  { key: "Elmo",    label: "Elmo",    icon: "⛑️", categoryFilter: "ELMO"    },
  { key: "Collana", label: "Collana", icon: "📿", categoryFilter: "COLLANA" },
  { key: "Corazza", label: "Corazza", icon: "🦺", categoryFilter: "CORAZZA" },
  { key: "Guanti",  label: "Guanti",  icon: "🧤", categoryFilter: "GUANTI"  },
  { key: "Anello",  label: "Anello",  icon: "💍", categoryFilter: "ANELLO"  },
  { key: "Arma_Dx", label: "Arma",    icon: "🗡️", categoryFilter: "ARMA"    },
  { key: "Arma_Sx", label: "Scudo",   icon: "🛡️", categoryFilter: "SCUDO"   },
  { key: "Gambali", label: "Gambali", icon: "🦵", categoryFilter: "GAMBALI" },
  { key: "Stivali", label: "Stivali", icon: "👢", categoryFilter: "STIVALI" },
  { key: "Speciale", label: "Speciale", icon: "⭐", locked: true },
];


interface EquipTabProps {
  personaggio: Personaggio;
  quickSlots: (string | null)[];
  onOpenEquipSlot: (slot: { key: keyof EquipSlots; label: string; categoryFilter: string }) => void;
  onOpenEquipItem: (data: { item: Item; slotKey: keyof EquipSlots }) => void;
  onOpenQuickSlot: (index: number) => void;
  onOpenQuickItem: (data: { item: Item; slotIndex: number }) => void;
  onOpenAbilita: (data: { nome: string; descrizione: string; tipo?: string; livello?: number }) => void;
}

export default function EquipTab({
  personaggio: p,
  quickSlots,
  onOpenEquipSlot,
  onOpenEquipItem,
  onOpenQuickSlot,
  onOpenQuickItem,
  onOpenAbilita,
}: EquipTabProps) {
  const razza = getRazzaById(p.id_razza);

  return (
    <View style={{ gap: norm(14) }}>
      <Text style={s.sectionLabel}>EQUIPAGGIAMENTO</Text>
      <View style={eq.list}>
        {SLOT_LABELS.map((sl) => {
          if (sl.locked) {
            return (
              <View key="Speciale" style={[eq.row, eq.lockedRow]}>
                <View style={eq.iconBox}>
                  <Text style={[eq.slotIcon, { opacity: 0.3 }]}>{sl.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[eq.slotLabel, { color: "#444" }]}>{sl.label}</Text>
                  <Text style={[eq.slotStatus, { color: "#333" }]}>🔒 Bloccato</Text>
                </View>
              </View>
            );
          }

          const slotKey = sl.key as keyof EquipSlots;
          const itemId  = p.equip[slotKey];
          const item    = itemId ? ITEMS.find((i) => i.id === itemId) : null;
          const rc      = item ? RARITA_COLOR[item.rarita] : "transparent";
          const glow    = item ? rc + "33" : "transparent";

          return (
            <TouchableOpacity
              key={sl.key}
              style={[
                eq.row,
                item ? { borderColor: rc, backgroundColor: glow } : eq.emptyRow,
              ]}
              onPress={() => {
                if (item) {
                  onOpenEquipItem({ item, slotKey });
                } else if (sl.categoryFilter) {
                  onOpenEquipSlot({ key: slotKey, label: sl.label, categoryFilter: sl.categoryFilter });
                }
              }}
              activeOpacity={0.75}
            >
              <View style={[eq.iconBox, item ? { backgroundColor: rc + "22" } : {}]}>
                <Text style={eq.slotIcon}>{item ? getCategoriaIcon(item.categoria) : sl.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={eq.slotLabel}>{sl.label}</Text>
                {item ? (
                  <Text style={[eq.slotStatus, { color: rc }]} numberOfLines={1}>{item.nome}</Text>
                ) : (
                  <Text style={eq.slotEmpty}>Slot vuoto — Tocca per equipaggiare</Text>
                )}
              </View>
              {item && (
                <Text style={[eq.bonusTxt, { color: rc }]} numberOfLines={1}>
                  {formatBonus(item)}
                </Text>
              )}
              <Ionicons
                name={item ? "checkmark-circle" : "add-circle-outline"}
                size={norm(16)}
                color={item ? rc : "#333"}
                style={{ marginLeft: norm(4) }}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: norm(6) }}>
        <Text style={s.sectionLabel}>MAGIE RAPIDE (3)</Text>
        <Text style={{ color: "#444", fontSize: norm(8), fontWeight: "800", letterSpacing: 0.5 }}>⏳ PROSSIMO AGGIORNAMENTO</Text>
      </View>
      <View style={s.quickRow}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[s.quickSlot, { opacity: 0.4 }]}>
            <Text style={s.quickEmoji}>✨</Text>
            <Text style={s.quickLabel}>Vuoto</Text>
          </View>
        ))}
      </View>

      <Text style={[s.sectionLabel, { marginBottom: norm(6) }]}>OGGETTI RAPIDI (3)</Text>
      <View style={s.quickRow}>
        {[0, 1, 2].map((i) => {
          const qItemId = quickSlots[i];
          const qItem   = qItemId ? ITEMS.find((x) => x.id === qItemId) : null;
          return (
            <TouchableOpacity
              key={i}
              style={[s.quickSlot, qItem ? { borderColor: GOLD + "60" } : {}]}
              onPress={() => {
                if (qItem) onOpenQuickItem({ item: qItem, slotIndex: i });
                else onOpenQuickSlot(i);
              }}
            >
              <Text style={s.quickEmoji}>{qItem ? qItem.emoji : "+"}</Text>
              <Text style={s.quickLabel} numberOfLines={1}>{qItem ? qItem.nome : "Vuoto"}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: norm(6) }}>
        <Text style={s.sectionLabel}>ABILITÀ RAZZIALI (3)</Text>
        <Text style={{ color: "#444", fontSize: norm(8), fontWeight: "800", letterSpacing: 0.5 }}>⏳ PROSSIMO AGGIORNAMENTO</Text>
      </View>
      <View style={s.quickRow}>
        {(razza?.abilita ?? p.abilita ?? []).slice(0, 3).map((ab, i) => {
          const abData = getAbilitaById(ab);
          const nomeMostrato = getAbilitaNome(ab);
          return (
            <TouchableOpacity
              key={i}
              style={[s.quickSlot, { borderColor: GOLD + "40" }]}
              onPress={() => onOpenAbilita({
                nome: nomeMostrato,
                descrizione: abData?.descrizione ?? `Abilità razziale di ${p.nome_razza}.`,
                tipo: abData?.tipo,
                livello: abData?.livello_necessario,
              })}
            >
              <Text style={s.quickEmoji}>⚡</Text>
              <Text style={s.quickLabel} numberOfLines={2}>{nomeMostrato}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const eq = StyleSheet.create({
  list:     { gap: norm(6) },
  row: {
    flexDirection: "row", alignItems: "center", backgroundColor: PANEL,
    borderRadius: norm(8), borderWidth: 1, borderColor: "#222",
    paddingVertical: norm(7), paddingHorizontal: norm(10), gap: norm(8),
  },
  emptyRow:  { borderColor: "#1A1A1A" },
  lockedRow: { opacity: 0.4 },
  iconBox: {
    width: norm(36), height: norm(36), borderRadius: norm(8),
    backgroundColor: "#0A0A0A", alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#1A1A1A",
  },
  slotIcon:   { fontSize: norm(18) },
  slotLabel:  { color: TEXT, fontSize: norm(12), fontWeight: "700" },
  slotStatus: { fontSize: norm(10), fontWeight: "600", marginTop: 1 },
  slotEmpty:  { color: "#333", fontSize: norm(10), marginTop: 1 },
  bonusTxt:   { fontSize: norm(9), fontWeight: "700", maxWidth: norm(60), textAlign: "right" },
});

const s = StyleSheet.create({
  sectionLabel: { color: "#555", fontSize: norm(9), fontWeight: "800", letterSpacing: 1.5 },
  quickRow:  { flexDirection: "row", gap: norm(8) },
  quickSlot: {
    flex: 1, backgroundColor: PANEL, borderRadius: 8, borderWidth: 1,
    borderColor: "#2A2A2A", padding: norm(10), alignItems: "center", gap: norm(4),
  },
  quickEmoji: { fontSize: norm(20) },
  quickLabel: { color: DIM, fontSize: norm(9), fontWeight: "600", textAlign: "center" },
});