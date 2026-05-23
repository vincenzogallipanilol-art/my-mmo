import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  PixelRatio,
  Modal,
  Alert,
} from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR, SLOT_MAP } from "@/lib/data/items";
import type { Item, EquipSlots } from "@/lib/data/items";
import { Ionicons } from "@expo/vector-icons";
import type { Personaggio } from "@/lib/firestore";

import StatsTab from "components/Eroe/StatsTab";
import ElementiTab from "components/Eroe/ElementTab";
import EquipTab from "components/Eroe/EquipTab";
import InventoryTab, { formatBonus } from "components/Eroe/InventoryTab";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG    = "#0A0A0A";
const PANEL = "#111111";
const GOLD  = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT  = "#F5F5F5";
const DIM   = "#666";
const ROSSO = "#E74C3C";
const VERDE = "#27AE60";

type SubTab = "stats" | "equip" | "elementi" | "Inventario";

export default function Eroe() {
  const { personaggio, aggiornaStat } = useAuth();
  const [tab, setTab] = useState<SubTab>("stats");
  const [itemSel, setItemSel] = useState<Item | null>(null);
  const [slotIdxSel, setSlotIdx] = useState<number>(-1);
  const [comingSoon, setComingSoon] = useState(false);

  const [equipSlotModal, setEquipSlotModal] = useState<{
    key: keyof EquipSlots;
    label: string;
    categoryFilter: string;
  } | null>(null);

  const [equipItemModal, setEquipItemModal] = useState<{
    item: Item;
    slotKey: keyof EquipSlots;
  } | null>(null);

  const [quickSlotModal, setQuickSlotModal] = useState<number | null>(null);

  const [quickItemModal, setQuickItemModal] = useState<{
    item: Item;
    slotIndex: number;
  } | null>(null);

  const [abilitaModal, setAbilitaModal] = useState<{
    nome: string;
    descrizione: string;
  } | null>(null);

  if (!personaggio) return <View style={s.container} />;

  const p = personaggio;
  const tabs: { id: SubTab; label: string; icon: any }[] = [
    { id: "stats",    label: "Stats",    icon: "analytics" },
    { id: "equip",    label: "Equip",    icon: "shield"    },
    { id: "elementi", label: "Elementi", icon: "flame"     },
    { id: "Inventario",    label: "Inventario",    icon: "briefcase" },
  ];

  // ── Equipaggia ──
  async function equipItem(item: Item, invIdx: number) {
    if (
      item.slot_equip === "SLOT_CONSUMABILE" ||
      item.slot_equip === "Slot_Consumabile" ||
      item.slot_equip === "Slot_Magia" ||
      item.slot_equip === "SLOT_ZAINO"
    ) return;

    const slotKey = SLOT_MAP[item.slot_equip];
    if (!slotKey) {
      console.warn(`SLOT_MAP mancante per slot_equip: "${item.slot_equip}" (item: ${item.nome})`);
      return;
    }

    const newEquip: EquipSlots = { ...p.equip };
    let newInv = [...p.inventario];

    if (item.tipo_mano === "2H") {
      const oldSx = newEquip["Arma_Sx"];
      if (oldSx) {
        const idxSx = newInv.findIndex((s) => s.id_item === oldSx);
        if (idxSx >= 0) newInv[idxSx] = { ...newInv[idxSx], quantita: newInv[idxSx].quantita + 1 };
        else newInv.push({ id_item: oldSx, quantita: 1, assicurato: false });
      }
      newEquip["Arma_Sx"] = null;
      newEquip["Arma_Dx"] = item.id;
    } else {
      const oldId = newEquip[slotKey];
      if (oldId) {
        const idxOld = newInv.findIndex((s) => s.id_item === oldId);
        if (idxOld >= 0) newInv[idxOld] = { ...newInv[idxOld], quantita: newInv[idxOld].quantita + 1 };
        else newInv.push({ id_item: oldId, quantita: 1, assicurato: false });
      }
      newEquip[slotKey] = item.id;
    }

    const slot = newInv[invIdx];
    if (slot.quantita <= 1) newInv.splice(invIdx, 1);
    else newInv[invIdx] = { ...slot, quantita: slot.quantita - 1 };

    await aggiornaStat({ equip: newEquip, inventario: newInv });
    setEquipSlotModal(null);
    setItemSel(null);
  }

  async function desequipaItem(slotKey: keyof EquipSlots) {
    const itemId = p.equip[slotKey];
    if (!itemId) return;
    const newEquip: EquipSlots = { ...p.equip, [slotKey]: null };
    const newInv = [...p.inventario];
    const idx = newInv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0) newInv[idx] = { ...newInv[idx], quantita: newInv[idx].quantita + 1 };
    else newInv.push({ id_item: itemId, quantita: 1, assicurato: false });
    await aggiornaStat({ equip: newEquip, inventario: newInv });
    setEquipItemModal(null);
  }

  async function vendiItem(item: Item, invIdx: number) {
    Alert.alert("Vendi", `Ricevi ${item.prezzo_oro} Ag per ${item.nome}?`, [
      { text: "Annulla", style: "cancel" },
      {
        text: "Vendi",
        onPress: async () => {
          const newInv = [...p.inventario];
          const slot = newInv[invIdx];
          if (slot.quantita <= 1) newInv.splice(invIdx, 1);
          else newInv[invIdx] = { ...slot, quantita: slot.quantita - 1 };
          await aggiornaStat({ inventario: newInv, argento: p.argento + item.prezzo_oro });
          setItemSel(null);
          setEquipItemModal(null);
          setQuickItemModal(null);
        },
      },
    ]);
  }

  async function vendiEquipItem(slotKey: keyof EquipSlots) {
    const itemId = p.equip[slotKey];
    if (!itemId) return;
    const item = ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    Alert.alert("Vendi", `Ricevi ${item.prezzo_oro} Ag per ${item.nome}?`, [
      { text: "Annulla", style: "cancel" },
      {
        text: "Vendi",
        onPress: async () => {
          const newEquip: EquipSlots = { ...p.equip, [slotKey]: null };
          await aggiornaStat({ equip: newEquip, argento: p.argento + item.prezzo_oro });
          setEquipItemModal(null);
        },
      },
    ]);
  }

  function isMigliore(item: Item): boolean {
    const slotKey = SLOT_MAP[item.slot_equip];
    if (!slotKey) return false;
    const equipId = p.equip[slotKey];
    if (!equipId) return true;
    const equipItem = ITEMS.find((i) => i.id === equipId);
    if (!equipItem) return true;
    const bonusNew = (item.bonus_for ?? 0) + (item.bonus_int ?? 0) + (item.bonus_vel ?? 0) + (item.bonus_res ?? 0) + (item.bonus_luk ?? 0);
    const bonusOld = (equipItem.bonus_for ?? 0) + (equipItem.bonus_int ?? 0) + (equipItem.bonus_vel ?? 0) + (equipItem.bonus_res ?? 0) + (equipItem.bonus_luk ?? 0);
    return bonusNew > bonusOld;
  }

  function getInventarioPerSlot(categoryFilter: string): Array<{ item: Item; invIdx: number }> {
    const cat = categoryFilter.toUpperCase().trim();
    return p.inventario
      .map((slot, idx) => ({
        item: ITEMS.find((i) => i.id === slot.id_item) ?? null,
        invIdx: idx,
      }))
      .filter((x): x is { item: Item; invIdx: number } =>
        x.item !== null && x.item.categoria.toUpperCase().trim() === cat
      );
  }

  function getConsumabili(): Array<{ item: Item; invIdx: number }> {
    return p.inventario
      .map((slot, idx) => ({
        item: ITEMS.find((i) => i.id === slot.id_item) ?? null,
        invIdx: idx,
      }))
      .filter((x): x is { item: Item; invIdx: number } =>
        x.item !== null && x.item.consumabile === true
      );
  }

  const quickSlots: (string | null)[] = [
    p.quick_slots?.[0] ?? null,
    p.quick_slots?.[1] ?? null,
    p.quick_slots?.[2] ?? null,
  ];

  async function setQuickSlot(slotIndex: number, itemId: string) {
    const newQuick = [...quickSlots];
    newQuick[slotIndex] = itemId;
    await aggiornaStat({ quick_slots: newQuick } as any);
    setQuickSlotModal(null);
  }

  async function removeQuickSlot(slotIndex: number) {
    const newQuick = [...quickSlots];
    newQuick[slotIndex] = null;
    await aggiornaStat({ quick_slots: newQuick } as any);
    setQuickItemModal(null);
  }

  return (
    <View style={s.container}>

      {/* ══ TAB BAR ══ */}
      <View style={s.tabBar}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[s.tabBtn, tab === t.id && s.tabBtnActive]}
            onPress={() => setTab(t.id)}
          >
            <Ionicons name={t.icon} size={norm(15)} color={tab === t.id ? GOLD : DIM} />
            <Text style={[s.tabBtnTxt, tab === t.id && s.tabBtnTxtActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        {tab === "stats"    && <StatsTab personaggio={p} />}
        {tab === "elementi" && <ElementiTab personaggio={p} />}
        {tab === "equip"    && (
          <EquipTab
            personaggio={p}
            quickSlots={quickSlots}
            onOpenEquipSlot={setEquipSlotModal}
            onOpenEquipItem={setEquipItemModal}
            onOpenQuickSlot={setQuickSlotModal}
            onOpenQuickItem={setQuickItemModal}
            onOpenAbilita={setAbilitaModal}
          />
        )}
        {tab === "Inventario" && (
          <InventoryTab
            personaggio={p}
            onSelectItem={(item, idx) => { setItemSel(item); setSlotIdx(idx); }}
          />
        )}
      </ScrollView>

      {/* ══ MODAL SCHEDA OGGETTO (dal Inventario) ══ */}
      <Modal visible={!!itemSel} transparent animationType="fade" onRequestClose={() => setItemSel(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {itemSel && (() => {
              const item = itemSel;
              const rc = RARITA_COLOR[item.rarita];
              const migliore = isMigliore(item);
              return (
                <>
                  <View style={[s.modalAvatarBig, { borderColor: rc }]}>
                    <Text style={{ fontSize: norm(40) }}>{item.emoji}</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: norm(6) }}>
                    <Text style={[s.modalTitle, { color: rc }]}>{item.nome.toUpperCase()}</Text>
                    {migliore && <Text style={{ color: VERDE, fontSize: norm(16), fontWeight: "900" }}>↑</Text>}
                  </View>
                  <Text style={s.modalSub}>{item.rarita} · {item.categoria}</Text>
                  <View style={s.modalStatsBox}>
                    <Text style={s.modalStatsLabel}>STATISTICHE</Text>
                    <Text style={s.modalStatsTxt}>{formatBonus(item)}</Text>
                    <Text style={s.modalStatsLabel}>EFFETTO</Text>
                    <Text style={s.modalStatsTxt}>{item.effetto || "—"}</Text>
                    <Text style={s.modalStatsLabel}>VALORE</Text>
                    <Text style={[s.modalStatsTxt, { color: GOLD }]}>{item.prezzo_oro} Argento</Text>
                  </View>
                  <View style={s.modalBtnRow}>
                    <TouchableOpacity style={[s.modalBtn, { borderColor: ROSSO }]} onPress={() => vendiItem(item, slotIdxSel)}>
                      <Text style={[s.modalBtnTxt, { color: ROSSO }]}>VENDI</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[s.modalBtn, { borderColor: DIM }]} onPress={() => Alert.alert("Potenzia", "In arrivo.")}>
                      <Text style={[s.modalBtnTxt, { color: DIM }]}>POTENZIA</Text>
                    </TouchableOpacity>
                    {SLOT_MAP[item.slot_equip] && (
                      <TouchableOpacity
                        style={[s.modalBtn, { borderColor: GOLD, backgroundColor: GOLD + "18" }]}
                        onPress={() => equipItem(item, slotIdxSel)}
                      >
                        <Text style={[s.modalBtnTxt, { color: GOLD }]}>EQUIPAGGIA</Text>
                      </TouchableOpacity>
                    )}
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

      {/* ══ MODAL SELEZIONE OGGETTO PER SLOT EQUIP ══ */}
      <Modal visible={!!equipSlotModal} transparent animationType="slide" onRequestClose={() => setEquipSlotModal(null)}>
        <View style={s.overlay}>
          <View style={[s.modal, { maxHeight: "80%" }]}>
            {equipSlotModal && (
              <>
                <Text style={s.modalTitle}>Scegli {equipSlotModal.label}</Text>
                <Text style={[s.modalSub, { marginBottom: norm(12) }]}>
                  Categoria: {equipSlotModal.categoryFilter}
                </Text>
                <ScrollView>
                  {getInventarioPerSlot(equipSlotModal.categoryFilter).length === 0 ? (
                    <Text style={[s.modalSub, { textAlign: "center", padding: norm(20) }]}>
                      Nessun oggetto compatibile nella Inventario.
                    </Text>
                  ) : (
                    getInventarioPerSlot(equipSlotModal.categoryFilter).map(({ item, invIdx }) => {
                      const rc = RARITA_COLOR[item.rarita];
                      const migliore = isMigliore(item);
                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={[m.pickRow, { borderColor: rc }]}
                          onPress={() => equipItem(item, invIdx)}
                        >
                          <Text style={{ fontSize: norm(24), marginRight: norm(10) }}>{item.emoji}</Text>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: norm(4) }}>
                              <Text style={[m.pickNome, { color: rc }]}>{item.nome}</Text>
                              {migliore && <Text style={{ color: VERDE, fontWeight: "900", fontSize: norm(13) }}>↑</Text>}
                            </View>
                            <Text style={m.pickBonus}>{formatBonus(item)}</Text>
                          </View>
                          <Text style={[m.pickRarita, { color: rc }]}>{item.rarita}</Text>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
                <TouchableOpacity style={s.closeBtn} onPress={() => setEquipSlotModal(null)}>
                  <Text style={s.closeBtnTxt}>CHIUDI</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ══ MODAL DETTAGLIO SLOT EQUIP PIENO ══ */}
      <Modal visible={!!equipItemModal} transparent animationType="fade" onRequestClose={() => setEquipItemModal(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {equipItemModal && (() => {
              const { item, slotKey } = equipItemModal;
              const rc = RARITA_COLOR[item.rarita];
              return (
                <>
                  <View style={[s.modalAvatarBig, { borderColor: rc }]}>
                    <Text style={{ fontSize: norm(40) }}>{item.emoji}</Text>
                  </View>
                  <Text style={[s.modalTitle, { color: rc }]}>{item.nome.toUpperCase()}</Text>
                  <Text style={s.modalSub}>{item.rarita} · {item.categoria}</Text>
                  <View style={s.modalStatsBox}>
                    <Text style={s.modalStatsLabel}>STATISTICHE</Text>
                    <Text style={s.modalStatsTxt}>{formatBonus(item)}</Text>
                    <Text style={s.modalStatsLabel}>EFFETTO</Text>
                    <Text style={s.modalStatsTxt}>{item.effetto || "—"}</Text>
                    <Text style={s.modalStatsLabel}>VALORE</Text>
                    <Text style={[s.modalStatsTxt, { color: GOLD }]}>{item.prezzo_oro} Argento</Text>
                  </View>
                  <View style={s.modalBtnRow}>
                    <TouchableOpacity style={[s.modalBtn, { borderColor: "#888" }]} onPress={() => desequipaItem(slotKey)}>
                      <Text style={[s.modalBtnTxt, { color: "#888" }]}>DESEQUIPA</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[s.modalBtn, { borderColor: DIM }]} onPress={() => Alert.alert("Potenzia", "In arrivo.")}>
                      <Text style={[s.modalBtnTxt, { color: DIM }]}>POTENZIA</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[s.modalBtn, { borderColor: ROSSO }]} onPress={() => vendiEquipItem(slotKey)}>
                      <Text style={[s.modalBtnTxt, { color: ROSSO }]}>VENDI</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity style={s.closeBtn} onPress={() => setEquipItemModal(null)}>
                    <Text style={s.closeBtnTxt}>CHIUDI</Text>
                  </TouchableOpacity>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      {/* ══ MODAL SELEZIONE OGGETTO RAPIDO ══ */}
      <Modal visible={quickSlotModal !== null} transparent animationType="slide" onRequestClose={() => setQuickSlotModal(null)}>
        <View style={s.overlay}>
          <View style={[s.modal, { maxHeight: "80%" }]}>
            <Text style={s.modalTitle}>Oggetto Rapido</Text>
            <Text style={[s.modalSub, { marginBottom: norm(12) }]}>Consumabili disponibili</Text>
            <ScrollView>
              {getConsumabili().length === 0 ? (
                <Text style={[s.modalSub, { textAlign: "center", padding: norm(20) }]}>
                  Nessun consumabile nella Inventario.
                </Text>
              ) : (
                getConsumabili().map(({ item }) => {
                  const rc = RARITA_COLOR[item.rarita];
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[m.pickRow, { borderColor: rc }]}
                      onPress={() => setQuickSlot(quickSlotModal!, item.id)}
                    >
                      <Text style={{ fontSize: norm(24), marginRight: norm(10) }}>{item.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[m.pickNome, { color: rc }]}>{item.nome}</Text>
                        <Text style={m.pickBonus}>{formatBonus(item)}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
            <TouchableOpacity style={s.closeBtn} onPress={() => setQuickSlotModal(null)}>
              <Text style={s.closeBtnTxt}>CHIUDI</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL DETTAGLIO OGGETTO RAPIDO ══ */}
      <Modal visible={!!quickItemModal} transparent animationType="fade" onRequestClose={() => setQuickItemModal(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {quickItemModal && (() => {
              const { item, slotIndex } = quickItemModal;
              const rc = RARITA_COLOR[item.rarita];
              return (
                <>
                  <View style={[s.modalAvatarBig, { borderColor: rc }]}>
                    <Text style={{ fontSize: norm(40) }}>{item.emoji}</Text>
                  </View>
                  <Text style={[s.modalTitle, { color: rc }]}>{item.nome.toUpperCase()}</Text>
                  <Text style={s.modalSub}>{item.rarita} · Consumabile</Text>
                  <View style={s.modalStatsBox}>
                    <Text style={s.modalStatsLabel}>EFFETTO</Text>
                    <Text style={s.modalStatsTxt}>{item.effetto || "—"}</Text>
                    <Text style={s.modalStatsLabel}>VALORE</Text>
                    <Text style={[s.modalStatsTxt, { color: GOLD }]}>{item.prezzo_oro} Argento</Text>
                  </View>
                  <View style={s.modalBtnRow}>
                    <TouchableOpacity style={[s.modalBtn, { borderColor: "#888" }]} onPress={() => removeQuickSlot(slotIndex)}>
                      <Text style={[s.modalBtnTxt, { color: "#888" }]}>RIMUOVI</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[s.modalBtn, { borderColor: ROSSO }]}
                      onPress={() => {
                        const invIdx = p.inventario.findIndex((x) => x.id_item === item.id);
                        if (invIdx >= 0) vendiItem(item, invIdx);
                      }}
                    >
                      <Text style={[s.modalBtnTxt, { color: ROSSO }]}>VENDI</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity style={s.closeBtn} onPress={() => setQuickItemModal(null)}>
                    <Text style={s.closeBtnTxt}>CHIUDI</Text>
                  </TouchableOpacity>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      {/* ══ MODAL INFO ABILITÀ RAZZIALE ══ */}
      <Modal visible={!!abilitaModal} transparent animationType="fade" onRequestClose={() => setAbilitaModal(null)}>
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setAbilitaModal(null)}>
          <View style={s.comingSoonModal}>
            <Text style={{ fontSize: norm(32) }}>⚡</Text>
            <Text style={[s.comingSoonTitle, { fontSize: norm(16) }]}>{abilitaModal?.nome ?? ""}</Text>
            <View style={{ height: 1, backgroundColor: BORDER, width: "100%", marginVertical: norm(8) }} />
            <Text style={s.comingSoonSub}>{abilitaModal?.descrizione ?? ""}</Text>
            <Text style={s.comingSoonHint}>Tocca per chiudere</Text>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ══ MODAL COMING SOON ══ */}
      <Modal visible={comingSoon} transparent animationType="fade" onRequestClose={() => setComingSoon(false)}>
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setComingSoon(false)}>
          <View style={s.comingSoonModal}>
            <Text style={{ fontSize: norm(36) }}>🏆</Text>
            <Text style={s.comingSoonTitle}>COMING SOON</Text>
            <Text style={s.comingSoonSub}>Questa funzionalità sarà disponibile in un prossimo aggiornamento.</Text>
            <Text style={s.comingSoonHint}>Tocca per chiudere</Text>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ── Stili modal pick-row ──
const m = StyleSheet.create({
  pickRow: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#0D0D0D",
    borderRadius: norm(10), borderWidth: 1, padding: norm(12), marginBottom: norm(6),
  },
  pickNome:   { fontSize: norm(13), fontWeight: "700" },
  pickBonus:  { color: DIM, fontSize: norm(10), marginTop: 2 },
  pickRarita: { fontSize: norm(9), fontWeight: "800" },
});

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  tabBar:          { flexDirection: "row", backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  tabBtn:          { flex: 1, paddingVertical: norm(10), alignItems: "center", gap: 2 },
  tabBtnActive:    { borderBottomWidth: 2, borderBottomColor: GOLD },
  tabBtnTxt:       { color: DIM, fontSize: norm(9), fontWeight: "700", textTransform: "uppercase" },
  tabBtnTxtActive: { color: GOLD },

  scroll:        { flex: 1 },
  scrollContent: { padding: norm(14), paddingBottom: norm(50) },

  overlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.88)",
    justifyContent: "center", alignItems: "center", padding: norm(20),
  },
  modal: {
    backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER,
    padding: norm(20), width: "100%", maxHeight: "85%", gap: norm(10), alignItems: "center",
  },
  modalAvatarBig: {
    width: norm(80), height: norm(80), borderRadius: norm(12),
    backgroundColor: "#000", alignItems: "center", justifyContent: "center", borderWidth: 2,
  },
  modalTitle:      { fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5, textAlign: "center" },
  modalSub:        { color: DIM, fontSize: norm(11), fontWeight: "600", textAlign: "center" },
  modalStatsBox:   { backgroundColor: "#000", borderRadius: 8, padding: norm(12), width: "100%", gap: norm(4) },
  modalStatsLabel: { color: DIM, fontSize: norm(9), fontWeight: "800", letterSpacing: 1, marginTop: norm(4) },
  modalStatsTxt:   { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  modalBtnRow:     { flexDirection: "row", gap: norm(8), width: "100%", marginTop: norm(4) },
  modalBtn:        { flex: 1, borderWidth: 1, borderRadius: 8, paddingVertical: norm(12), alignItems: "center" },
  modalBtnTxt:     { fontWeight: "900", fontSize: norm(11), letterSpacing: 0.5 },
  closeBtn:        { paddingVertical: norm(10), alignItems: "center", width: "100%", marginTop: norm(4) },
  closeBtnTxt:     { color: DIM, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },

  comingSoonModal: {
    backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER,
    padding: norm(28), width: "100%", alignItems: "center", gap: norm(10),
  },
  comingSoonTitle: { color: GOLD, fontSize: norm(20), fontWeight: "900", letterSpacing: 3 },
  comingSoonSub:   { color: DIM, fontSize: norm(12), textAlign: "center", lineHeight: norm(18) },
  comingSoonHint:  { color: "#333", fontSize: norm(10), fontStyle: "italic", marginTop: norm(8) },
});