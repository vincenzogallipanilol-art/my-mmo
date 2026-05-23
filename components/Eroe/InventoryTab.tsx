import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  PixelRatio,
} from "react-native";
import type { Personaggio } from "@/lib/firestore";
import { ITEMS, RARITA_COLOR } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD  = "#D4AF37";
const DIM   = "#666";
const VERDE = "#27AE60";

export function formatBonus(item: Item): string {
  const parts: string[] = [];
  if (item.bonus_for) parts.push(`+${item.bonus_for} FOR`);
  if (item.bonus_int) parts.push(`+${item.bonus_int} INT`);
  if (item.bonus_vel) parts.push(`+${item.bonus_vel} VEL`);
  if (item.bonus_res) parts.push(`+${item.bonus_res} RES`);
  if (item.bonus_luk) parts.push(`+${item.bonus_luk} LUK`);
  if (item.bonus_cos) parts.push(`+${item.bonus_cos} COS`);
  if (item.bonus_hp)  parts.push(`+${item.bonus_hp} HP`);
  if (item.bonus_man) parts.push(`+${item.bonus_man} MP`);
  if (item.bonus_vig) parts.push(`+${item.bonus_vig} VIG`);
  if (item.cura_hp)         parts.push(`+${item.cura_hp} HP`);
  if (item.recupero_mana)   parts.push(`+${item.recupero_mana} MP`);
  if (item.recupero_vigore) parts.push(`+${item.recupero_vigore} VIG`);
  return parts.join("  ") || item.effetto || "—";
}

interface InventoryTabProps {
  personaggio: Personaggio;
  onSelectItem: (item: Item, invIdx: number) => void;
}

export default function InventoryTab({ personaggio: p, onSelectItem }: InventoryTabProps) {
  return (
    <View>
      <View style={s.InventarioHeader}>
        <Text style={[s.InventarioCol, { width: norm(28) }]}>QTY</Text>
        <Text style={[s.InventarioCol, { width: norm(20) }]}> </Text>
        <Text style={[s.InventarioCol, { flex: 1 }]}>NOME</Text>
        <Text style={[s.InventarioCol, { width: norm(50) }]}>TIPO</Text>
        <Text style={[s.InventarioCol, { width: norm(48) }]}>STATS</Text>
        <Text style={[s.InventarioCol, { width: norm(40) }]}>VAL</Text>
      </View>
      {p.inventario.length === 0 ? (
        <View style={s.emptyBox}>
          <Text style={s.emptyTxt}>Inventario vuoto</Text>
        </View>
      ) : (
        p.inventario.map((slot, idx) => {
          const item = ITEMS.find((i) => i.id === slot.id_item);
          if (!item) return null;
          const rc = RARITA_COLOR[item.rarita];
          return (
            <TouchableOpacity
              key={idx}
              style={s.InventarioRow}
              onPress={() => onSelectItem(item, idx)}
            >
              <View style={[s.qtaBadge, { width: norm(28) }]}>
                <Text style={s.qtaTxt}>x{slot.quantita}</Text>
              </View>
              <Text style={[s.InventarioEmoji, { width: norm(20) }]}>{item.emoji}</Text>
              <Text style={[s.InventarioNome, { flex: 1, color: rc }]} numberOfLines={1}>{item.nome}</Text>
              <Text style={[s.InventarioDim, { width: norm(50) }]} numberOfLines={1}>{item.categoria}</Text>
              <Text style={[s.InventarioDim, { width: norm(48), color: VERDE }]} numberOfLines={1}>{formatBonus(item)}</Text>
              <Text style={[s.InventarioDim, { width: norm(40), color: GOLD }]}>{item.prezzo_oro}Ag</Text>
            </TouchableOpacity>
          );
        })
      )}
    </View>
  );
}

const s = StyleSheet.create({
  InventarioHeader: {
    flexDirection: "row", alignItems: "center", paddingVertical: norm(8),
    paddingHorizontal: norm(4), borderBottomWidth: 1, borderBottomColor: "#1A1A1A", marginBottom: norm(4),
  },
  InventarioCol:  { color: DIM, fontSize: norm(8), fontWeight: "800", letterSpacing: 0.5 },
  InventarioRow: {
    flexDirection: "row", alignItems: "center", paddingVertical: norm(9),
    paddingHorizontal: norm(4), borderBottomWidth: 1, borderBottomColor: "#0F0F0F", gap: norm(4),
  },
  InventarioEmoji: { fontSize: norm(16), textAlign: "center" },
  InventarioNome:  { fontSize: norm(11), fontWeight: "700" },
  InventarioDim:   { fontSize: norm(9), color: DIM },
  qtaBadge:   { backgroundColor: "#000", paddingHorizontal: norm(4), paddingVertical: norm(2), borderRadius: 4 },
  qtaTxt:     { color: GOLD, fontSize: norm(9), fontWeight: "800" },
  emptyBox:  { alignItems: "center", padding: norm(40) },
  emptyTxt:  { color: DIM, fontSize: norm(14) },
});