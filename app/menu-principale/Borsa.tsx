import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Alert, Dimensions, PixelRatio,
} from "react-native";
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

export default function Borsa() {
  const { personaggio, aggiornaStat } = useAuth();
  const [itemSel, setItemSel] = useState<Item | null>(null);
  const [slotIdx, setSlotIdx] = useState<number>(-1);
  const [errore, setErrore] = useState<string | null>(null);

  if (!personaggio) {
    return <View style={s.centered}><Text style={s.vuoto}>Nessun personaggio trovato.</Text></View>;
  }

  const p = personaggio;

  async function equipItem(item: Item, idx: number) {
    setErrore(null);
    if (item.slot_equip === "Slot_Consumabile" || item.slot_equip === "Slot_Magia") {
      setErrore("Questo oggetto non può essere equipaggiato in uno slot corpo/arma.");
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
        setErrore("Non puoi usare un'arma a due mani con uno scudo/daga.");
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
    Alert.alert("Equipaggiato!", `${item.nome} equipaggiato con successo.`);
  }

  async function usaItem(item: Item, idx: number) {
    const updates: Partial<typeof p> = {};
    if (item.cura_hp) {
      updates.hp = Math.min(p.hp + item.cura_hp, p.hp_max);
    }
    if (item.recupero_mana) {
      updates.mana = Math.min(p.mana + item.recupero_mana, p.mana_max);
    }
    if (item.recupero_vigore) {
      updates.vigore = Math.min(p.vigore + item.recupero_vigore, p.vigore_max);
    }
    if (item.recupero_fame) {
      updates.contatore_fame = Math.min((p.contatore_fame ?? 0) + item.recupero_fame, 259200);
      updates.ultima_fame_update = Date.now();
    }

    const newInv = [...p.inventario];
    const slot = newInv[idx];
    if (slot.quantita <= 1) {
      newInv.splice(idx, 1);
    } else {
      newInv[idx] = { ...slot, quantita: slot.quantita - 1 };
    }
    updates.inventario = newInv;

    await aggiornaStat(updates);
    setItemSel(null);
    Alert.alert("Usato!", `${item.nome} utilizzato!`);
  }

  async function buttaItem(idx: number) {
    Alert.alert("Conferma", "Sei sicuro di voler buttare questo oggetto?", [
      { text: "Annulla", style: "cancel" },
      {
        text: "Butta", style: "destructive",
        onPress: async () => {
          const newInv = [...p.inventario];
          newInv.splice(idx, 1);
          await aggiornaStat({ inventario: newInv });
          setItemSel(null);
        },
      },
    ]);
  }

  async function toggleAssicura(idx: number) {
    const newInv = [...p.inventario];
    const slot = newInv[idx];
    if (!slot.assicurato && p.oro < 100) {
      Alert.alert("Oro insufficiente", "Servono 100 oro per assicurare l'oggetto.");
      return;
    }
    const costoDelta = slot.assicurato ? 0 : -100;
    newInv[idx] = { ...slot, assicurato: !slot.assicurato };
    await aggiornaStat({ inventario: newInv, oro: p.oro + costoDelta });
    setItemSel(null);
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>🎒 Borsa</Text>
        <Text style={s.headerSub}>{p.inventario.length}/{p.carico_max} slot usati</Text>
      </View>

      {p.inventario.length === 0 ? (
        <View style={s.emptyBox}>
          <Text style={s.emptyIcon}>🎒</Text>
          <Text style={s.emptyTxt}>La borsa è vuota.</Text>
          <Text style={s.emptyHint}>Compra oggetti nel negozio!</Text>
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
                <Text style={s.cardEmoji}>{item.emoji}</Text>
                <Text style={s.cardNome} numberOfLines={2}>{item.nome}</Text>
                <View style={[s.raritaBadge, { backgroundColor: raritaColor + "30" }]}>
                  <Text style={[s.raritaTxt, { color: raritaColor }]}>{item.rarita}</Text>
                </View>
                <Text style={s.qta}>×{slot.quantita}</Text>
                {slot.assicurato && <Text style={s.assicuratoBadge}>🛡️</Text>}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Modal dettaglio item */}
      <Modal
        visible={!!itemSel}
        transparent
        animationType="slide"
        onRequestClose={() => setItemSel(null)}
      >
        <View style={s.overlay}>
          <View style={s.modal}>
            {itemSel && (() => {
              const item = itemSel;
              const slot = slotIdx >= 0 ? p.inventario[slotIdx] : null;
              const raritaColor = RARITA_COLOR[item.rarita];
              return (
                <>
                  <View style={s.modalHeader}>
                    <Text style={s.modalEmoji}>{item.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.modalTitle, { color: raritaColor }]}>{item.nome}</Text>
                      <Text style={s.modalRarita}>{item.rarita} · {item.categoria}</Text>
                    </View>
                  </View>
                  <Text style={s.modalEff}>{item.effetto}</Text>
                  {errore && <Text style={s.erroreTxt}>⚠️ {errore}</Text>}

                  <View style={s.btnGroup}>
                    {item.tipo_uso === "Equipaggia" && (
                      <TouchableOpacity style={s.btnEquip} onPress={() => equipItem(item, slotIdx)}>
                        <Text style={s.btnTxt}>⚔️ Equipaggia</Text>
                      </TouchableOpacity>
                    )}
                    {item.consumabile && (
                      <TouchableOpacity style={s.btnUsa} onPress={() => usaItem(item, slotIdx)}>
                        <Text style={s.btnTxt}>✨ Usa</Text>
                      </TouchableOpacity>
                    )}
                    {slot && (
                      <TouchableOpacity
                        style={[s.btnAssicura, slot.assicurato && s.btnAssicuraActive]}
                        onPress={() => toggleAssicura(slotIdx)}
                      >
                        <Text style={s.btnTxt}>{slot.assicurato ? "🛡️ Assicurato" : "🛡️ Assicura (100 🪙/mese)"}</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity style={s.btnButta} onPress={() => buttaItem(slotIdx)}>
                      <Text style={[s.btnTxt, { color: ROSSO }]}>🗑️ Butta</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity style={s.closeBtn} onPress={() => setItemSel(null)}>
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
  container:        { flex: 1, backgroundColor: BG },
  centered:         { flex: 1, backgroundColor: BG, alignItems: "center", justifyContent: "center" },
  vuoto:            { color: DIM, fontSize: norm(14) },
  header:           { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(14), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  headerTitle:      { color: GOLD, fontSize: norm(16), fontWeight: "700" },
  headerSub:        { color: DIM, fontSize: norm(11) },
  emptyBox:         { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyIcon:        { fontSize: 64 },
  emptyTxt:         { color: DIM, fontSize: norm(14) },
  emptyHint:        { color: "#333", fontSize: norm(12) },
  grid:             { padding: norm(12), flexDirection: "row", flexWrap: "wrap", gap: norm(10), paddingBottom: norm(80) },
  card:             { width: "29%", backgroundColor: PANEL, borderRadius: 10, borderWidth: 1.5, padding: norm(10), alignItems: "center", gap: 4 },
  cardEmoji:        { fontSize: norm(26) },
  cardNome:         { color: TEXT, fontSize: norm(9), textAlign: "center" },
  raritaBadge:      { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  raritaTxt:        { fontSize: norm(8), fontWeight: "700" },
  qta:              { color: GOLD, fontSize: norm(11), fontWeight: "700" },
  assicuratoBadge:  { position: "absolute", top: 4, right: 4, fontSize: 10 },
  overlay:          { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "flex-end" },
  modal:            { backgroundColor: "#111", borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderColor: BORDER, padding: norm(20), gap: norm(12) },
  modalHeader:      { flexDirection: "row", alignItems: "center", gap: norm(12) },
  modalEmoji:       { fontSize: norm(32) },
  modalTitle:       { fontSize: norm(16), fontWeight: "700" },
  modalRarita:      { color: DIM, fontSize: norm(11), marginTop: 2 },
  modalEff:         { color: "#aaa", fontSize: norm(13), backgroundColor: "#1A1A1A", padding: norm(10), borderRadius: 8 },
  erroreTxt:        { color: ROSSO, fontSize: norm(12), textAlign: "center" },
  btnGroup:         { gap: norm(8) },
  btnEquip:         { backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", padding: norm(12), alignItems: "center" },
  btnUsa:           { backgroundColor: "#2ECC71" + "20", borderRadius: 8, borderWidth: 1, borderColor: "#2ECC71" + "50", padding: norm(12), alignItems: "center" },
  btnAssicura:      { backgroundColor: "#3498DB" + "20", borderRadius: 8, borderWidth: 1, borderColor: "#3498DB" + "50", padding: norm(12), alignItems: "center" },
  btnAssicuraActive:{ backgroundColor: "#3498DB" + "40" },
  btnButta:         { backgroundColor: ROSSO + "10", borderRadius: 8, borderWidth: 1, borderColor: ROSSO + "30", padding: norm(12), alignItems: "center" },
  btnTxt:           { color: TEXT, fontWeight: "600", fontSize: norm(13) },
  closeBtn:         { backgroundColor: "#1A1A1A", borderRadius: 8, padding: norm(12), alignItems: "center" },
  closeBtnTxt:      { color: DIM, fontSize: norm(13) },
});
