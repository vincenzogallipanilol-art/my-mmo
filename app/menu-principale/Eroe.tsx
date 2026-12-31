import React, { useEffect, useRef, useState } from "react";
import {
  Platform,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, SLOT_MAP, fetchItemsFromSupabase, getIconaItem, ricavoVendita } from "@/lib/data/items";
import type { Item, EquipSlots } from "@/lib/data/items";
import { Ionicons } from "@expo/vector-icons";
import type { Personaggio } from "@/lib/personaggi";

import { PannelloSegno } from "@/components/UI/PannelloSegno";
import StatsTab from "components/Eroe/StatsTab";
import ElementiTab from "components/Eroe/ElementTab";
import EquipTab from "components/Eroe/EquipTab";
import InventoryTab from "components/Eroe/InventoryTab";
import { isItemMigliore, usaConsumabile } from "@/components/Condivisi/Formulario";
import PopUp, { InfoPopUp, ComingSoonPopUp, ItemPickerPopUp } from "@/components/Condivisi/Pop-Up";
import type { ItemPickerEntry } from "@/components/Condivisi/Pop-Up";
import { norm, useOrizzontale } from "@/src/schermo";


const BG    = "#0A0A0A";
const PANEL = "#111111";
const GOLD  = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const DIM   = "#666";
const ROSSO = "#E74C3C";
const VERDE = "#27AE60";

type SubTab = "stats" | "equip" | "elementi" | "Inventario";

// Schermata dell'eroe con le sue schede
export default function Eroe() {
  const orizzontale = useOrizzontale();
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
    tipo?: string;
    livello?: number;
  } | null>(null);

  const [usato, setUsato] = useState<{ item: Item; testo: string } | null>(null); // esito dell'ultimo consumabile usato
  const inUso = useRef(false); // evita che un doppio tocco ne consumi due

  // Carica gli oggetti, così i vestiti iniziali si vedono anche senza essere passati dal negozio
  const [, setOggettiPronti] = useState(false);
  useEffect(() => { fetchItemsFromSupabase().then(() => setOggettiPronti(true)); }, []);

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
      item.slot_equip === "SLOT_MAGIA" ||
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

  // Usa un consumabile e mostra cosa è successo; se non serve non si consuma
  async function usaItem(item: Item) {
    if (inUso.current) return;
    inUso.current = true;
    const { modifiche, testo } = usaConsumabile(p, item);
    let esito = testo;
    try { if (modifiche) await aggiornaStat(modifiche); } catch { esito = "Connessione assente: riprova."; }
    inUso.current = false;
    setItemSel(null);
    setQuickItemModal(null);
    setUsato({ item, testo: esito });
  }

  // Vende un oggetto dell'inventario
  async function vendiItem(item: Item, invIdx: number) {
    const ricavo = ricavoVendita(item);
    const newInv = [...p.inventario];
    const slot   = newInv[invIdx];
    if (!slot) return;
    if (slot.quantita <= 1) newInv.splice(invIdx, 1);
    else newInv[invIdx] = { ...slot, quantita: slot.quantita - 1 };
    await aggiornaStat({ inventario: newInv, oro: p.oro + ricavo.oro, argento: p.argento + ricavo.argento });
    setItemSel(null);
    setEquipItemModal(null);
    setQuickItemModal(null);
    Alert.alert("Venduto!", `+${ricavo.testo} · ${item.nome}`);
  }

  // Vende un oggetto indossato, dopo la conferma
  async function vendiEquipItem(slotKey: keyof EquipSlots) {
    const itemId = p.equip[slotKey];
    if (!itemId) return;
    const item = ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    const ricavo = ricavoVendita(item);
    const domanda = `Ricevi ${ricavo.testo} per ${item.nome}?`;
    // Toglie l'oggetto dallo slot e accredita il ricavo
    const vendi = async () => {
      const newEquip: EquipSlots = { ...p.equip, [slotKey]: null };
      await aggiornaStat({ equip: newEquip, oro: p.oro + ricavo.oro, argento: p.argento + ricavo.argento });
      setEquipItemModal(null);
    };
    // Sul web Alert non mostra pulsanti: si usa la conferma del browser
    if (Platform.OS === "web") {
      if (window.confirm(domanda)) await vendi();
      return;
    }
    Alert.alert("Vendi", domanda, [
      { text: "Annulla", style: "cancel" },
      { text: "Vendi", onPress: vendi },
    ]);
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
            style={[s.tabBtn, orizzontale && s.tabBtnOrizzontale, tab === t.id && s.tabBtnActive]}
            onPress={() => setTab(t.id)}
          >
            <Ionicons name={t.icon} size={norm(15)} color={tab === t.id ? GOLD : DIM} />
            <Text style={[s.tabBtnTxt, tab === t.id && s.tabBtnTxtActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        {tab === "stats"    && <><PannelloSegno personaggio={p} /><StatsTab personaggio={p} /></>}
        {tab === "elementi" && <ElementiTab personaggio={p} aggiornaStat={aggiornaStat} />}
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

      {/* ══ POPUP SCHEDA OGGETTO (dal Inventario) ══ */}
      <PopUp
        visible={!!itemSel}
        item={itemSel}
        personaggio={p}
        slotKey={itemSel ? (SLOT_MAP[itemSel.slot_equip] as keyof EquipSlots | undefined) : undefined}
        onClose={() => setItemSel(null)}
        azioni={itemSel ? [
          ...(itemSel.consumabile ? [{ label: "USA", colore: VERDE, onPress: () => usaItem(itemSel) }] : []),
          { label: "VENDI",    colore: ROSSO, onPress: () => vendiItem(itemSel, slotIdxSel) },
          { label: "POTENZIA", colore: DIM,   onPress: () => Alert.alert("Potenzia", "In arrivo.") },
          ...(SLOT_MAP[itemSel.slot_equip]
            ? [{ label: "EQUIPAGGIA", colore: GOLD, onPress: () => equipItem(itemSel, slotIdxSel) }]
            : []
          ),
        ] : []}
      />

      {/* ══ PICKER SLOT EQUIP — da Pop-Up.tsx ══ */}
      <ItemPickerPopUp
        visible={!!equipSlotModal}
        titolo={equipSlotModal ? `Scegli ${equipSlotModal.label}` : ""}
        sottotitolo={equipSlotModal ? `Categoria: ${equipSlotModal.categoryFilter}` : undefined}
        items={equipSlotModal
          ? getInventarioPerSlot(equipSlotModal.categoryFilter).map(({ item, invIdx }) => {
              const sk = SLOT_MAP[item.slot_equip];
              const migliore = sk ? isItemMigliore(item, p.equip, sk) : false;
              return { item, invIdx, badge: migliore ? "↑" : undefined, badgeColor: VERDE };
            })
          : []}
        emptyMessage="Nessun oggetto compatibile nell'inventario."
        onSelect={(item, invIdx) => equipItem(item, invIdx!)}
        onClose={() => setEquipSlotModal(null)}
      />

      {/* ══ POPUP DETTAGLIO SLOT EQUIP PIENO ══ */}
      <PopUp
        visible={!!equipItemModal}
        item={equipItemModal?.item ?? null}
        onClose={() => setEquipItemModal(null)}
        azioni={equipItemModal ? [
          { label: "DESEQUIPA", colore: "#888", onPress: () => desequipaItem(equipItemModal.slotKey) },
          { label: "POTENZIA",  colore: DIM,   onPress: () => Alert.alert("Potenzia", "In arrivo.") },
          { label: "VENDI",     colore: ROSSO, onPress: () => vendiEquipItem(equipItemModal.slotKey) },
        ] : []}
      />

      {/* ══ PICKER OGGETTO RAPIDO — da Pop-Up.tsx ══ */}
      <ItemPickerPopUp
        visible={quickSlotModal !== null}
        titolo="Oggetto Rapido"
        sottotitolo="Consumabili disponibili"
        items={getConsumabili().map(({ item, invIdx }) => ({ item, invIdx }))}
        emptyMessage="Nessun consumabile nell'inventario."
        onSelect={(item) => setQuickSlot(quickSlotModal!, item.id)}
        onClose={() => setQuickSlotModal(null)}
      />

      {/* ══ POPUP DETTAGLIO OGGETTO RAPIDO ══ */}
      <PopUp
        visible={!!quickItemModal}
        item={quickItemModal?.item ?? null}
        onClose={() => setQuickItemModal(null)}
        azioni={quickItemModal ? [
          { label: "USA",     colore: VERDE,  onPress: () => usaItem(quickItemModal.item) },
          { label: "RIMUOVI", colore: "#888", onPress: () => removeQuickSlot(quickItemModal.slotIndex) },
          { label: "VENDI",   colore: ROSSO,  onPress: () => {
              const invIdx = p.inventario.findIndex((x) => x.id_item === quickItemModal.item.id);
              if (invIdx >= 0) vendiItem(quickItemModal.item, invIdx);
            },
          },
        ] : []}
      />

      {/* ══ POPUP INFO ABILITÀ RAZZIALE — da Pop-Up.tsx ══ */}
      <InfoPopUp
        visible={!!abilitaModal}
        titolo={abilitaModal?.nome ?? ""}
        descrizione={abilitaModal?.descrizione ?? ""}
        emoji="⚡"
        tipo={abilitaModal?.tipo}
        livello={abilitaModal?.livello}
        onClose={() => setAbilitaModal(null)}
      />

      {/* ══ ESITO DEL CONSUMABILE USATO — da Pop-Up.tsx ══ */}
      <InfoPopUp
        visible={!!usato}
        titolo={usato?.item.nome ?? ""}
        descrizione={usato?.testo ?? ""}
        emoji={usato ? getIconaItem(usato.item) : undefined}
        onClose={() => setUsato(null)}
      />

      {/* ══ POPUP COMING SOON — da Pop-Up.tsx ══ */}
      <ComingSoonPopUp
        visible={comingSoon}
        onClose={() => setComingSoon(false)}
      />
    </View>
  );
}


const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  tabBar:          { flexDirection: "row", backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  tabBtn:          { flex: 1, paddingVertical: norm(10), alignItems: "center", gap: 2 },
  tabBtnOrizzontale: { flexDirection: "row", justifyContent: "center", gap: norm(6), paddingVertical: norm(8) },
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
  modalTitle:  { fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5, textAlign: "center" },
  modalSub:    { color: DIM, fontSize: norm(11), fontWeight: "600", textAlign: "center" },
  closeBtn:    { paddingVertical: norm(10), alignItems: "center", width: "100%", marginTop: norm(4) },
  closeBtnTxt: { color: DIM, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },

});