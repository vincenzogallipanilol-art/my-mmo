  import React, { useState, useEffect } from "react";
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

  const BG     = "#0A0A0A";
  const PANEL  = "#111111";
  const GOLD   = "#D4AF37";
  const BORDER = "rgba(212,175,55,0.25)";
  const TEXT   = "#F5F5F5";
  const DIM    = "#666";
  const ROSSO  = "#E74C3C";
  const VERDE  = "#27AE60";
  const BLU    = "#3498DB";

  export default function Borsa() {
    const { personaggio, aggiornaStat } = useAuth();
    const [itemSel, setItemSel]   = useState<Item | null>(null);
    const [slotIdx, setSlotIdx]   = useState<number>(-1);
    const [errore, setErrore]     = useState<string | null>(null);

    if (!personaggio) return null;
    const p = personaggio;

    // DEBUG: Scommenta questi log se non vedi gli oggetti per controllare la corrispondenza ID
    /*
    useEffect(() => {
      console.log("Inventario PG su Firestore:", p.inventario);
      console.log("Primi 3 ID nel Database Locale (ITEMS):", ITEMS.slice(0,3).map(i => i.id));
    }, [p.inventario]);
    */

    // --- LOGICA EQUIPAGGIAMENTO ---
    async function equipItem(item: Item, idx: number) {
      setErrore(null);
      if (item.consumabile || item.slot_item === "SLOT_CONSUMABILE") {
        setErrore("Usa questo oggetto invece di equipaggiarlo.");
        return;
      }

      // Usiamo slot_item che è il campo corretto del tuo CSV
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

    // --- LOGICA USO CONSUMABILE ---
    async function usaItem(item: Item, idx: number) {
      const updates: any = {};
      if (item.bonus_hp) updates.hp = Math.min((p.hp || 0) + item.bonus_hp, p.hpMax || 100);
      if (item.bonus_man) updates.mp = Math.min((p.mp || 0) + item.bonus_man, p.mpMax || 50);

      const newInv = [...p.inventario];
      const slot = newInv[idx];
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
        <View style={s.header}>
          <View>
            <Text style={s.headerTitle}>🎒 Borsa</Text>
            <Text style={s.headerSub}>{p.inventario?.length || 0} oggetti trasportati</Text>
          </View>
          <Ionicons name="briefcase" size={norm(20)} color={GOLD} />
        </View>

        {!p.inventario || p.inventario.length === 0 ? (
          <View style={s.emptyBox}>
            <Ionicons name="cube-outline" size={norm(48)} color="#1A1A1A" />
            <Text style={s.emptyTxt}>Lo zaino è vuoto</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={s.grid}>
            {p.inventario.map((slot, idx) => {
              // TROVA L'ITEM: slot.id_item deve corrispondere all'ID del documento Firestore
              const item = ITEMS.find((i) => i.id === slot.id_item);

              if (!item) return null;

              const raritaColor = RARITA_COLOR[item.rarita as keyof typeof RARITA_COLOR] || "#FFF";

              return (
                <TouchableOpacity
                  key={idx}
                  style={[s.card, { borderColor: raritaColor + "40" }]}
                  onPress={() => { setItemSel(item); setSlotIdx(idx); setErrore(null); }}
                >
                  <Text style={s.cardEmoji}>{item.emoji || "📦"}</Text>
                  <Text style={s.cardNome} numberOfLines={1}>{item.nome}</Text>
                  <View style={s.cardFooter}>
                    <Text style={s.qtaTxt}>x{slot.quantita}</Text>
                    <View style={[s.raritaDot, { backgroundColor: raritaColor }]} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <Modal visible={!!itemSel} transparent animationType="fade">
          <View style={s.overlay}>
            <View style={s.modal}>
              {itemSel && (() => {
                const item = itemSel;
                const raritaColor = RARITA_COLOR[item.rarita as keyof typeof RARITA_COLOR] || GOLD;
                return (
                  <>
                    <View style={s.modalHeader}>
                      <View style={[s.modalAvatar, { borderColor: raritaColor }]}>
                        <Text style={{ fontSize: norm(28) }}>{item.emoji || "📦"}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.modalTitle, { color: raritaColor }]}>{item.nome.toUpperCase()}</Text>
                        <Text style={s.modalSubInfo}>{item.rarita} · {item.categoria}</Text>
                      </View>
                    </View>

                    <View style={s.descBox}>
                      <Text style={s.modalEffText}>{item.descrizione || "Nessuna descrizione disponibile."}</Text>
                      <View style={s.bonusGrid}>
                          {item.bonus_for > 0 && <Text style={s.bonusTxt}>STR +{item.bonus_for}</Text>}
                          {item.bonus_vel > 0 && <Text style={s.bonusTxt}>SPD +{item.bonus_vel}</Text>}
                          {item.bonus_int > 0 && <Text style={s.bonusTxt}>INT +{item.bonus_int}</Text>}
                          {item.bonus_hp > 0 && <Text style={s.bonusTxt}>HP +{item.bonus_hp}</Text>}
                      </View>
                    </View>

                    {errore && <Text style={s.erroreTxt}>⚠️ {errore}</Text>}

                    <View style={s.btnGroup}>
                      {(!item.consumabile && item.slot_item !== "SLOT_CONSUMABILE") && (
                        <TouchableOpacity style={s.btnAction} onPress={() => equipItem(item, slotIdx)}>
                          <Text style={s.btnActionTxt}>EQUIPAGGIA</Text>
                        </TouchableOpacity>
                      )}
                      {(item.consumabile || item.slot_item === "SLOT_CONSUMABILE") && (
                        <TouchableOpacity style={[s.btnAction, { borderColor: VERDE }]} onPress={() => usaItem(item, slotIdx)}>
                          <Text style={[s.btnActionTxt, { color: VERDE }]}>USA OGGETTO</Text>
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
      </View>
    );
  }

  // ... (Stili invariati come nel tuo codice)
  const s = StyleSheet.create({
      container:    { flex: 1, backgroundColor: BG },
      header:       { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(16), backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: BORDER },
      headerTitle:  { color: GOLD, fontSize: norm(16), fontWeight: "900", letterSpacing: 1 },
      headerSub:    { color: DIM, fontSize: norm(11), fontWeight: "700" },
      grid:         { padding: norm(16), flexDirection: "row", flexWrap: "wrap", gap: norm(10), paddingBottom: norm(40) },
      card:         { width: "31.2%", backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, padding: norm(10), alignItems: "center", gap: norm(6) },
      cardEmoji:    { fontSize: norm(24) },
      cardNome:     { color: TEXT, fontSize: norm(10), fontWeight: "700", textAlign: "center" },
      cardFooter:   { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", marginTop: 2 },
      qtaTxt:       { color: GOLD, fontSize: norm(9), fontWeight: "800" },
      raritaDot:    { width: 6, height: 6, borderRadius: 3 },
      emptyBox:     { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
      emptyTxt:     { color: DIM, fontSize: norm(14), fontWeight: "700" },
      overlay:      { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", padding: norm(20) },
      modal:        { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: norm(20), gap: norm(16) },
      modalHeader:  { flexDirection: "row", alignItems: "center", gap: norm(12) },
      modalAvatar:  { width: norm(50), height: norm(50), borderRadius: 8, backgroundColor: "#000", alignItems: "center", justifyContent: "center", borderWidth: 1 },
      modalTitle:   { fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5 },
      modalSubInfo: { color: DIM, fontSize: norm(11), fontWeight: "700", marginTop: 2 },
      descBox:      { backgroundColor: "#000", padding: norm(12), borderRadius: 8, borderWidth: 1, borderColor: "#1A1A1A" },
      modalEffText: { color: "#aaa", fontSize: norm(12), textAlign: "center", marginBottom: 10 },
      bonusGrid:    { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
      bonusTxt:     { color: VERDE, fontSize: norm(10), fontWeight: 'bold' },
      erroreTxt:    { color: ROSSO, fontSize: norm(11), fontWeight: "700", textAlign: "center" },
      btnGroup:     { gap: norm(8) },
      btnAction:    { padding: norm(12), borderRadius: 8, borderWidth: 1, borderColor: GOLD, alignItems: "center" },
      btnActionTxt: { color: GOLD, fontWeight: "800", fontSize: norm(11), letterSpacing: 1 },
      closeBtn:     { padding: norm(12), alignItems: "center", marginTop: norm(4) },
      closeBtnTxt:  { color: DIM, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },
  });