import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Alert, Dimensions, PixelRatio,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR, SLOT_MAP } from "@/lib/data/items";
import type { EquipSlots, Item } from "@/lib/data/items";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG    = "#0A0A0A";
const PANEL = "#111111";
const GOLD  = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT  = "#F5F5F5";
const DIM   = "#666";
const ROSSO = "#E74C3C";
const VERDE = "#27AE60";
const BLU   = "#3498DB";

export default function Borsa() {
  const { personaggio, aggiornaStat } = useAuth();
  const [itemSel, setItemSel] = useState<Item | null>(null);
  const [slotIdx, setSlotIdx] = useState<number>(-1);
  const [errore, setErrore] = useState<string | null>(null);

  if (!personaggio) return null;

  const p = personaggio;

  // --- LOGICA (rimasta invariata per funzionalità) ---
  async function equipItem(item: Item, idx: number) {
    setErrore(null);
    if (item.slot_equip === "Slot_Consumabile" || item.slot_equip === "Slot_Magia") {
      setErrore("Questo oggetto non è equipaggiabile qui.");
      return;
    }
    const slotKey = SLOT_MAP[item.slot_equip];
    if (!slotKey) { setErrore("Slot non valido."); return; }

    const newEquip: EquipSlots = { ...p.equip };
    if (item.tipo_mano === "2H") {
      newEquip["Arma_Dx"] = item.id;
      newEquip["Arma_Sx"] = null;
    } else if (item.slot_equip === "Slot_Arma_Sx") {
      const armaDx = p.equip["Arma_Dx"];
      const itemDx = armaDx ? ITEMS.find((i) => i.id === armaDx) : null;
      if (itemDx?.tipo_mano === "2H") {
        setErrore("Mano sinistra occupata da arma 2H.");
        return;
      }
      newEquip[slotKey] = item.id;
    } else {
      newEquip[slotKey] = item.id;
    }

    const newInv = [...p.inventario];
    newInv.splice(idx, 1);
    await aggiornaStat({ equip: newEquip, inventario: newInv });
    setItemSel(null);
  }

  async function usaItem(item: Item, idx: number) {
    const updates: Partial<typeof p> = {};
    if (item.cura_hp) updates.hp = Math.min(p.hp + item.cura_hp, p.hp_max);
    if (item.recupero_mana) updates.mana = Math.min(p.mana + item.recupero_mana, p.mana_max);
    if (item.recupero_vigore) updates.vigore = Math.min(p.vigore + item.recupero_vigore, p.vigore_max);
    if (item.recupero_fame) {
      updates.contatore_fame = Math.min((p.contatore_fame ?? 0) + item.recupero_fame, 259200);
      updates.ultima_fame_update = Date.now();
    }

    const newInv = [...p.inventario];
    const slot = newInv[idx];
    if (slot.quantita <= 1) newInv.splice(idx, 1);
    else newInv[idx] = { ...slot, quantita: slot.quantita - 1 };

    updates.inventario = newInv;
    await aggiornaStat(updates);
    setItemSel(null);
  }

  async function buttaItem(idx: number) {
    Alert.alert("Attenzione", "Vuoi distruggere questo oggetto?", [
      { text: "Annulla", style: "cancel" },
      { text: "Distruggi", style: "destructive", onPress: async () => {
          const newInv = [...p.inventario];
          newInv.splice(idx, 1);
          await aggiornaStat({ inventario: newInv });
          setItemSel(null);
      }},
    ]);
  }

  async function toggleAssicura(idx: number) {
    const newInv = [...p.inventario];
    const slot = newInv[idx];
    if (!slot.assicurato && p.argento < 100) {
      Alert.alert("Argento insufficiente", "Servono 100 Ag per l'assicurazione.");
      return;
    }
    const costo = slot.assicurato ? 0 : -100;
    newInv[idx] = { ...slot, assicurato: !slot.assicurato };
    await aggiornaStat({ inventario: newInv, argento: p.argento + costo });
    setItemSel(null);
  }

  return (
    <View style={s.container}>
      {/* Header coerente con Home/Eroe */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>🎒 Borsa</Text>
          <Text style={s.headerSub}>{p.inventario.length} / {p.carico_max} slot occupati</Text>
        </View>
        <Ionicons name="briefcase" size={norm(20)} color={GOLD} />
      </View>

      {p.inventario.length === 0 ? (
        <View style={s.emptyBox}>
          <Ionicons name="cube-outline" size={norm(48)} color="#1A1A1A" />
          <Text style={s.emptyTxt}>Lo zaino è vuoto</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>
          {p.inventario.map((slot, idx) => {
            const item = ITEMS.find((i) => i.id === slot.id_item);
            if (!item) return null;
            const raritaColor = RARITA_COLOR[item.rarita];

            return (
              <TouchableOpacity
                key={idx}
                style={[s.card, { borderColor: raritaColor }]}
                onPress={() => { setItemSel(item); setSlotIdx(idx); setErrore(null); }}
              >
                {slot.assicurato && <View style={s.shieldIcon}><Ionicons name="shield-checkmark" size={norm(10)} color={BLU} /></View>}
                <Text style={s.cardEmoji}>{item.emoji}</Text>
                <Text style={s.cardNome} numberOfLines={1}>{item.nome}</Text>

                <View style={s.cardFooter}>
                  <View style={s.qtaBadge}><Text style={s.qtaTxt}>x{slot.quantita}</Text></View>
                  <View style={[s.raritaDot, { backgroundColor: raritaColor }]} />
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Modal dettaglio coerente con lo stile della Home */}
      <Modal visible={!!itemSel} transparent animationType="fade" onRequestClose={() => setItemSel(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {itemSel && (() => {
              const item = itemSel;
              const slot = slotIdx >= 0 ? p.inventario[slotIdx] : null;
              const raritaColor = RARITA_COLOR[item.rarita];
              return (
                <>
                  <View style={s.modalHeader}>
                    <View style={[s.modalAvatar, { borderColor: raritaColor }]}>
                      <Text style={{ fontSize: norm(28) }}>{item.emoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.modalTitle, { color: raritaColor }]}>{item.nome.toUpperCase()}</Text>
                      <Text style={s.modalSubInfo}>{item.rarita} · {item.categoria}</Text>
                    </View>
                  </View>

                  <View style={s.descBox}>
                    <Text style={s.modalEffText}>{item.effetto}</Text>
                  </View>

                  {errore && <Text style={s.erroreTxt}>⚠️ {errore}</Text>}

                  <View style={s.btnGroup}>
                    {item.tipo_uso === "Equipaggia" && (
                      <TouchableOpacity style={s.btnAction} onPress={() => equipItem(item, slotIdx)}>
                        <Text style={s.btnActionTxt}>EQUIPAGGIA</Text>
                      </TouchableOpacity>
                    )}
                    {item.consumabile && (
                      <TouchableOpacity style={[s.btnAction, { borderColor: VERDE }]} onPress={() => usaItem(item, slotIdx)}>
                        <Text style={[s.btnActionTxt, { color: VERDE }]}>USA OGGETTO</Text>
                      </TouchableOpacity>
                    )}
                    {slot && (
                      <TouchableOpacity 
                        style={[s.btnAction, { borderColor: BLU }, slot.assicurato && { backgroundColor: BLU + "20" }]} 
                        onPress={() => toggleAssicura(slotIdx)}
                      >
                        <Text style={[s.btnActionTxt, { color: BLU }]}>
                          {slot.assicurato ? "✓ ASSICURATO" : "ASSICURA (100 Ag)"}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity style={[s.btnAction, { borderColor: ROSSO }]} onPress={() => buttaItem(slotIdx)}>
                      <Text style={[s.btnActionTxt, { color: ROSSO }]}>ELIMINA</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity style={s.closeBtn} onPress={() => setItemSel(null)}>
                    <Text style={s.closeBtnTxt}>CHIUDI</Text>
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
  header:        { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(16), backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: BORDER },
  headerTitle:   { color: GOLD, fontSize: norm(16), fontWeight: "900", letterSpacing: 1 },
  headerSub:     { color: DIM, fontSize: norm(11), fontWeight: "700" },

  grid:          { padding: norm(16), flexDirection: "row", flexWrap: "wrap", gap: norm(10), paddingBottom: norm(40) },
  card:          { width: "31.2%", backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, padding: norm(10), alignItems: "center", gap: norm(6) },
  cardEmoji:     { fontSize: norm(24) },
  cardNome:      { color: TEXT, fontSize: norm(10), fontWeight: "700", textAlign: "center" },
  cardFooter:    { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", marginTop: 2 },
  qtaBadge:      { backgroundColor: "#000", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4 },
  qtaTxt:        { color: GOLD, fontSize: norm(9), fontWeight: "800" },
  raritaDot:     { width: 6, height: 6, borderRadius: 3 },
  shieldIcon:    { position: "absolute", top: 6, right: 6 },

  emptyBox:      { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyTxt:      { color: DIM, fontSize: norm(14), fontWeight: "700" },

  overlay:       { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", padding: norm(20) },
  modal:         { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: norm(20), gap: norm(16) },
  modalHeader:   { flexDirection: "row", alignItems: "center", gap: norm(12) },
  modalAvatar:   { width: norm(50), height: norm(50), borderRadius: 8, backgroundColor: "#000", alignItems: "center", justifyContent: "center", borderWidth: 1 },
  modalTitle:    { fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5 },
  modalSubInfo:  { color: DIM, fontSize: norm(11), fontWeight: "700", marginTop: 2 },

  descBox:       { backgroundColor: "#000", padding: norm(12), borderRadius: 8, borderWidth: 1, borderColor: "#1A1A1A" },
  modalEffText:  { color: "#aaa", fontSize: norm(12), lineHeight: norm(18), textAlign: "center" },

  erroreTxt:     { color: ROSSO, fontSize: norm(11), fontWeight: "700", textAlign: "center" },
  btnGroup:      { gap: norm(8) },
  btnAction:     { padding: norm(12), borderRadius: 8, borderWidth: 1, borderColor: GOLD, alignItems: "center" },
  btnActionTxt:  { color: GOLD, fontWeight: "800", fontSize: norm(11), letterSpacing: 1 },

  closeBtn:      { padding: norm(12), alignItems: "center", marginTop: norm(4) },
  closeBtnTxt:   { color: DIM, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },
});