import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  Dimensions,
  PixelRatio,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR, SLOT_MAP } from "@/lib/data/items";
import type { EquipSlots, Item } from "@/lib/data/items";
import { C } from "@/src/theme";

const { width: W } = Dimensions.get("window");
// Normalizza dimensioni in base alla larghezza schermo (riferimento 375pt)
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

export default function Borsa() {
  const { personaggio, aggiornaStat } = useAuth();
  // Item selezionato per il modal di dettaglio
  const [itemSel, setItemSel]   = useState<Item | null>(null);
  // Indice nell'inventario dell'item selezionato
  const [slotIdx, setSlotIdx]   = useState<number>(-1);
  // Messaggio di errore per operazioni equipaggiamento/uso
  const [errore, setErrore]     = useState<string | null>(null);

  if (!personaggio) return null;
  const p = personaggio;

  // Equipaggia un oggetto dall'inventario nello slot corrispondente
  async function equipItem(item: Item, idx: number) {
    setErrore(null);
    if (item.consumabile || item.slot_item === "SLOT_CONSUMABILE") {
      setErrore("Usa questo oggetto invece di equipaggiarlo.");
      return;
    }
    const slotKey = SLOT_MAP[item.slot_item as keyof typeof SLOT_MAP];
    if (!slotKey) { setErrore("Questo oggetto non ha uno slot valido."); return; }

    const newEquip: EquipSlots = { ...p.equip };
    newEquip[slotKey] = item.id;
    const newInv = [...p.inventario];
    newInv.splice(idx, 1);
    try {
      await aggiornaStat({ equip: newEquip, inventario: newInv });
      setItemSel(null);
    } catch (e: any) {
      setErrore("Errore durante l'equipaggiamento.");
    }
  }

  // Usa un oggetto consumabile dall'inventario applicandone i bonus
  async function usaItem(item: Item, idx: number) {
    const updates: any = {};
    if (item.bonus_hp)  updates.hp = Math.min((p.hp  || 0) + item.bonus_hp,  p.hpMax  || 100);
    if (item.bonus_man) updates.mp = Math.min((p.mp  || 0) + item.bonus_man, p.mpMax  || 50);
    if (item.bonus_vig) updates.vigore = Math.min((p.vigore || 0) + item.bonus_vig, p.vigore_max || 100);

    const newInv = [...p.inventario];
    const slot   = newInv[idx];
    if (slot.quantita <= 1) newInv.splice(idx, 1);
    else newInv[idx] = { ...slot, quantita: slot.quantita - 1 };

    updates.inventario = newInv;
    try {
      await aggiornaStat(updates);
      setItemSel(null);
    } catch (e: any) {
      setErrore("Impossibile usare l'oggetto.");
    }
  }

  return (
    <View style={s.container}>
      {/* Header con nome schermata e contatore item */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>🎒 Borsa</Text>
          <Text style={s.headerSub}>
            {p.inventario?.length ?? 0} oggetti
          </Text>
        </View>
        <Ionicons name="briefcase" size={norm(20)} color={C.GOLD} />
      </View>

      {/* Griglia item o stato vuoto */}
      {!p.inventario || p.inventario.length === 0 ? (
        <View style={s.emptyBox}>
          <Ionicons name="cube-outline" size={norm(48)} color="#1A1A1A" />
          <Text style={s.emptyTxt}>Lo zaino è vuoto</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.grid}>
          {p.inventario.map((slot, idx) => {
            // Trova il riferimento item locale dall'ID Firestore
            const item = ITEMS.find((i) => i.id === slot.id_item);
            if (!item) return null;
            const raritaColor =
              RARITA_COLOR[item.rarita as keyof typeof RARITA_COLOR] ?? C.DIM;
            return (
              <TouchableOpacity
                key={idx}
                style={[s.card, { borderColor: raritaColor + "40" }]}
                onPress={() => {
                  setItemSel(item);
                  setSlotIdx(idx);
                  setErrore(null);
                }}
              >
                <Text style={s.cardEmoji}>{item.emoji}</Text>
                <Text style={s.cardNome} numberOfLines={1}>
                  {item.nome}
                </Text>
                <View style={s.cardFooter}>
                  <Text style={s.qtaTxt}>x{slot.quantita}</Text>
                  <View
                    style={[s.raritaDot, { backgroundColor: raritaColor }]}
                  />
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Modal dettaglio item selezionato */}
      <Modal visible={!!itemSel} transparent animationType="fade">
        <View style={s.overlay}>
          <View style={s.modal}>
            {itemSel && (() => {
              const item = itemSel;
              const raritaColor =
                RARITA_COLOR[item.rarita as keyof typeof RARITA_COLOR] ?? C.DIM;
              return (
                <>
                  {/* Intestazione modal: emoji, nome, rarità */}
                  <View style={s.modalHeader}>
                    <View
                      style={[s.modalAvatar, { borderColor: raritaColor }]}
                    >
                      <Text style={{ fontSize: norm(28) }}>{item.emoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.modalTitle, { color: raritaColor }]}>
                        {item.nome.toUpperCase()}
                      </Text>
                      <Text style={s.modalSubInfo}>
                        {item.rarita} · {item.categoria}
                      </Text>
                    </View>
                  </View>

                  {/* Descrizione e bonus */}
                  <View style={s.descBox}>
                    <Text style={s.modalEffText}>{item.descrizione}</Text>
                    <View style={s.bonusGrid}>
                      {item.bonus_for > 0 && (
                        <Text style={s.bonusTxt}>STR +{item.bonus_for}</Text>
                      )}
                      {item.bonus_vel > 0 && (
                        <Text style={s.bonusTxt}>SPD +{item.bonus_vel}</Text>
                      )}
                      {item.bonus_int > 0 && (
                        <Text style={s.bonusTxt}>INT +{item.bonus_int}</Text>
                      )}
                      {item.bonus_hp > 0 && (
                        <Text style={s.bonusTxt}>HP +{item.bonus_hp}</Text>
                      )}
                    </View>
                  </View>

                  {/* Errore operazione */}
                  {errore && (
                    <Text style={s.erroreTxt}>⚠️ {errore}</Text>
                  )}

                  {/* Pulsanti azione */}
                  <View style={s.btnGroup}>
                    {!item.consumabile &&
                      item.slot_item !== "SLOT_CONSUMABILE" && (
                        <TouchableOpacity
                          style={s.btnAction}
                          onPress={() => equipItem(item, slotIdx)}
                        >
                          <Text style={s.btnActionTxt}>EQUIPAGGIA</Text>
                        </TouchableOpacity>
                      )}
                    {(item.consumabile ||
                      item.slot_item === "SLOT_CONSUMABILE") && (
                      <TouchableOpacity
                        style={[s.btnAction, { borderColor: C.VERDE }]}
                        onPress={() => usaItem(item, slotIdx)}
                      >
                        <Text
                          style={[s.btnActionTxt, { color: C.VERDE }]}
                        >
                          USA OGGETTO
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Chiudi modal */}
                  <TouchableOpacity
                    style={s.closeBtn}
                    onPress={() => setItemSel(null)}
                  >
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
  // Layout principale
  container:    { flex: 1, backgroundColor: C.BG },
  // Header schermata
  header:       { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(16), backgroundColor: C.PANEL, borderBottomWidth: 1, borderBottomColor: C.BORDER },
  headerTitle:  { color: C.GOLD, fontSize: norm(16), fontWeight: "900", letterSpacing: 1 },
  headerSub:    { color: C.DIM, fontSize: norm(11), fontWeight: "700" },
  // Griglia item inventario
  grid:         { padding: norm(16), flexDirection: "row", flexWrap: "wrap", gap: norm(10), paddingBottom: norm(40) },
  // Singola card item
  card:         { width: "31.2%", backgroundColor: C.PANEL, borderRadius: 10, borderWidth: 1, padding: norm(10), alignItems: "center", gap: norm(6) },
  cardEmoji:    { fontSize: norm(24) },
  cardNome:     { color: C.TEXT, fontSize: norm(10), fontWeight: "700", textAlign: "center" },
  cardFooter:   { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", marginTop: 2 },
  qtaTxt:       { color: C.GOLD, fontSize: norm(9), fontWeight: "800" },
  raritaDot:    { width: 6, height: 6, borderRadius: 3 },
  // Stato vuoto
  emptyBox:     { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyTxt:     { color: C.DIM, fontSize: norm(14), fontWeight: "700" },
  // Modal overlay
  overlay:      { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", padding: norm(20) },
  modal:        { backgroundColor: C.PANEL, borderRadius: 16, borderWidth: 1, borderColor: C.BORDER, padding: norm(20), gap: norm(16) },
  modalHeader:  { flexDirection: "row", alignItems: "center", gap: norm(12) },
  modalAvatar:  { width: norm(50), height: norm(50), borderRadius: 8, backgroundColor: "#000", alignItems: "center", justifyContent: "center", borderWidth: 1 },
  modalTitle:   { fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5 },
  modalSubInfo: { color: C.DIM, fontSize: norm(11), fontWeight: "700", marginTop: 2 },
  descBox:      { backgroundColor: "#000", padding: norm(12), borderRadius: 8, borderWidth: 1, borderColor: "#1A1A1A" },
  modalEffText: { color: "#aaa", fontSize: norm(12), textAlign: "center", marginBottom: 10 },
  bonusGrid:    { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10 },
  bonusTxt:     { color: C.VERDE, fontSize: norm(10), fontWeight: "bold" },
  erroreTxt:    { color: C.ROSSO, fontSize: norm(11), fontWeight: "700", textAlign: "center" },
  btnGroup:     { gap: norm(8) },
  btnAction:    { padding: norm(12), borderRadius: 8, borderWidth: 1, borderColor: C.GOLD, alignItems: "center" },
  btnActionTxt: { color: C.GOLD, fontWeight: "800", fontSize: norm(11), letterSpacing: 1 },
  closeBtn:     { padding: norm(12), alignItems: "center", marginTop: norm(4) },
  closeBtnTxt:  { color: C.DIM, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },
});