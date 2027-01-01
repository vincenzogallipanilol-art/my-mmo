import React, { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, SLOT_MAP, fetchItemsFromSupabase, ricavoVendita } from "@/lib/data/items";
import type { Item, EquipSlots } from "@/lib/data/items";
import type { Personaggio } from "@/lib/personaggi";
import StatsTab from "@/components/Eroe/StatsTab";
import ElementiTab from "@/components/Eroe/ElementTab";
import EquipTab from "@/components/Eroe/EquipTab";
import InventoryTab from "@/components/Eroe/InventoryTab";
import { isItemMigliore, usaConsumabile } from "@/components/Condivisi/Formulario";
import PopUp, { ConfirmPopUp, InfoPopUp, ItemPickerPopUp } from "@/components/Condivisi/Pop-Up";
import { IconaMenu } from "@/components/UI/IconaMenu";
import { Disegno, M, Schede } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

type Zaino = Personaggio["inventario"];
type SubTab = "stats" | "equip" | "elementi" | "Inventario";

const LATO_ICONA = norm(24);
const SCHEDE: { id: SubTab; nome: string; icona: React.ReactNode }[] = [
  { id: "stats",      nome: "Stats",      icona: <IconaMenu voce="Eroe" lato={LATO_ICONA} attiva /> },
  { id: "equip",      nome: "Equip",      icona: <Disegno icona="para" lato={LATO_ICONA} /> },
  { id: "elementi",   nome: "Elementi",   icona: <Disegno icona="abilita" lato={LATO_ICONA} /> },
  { id: "Inventario", nome: "Inventario", icona: <IconaMenu voce="Store" lato={LATO_ICONA} attiva /> },
];

// Rimette nello zaino un oggetto tolto di dosso
function rimetti(zaino: Zaino, id: string | null | undefined): Zaino {
  if (!id) return zaino;
  if (zaino.some((x) => x.id_item === id)) {
    let fatto = false;
    return zaino.map((x) => (x.id_item === id && !fatto ? ((fatto = true), { ...x, quantita: x.quantita + 1 }) : x));
  }
  return [...zaino, { id_item: id, quantita: 1, assicurato: false }];
}

// Toglie dallo zaino un pezzo dell'oggetto nella posizione indicata
function togliUno(zaino: Zaino, idx: number): Zaino {
  return zaino.flatMap((x, i) => (i !== idx ? [x] : x.quantita > 1 ? [{ ...x, quantita: x.quantita - 1 }] : []));
}

// Schermata dell'eroe con le sue schede
export default function Eroe() {
  const { personaggio, aggiornaStat } = useAuth();
  const [tab, setTab] = useState<SubTab>("stats");
  const [itemSel, setItemSel] = useState<Item | null>(null);
  const [slotIdxSel, setSlotIdx] = useState<number>(-1);
  const [daPotenziare, setDaPotenziare] = useState<Item | null>(null); // oggetto di cui si spiega dove potenziarlo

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

  const [esito, setEsito] = useState<{ item: Item; testo: string } | null>(null); // cosa è successo usando o vendendo un oggetto
  const [daVendere, setDaVendere] = useState<{ item: Item; slotKey: keyof EquipSlots } | null>(null); // oggetto indossato in attesa di conferma
  const inUso = useRef(false); // evita che un doppio tocco ne consumi due

  // Carica gli oggetti, così i vestiti iniziali si vedono anche senza essere passati dal negozio
  const [, setOggettiPronti] = useState(false);
  useEffect(() => { fetchItemsFromSupabase().then(() => setOggettiPronti(true)); }, []);

  if (!personaggio) return <View style={s.container} />;

  const p = personaggio;

  // Indossa un oggetto; ciò che occupava il posto torna nello zaino. Un'arma a due mani libera anche lo scudo
  async function equipItem(item: Item, invIdx: number) {
    const slotKey = SLOT_MAP[item.slot_equip];
    if (!slotKey) return;
    const newEquip: EquipSlots = { ...p.equip, [slotKey]: item.id };
    let newInv = rimetti(p.inventario, p.equip[slotKey]);
    if (item.tipo_mano === "2H") {
      newInv = rimetti(newInv, p.equip.Arma_Sx);
      newEquip.Arma_Sx = null;
    }
    await aggiornaStat({ equip: newEquip, inventario: togliUno(newInv, invIdx) });
    setEquipSlotModal(null);
    setItemSel(null);
  }

  // Toglie un oggetto indossato e lo rimette nello zaino
  async function desequipaItem(slotKey: keyof EquipSlots) {
    if (!p.equip[slotKey]) return;
    await aggiornaStat({ equip: { ...p.equip, [slotKey]: null }, inventario: rimetti(p.inventario, p.equip[slotKey]) });
    setEquipItemModal(null);
  }

  // Usa un consumabile e mostra cosa è successo; se non serve non si consuma
  async function usaItem(item: Item) {
    if (inUso.current) return;
    inUso.current = true;
    const { modifiche, testo } = usaConsumabile(p, item);
    let messaggio = testo;
    try { if (modifiche) await aggiornaStat(modifiche); } catch { messaggio = "Connessione assente: riprova."; }
    inUso.current = false;
    setItemSel(null);
    setQuickItemModal(null);
    setEsito({ item, testo: messaggio });
  }

  // Vende un oggetto dello zaino e mostra il ricavo
  async function vendiItem(item: Item, invIdx: number) {
    if (!p.inventario[invIdx]) return;
    const ricavo = ricavoVendita(item);
    await aggiornaStat({ inventario: togliUno(p.inventario, invIdx), oro: p.oro + ricavo.oro, argento: p.argento + ricavo.argento });
    setItemSel(null);
    setQuickItemModal(null);
    setEsito({ item, testo: `Venduto: +${ricavo.testo}` });
  }

  // Vende un oggetto indossato, dopo la conferma
  async function vendiEquipItem() {
    if (!daVendere) return;
    const { item, slotKey } = daVendere, ricavo = ricavoVendita(item);
    setDaVendere(null);
    if (p.equip[slotKey] !== item.id) return;
    await aggiornaStat({ equip: { ...p.equip, [slotKey]: null }, oro: p.oro + ricavo.oro, argento: p.argento + ricavo.argento });
    setEsito({ item, testo: `Venduto: +${ricavo.testo}` });
  }

  // Spiega dove si potenzia un oggetto: si fa in fucina, non da qui
  function potenzia(item: Item) {
    setItemSel(null);
    setEquipItemModal(null);
    setDaPotenziare(item);
  }

  // Oggetti dello zaino adatti a un posto dell'equipaggiamento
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

  // Consumabili presenti nello zaino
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

  // Mette un consumabile in un posto rapido
  async function setQuickSlot(slotIndex: number, itemId: string) {
    const newQuick = [...quickSlots];
    newQuick[slotIndex] = itemId;
    await aggiornaStat({ quick_slots: newQuick } as any);
    setQuickSlotModal(null);
  }

  // Svuota un posto rapido
  async function removeQuickSlot(slotIndex: number) {
    const newQuick = [...quickSlots];
    newQuick[slotIndex] = null;
    await aggiornaStat({ quick_slots: newQuick } as any);
    setQuickItemModal(null);
  }

  return (
    <View style={s.container}>

      <Schede voci={SCHEDE} attiva={tab} cambia={setTab} />

      <ScrollView key={tab} style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        {tab === "stats"    && <StatsTab personaggio={p} />}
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
          ...(itemSel.consumabile ? [{ label: "Usa", colore: M.VERDE, onPress: () => usaItem(itemSel) }] : []),
          { label: "Vendi",    colore: M.ROSSO, onPress: () => vendiItem(itemSel, slotIdxSel) },
          { label: "Potenzia", colore: M.VIOLA,   onPress: () => potenzia(itemSel) },
          ...(SLOT_MAP[itemSel.slot_equip]
            ? [{ label: "Equipaggia", colore: P.GOLD, onPress: () => equipItem(itemSel, slotIdxSel) }]
            : []
          ),
        ] : []}
      />

      {/* ══ PICKER SLOT EQUIP — da Pop-Up.tsx ══ */}
      <ItemPickerPopUp
        visible={!!equipSlotModal}
        titolo={equipSlotModal ? `Scegli ${equipSlotModal.label}` : ""}
        sottotitolo="Oggetti adatti nello zaino"
        items={equipSlotModal
          ? getInventarioPerSlot(equipSlotModal.categoryFilter).map(({ item, invIdx }) => {
              const sk = SLOT_MAP[item.slot_equip];
              const migliore = sk ? isItemMigliore(item, p.equip, sk) : false;
              return { item, invIdx, badge: migliore ? "↑" : undefined, badgeColor: M.VERDE };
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
          { label: "Togli", colore: "#A89A7A", onPress: () => desequipaItem(equipItemModal.slotKey) },
          { label: "Potenzia",  colore: M.VIOLA,   onPress: () => potenzia(equipItemModal.item) },
          { label: "Vendi",     colore: M.ROSSO, onPress: () => { setDaVendere(equipItemModal); setEquipItemModal(null); } },
        ] : []}
      />

      {/* ══ PICKER OGGETTO RAPIDO — da Pop-Up.tsx ══ */}
      <ItemPickerPopUp
        visible={quickSlotModal !== null}
        titolo="Oggetto rapido"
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
          { label: "Usa",     colore: M.VERDE,  onPress: () => usaItem(quickItemModal.item) },
          { label: "Rimuovi", colore: "#A89A7A", onPress: () => removeQuickSlot(quickItemModal.slotIndex) },
          { label: "Vendi",   colore: M.ROSSO,  onPress: () => {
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

      {/* ══ ESITO DI UN OGGETTO USATO O VENDUTO ══ */}
      <InfoPopUp visible={!!esito} titolo={esito?.item.nome ?? ""} descrizione={esito?.testo ?? ""} item={esito?.item} onClose={() => setEsito(null)} />

      {/* ══ CONFERMA PRIMA DI VENDERE CIÒ CHE SI INDOSSA ══ */}
      <ConfirmPopUp
        visible={!!daVendere}
        titolo="Vuoi venderlo?"
        corpo={daVendere ? `Ricevi ${ricavoVendita(daVendere.item).testo} per ${daVendere.item.nome}.` : ""}
        labelConferma="Vendi"
        onConferma={vendiEquipItem}
        onAnnulla={() => setDaVendere(null)}
      />

      {/* ══ DOVE SI POTENZIA UN OGGETTO ══ */}
      <InfoPopUp
        visible={!!daPotenziare}
        titolo="Vai in una fucina"
        descrizione={`${daPotenziare?.nome ?? ""}: gli oggetti si potenziano al banco Potenzia delle fucine, nelle città e nelle capitali. Le trovi sulla mappa e sul radar.`}
        item={daPotenziare ?? undefined}
        onClose={() => setDaPotenziare(null)}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: M.FONDO },
  scroll:        { flex: 1 },
  scrollContent: { padding: norm(12), paddingBottom: norm(40) },
});
