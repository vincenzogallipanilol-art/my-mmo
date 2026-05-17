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
  Platform,
} from "react-native";
import type { DimensionValue } from "react-native";
import Svg, { Polygon, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR, SLOT_MAP, EquipSlots } from "@/lib/data/items";
import type { Item, ItemInventario } from "@/lib/data/items";
import { getRazzaById } from "@/lib/data/razze";
import { Ionicons } from "@expo/vector-icons";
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
// Funzione di normalizzazione dimensioni in base alla larghezza schermo
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

// Palette colori coerente con il resto dell'app
const BG = "#0A0A0A";
const PANEL = "#111111";
const GOLD = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT = "#F5F5F5";
const DIM = "#666";
const ROSSO = "#E74C3C";
const BLU = "#3498DB";
const GIALLO = "#F1C40F";
const VERDE = "#27AE60";

// Tipo per le sotto-tab della schermata Eroe
type SubTab = "stats" | "equip" | "elementi" | "zaino";

// Calcola la percentuale di un valore rispetto al massimo per le barre
function perc(v: number, max: number): DimensionValue {
  if (max <= 0) return "0%";
  return `${Math.round(Math.max(0, Math.min(1, v / max)) * 100)}%`;
}

// Definizione degli slot di equipaggiamento con chiave, label, emoji e slot speciale
const SLOT_LABELS: Array<{
  key: keyof EquipSlots | "Speciale";
  label: string;
  icon: string;
  categoryFilter?: string;
  locked?: boolean;
}> = [
  { key: "Elmo", label: "Elmo", icon: "🪖", categoryFilter: "Armatura_Testa" },
  {
    key: "Collana",
    label: "Collana",
    icon: "📿",
    categoryFilter: "Accessorio_Collana",
  },
  {
    key: "Corazza",
    label: "Corazza",
    icon: "🛡️",
    categoryFilter: "Armatura_Torso",
  },
  {
    key: "Guanti",
    label: "Guanti",
    icon: "🧤",
    categoryFilter: "Armatura_Piedi",
  },
  {
    key: "Anello",
    label: "Anello",
    icon: "💍",
    categoryFilter: "Accessorio_Anello",
  },
  { key: "Arma_Dx", label: "Arma", icon: "🗡️", categoryFilter: "Arma_1H" },
  { key: "Arma_Sx", label: "Scudo", icon: "🔱", categoryFilter: "SLOT_SCUDO" },
  {
    key: "Gambali",
    label: "Gambali",
    icon: "🦵",
    categoryFilter: "Armatura_Torso",
  },
  {
    key: "Stivali",
    label: "Stivali",
    icon: "👢",
    categoryFilter: "Armatura_Piedi",
  },
  { key: "Speciale", label: "Speciale", icon: "⭐", locked: true },
];

// Calcola i bonus totali dagli oggetti equipaggiati
function calcolaBonus(equip: EquipSlots): {
  for: number;
  int: number;
  vel: number;
  res: number;
  luk: number;
} {
  const bonus = { for: 0, int: 0, vel: 0, res: 0, luk: 0 };
  Object.values(equip).forEach((itemId) => {
    if (!itemId) return;
    const item = ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    bonus.for += item.bonus_for ?? 0;
    bonus.int += item.bonus_int ?? 0;
    bonus.vel += item.bonus_vel ?? 0;
    bonus.res += item.bonus_res ?? 0;
    bonus.luk += item.bonus_luk ?? 0;
  });
  return bonus;
}

// Componente Radar Chart per visualizzare le statistiche del personaggio
function RadarChart({
  values,
  livello,
}: {
  values: Record<string, number>;
  livello: number;
}) {
  const labels = Object.keys(values);
  const cx = 95;
  const cy = 95;
  const r = 65;
  const n = labels.length;
  // Limite massimo delle stat in base al livello per il radar
  const limiteMassimo = 10 + livello * 2;

  const pts = labels.map((_, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    const v = Math.min((values[labels[i]] ?? 0) / limiteMassimo, 1);
    return {
      x: cx + r * v * Math.cos(angle),
      y: cy + r * v * Math.sin(angle),
      lx: cx + (r + 20) * Math.cos(angle),
      ly: cy + (r + 20) * Math.sin(angle),
      label: labels[i],
    };
  });

  const polygon = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const outer = pts
    .map((_, i) => {
      const a = (2 * Math.PI * i) / n - Math.PI / 2;
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    })
    .join(" ");

  return (
    <Svg width={190} height={190} viewBox="0 0 190 190">
      <Polygon
        points={outer}
        fill="none"
        stroke={GOLD + "20"}
        strokeWidth="1"
      />
      <Polygon
        points={pts
          .map((_, i) => {
            const a = (2 * Math.PI * i) / n - Math.PI / 2;
            return `${cx + r * 0.5 * Math.cos(a)},${cy + r * 0.5 * Math.sin(a)}`;
          })
          .join(" ")}
        fill="none"
        stroke={GOLD + "12"}
        strokeWidth="1"
      />
      <Polygon
        points={polygon}
        fill={GOLD + "28"}
        stroke={GOLD}
        strokeWidth="1.5"
      />
      {pts.map((p, i) => (
        <SvgText
          key={i}
          x={p.lx}
          y={p.ly + 3}
          fill={GOLD}
          fontSize="9"
          fontWeight="800"
          textAnchor="middle"
        >
          {p.label}
        </SvgText>
      ))}
    </Svg>
  );
}

// Componente card slot elemento con bordo colorato e info livello
function ElementoSlotCard({
  slot,
  index,
}: {
  slot: SlotElemento | undefined;
  index: number;
}) {
  if (!slot) {
    // Slot elemento vuoto con immagine generica
    return (
      <View style={es.emptySlot}>
        <Text style={es.emptyLvl}>Lv --</Text>
        <View style={es.emptyInner}>
          <Text style={es.emptyIcon}>🌀</Text>
          <Text style={es.emptyTxt}>Nessun Elemento</Text>
        </View>
      </View>
    );
  }
  const el = getElementoById(slot.elemento_id);
  if (!el) return null;
  const maestria = getMaestria(slot.livello);
  return (
    <View style={[es.slot, { borderColor: el.colore }]}>
      <Text style={es.slotLvl}>Lv {slot.livello}</Text>
      <View style={es.slotInner}>
        <Text style={es.slotEmoji}>{el.emoji}</Text>
        <Text style={[es.slotNome, { color: el.colore }]}>{el.nome}</Text>
        <Text style={[es.slotMaestria, { color: MAESTRIA_COLORE[maestria] }]}>
          {maestria}
        </Text>
      </View>
    </View>
  );
}

export default function Eroe() {
  const insets = useSafeAreaInsets();
  const { personaggio, aggiornaStat } = useAuth();
  const [tab, setTab] = useState<SubTab>("stats");
  const [itemSel, setItemSel] = useState<Item | null>(null);
  const [slotIdxSel, setSlotIdx] = useState<number>(-1);
  const [comingSoon, setComingSoon] = useState(false);

  // Stato per il modal selezione oggetto da equipaggiare (slot equip)
  const [equipSlotModal, setEquipSlotModal] = useState<{
    key: keyof EquipSlots;
    label: string;
    categoryFilter: string;
  } | null>(null);

  // Stato per il modal dettaglio slot pieno (equip)
  const [equipItemModal, setEquipItemModal] = useState<{
    item: Item;
    slotKey: keyof EquipSlots;
  } | null>(null);

  // Stato per il modal selezione oggetto rapido (slot consumabile)
  const [quickSlotModal, setQuickSlotModal] = useState<number | null>(null);

  // Stato per il modal dettaglio oggetto rapido (se slot pieno)
  const [quickItemModal, setQuickItemModal] = useState<{
    item: Item;
    slotIndex: number;
  } | null>(null);

  // Stato per il modal info abilità razziale
  const [abilitaModal, setAbilitaModal] = useState<{
    nome: string;
    descrizione: string;
  } | null>(null);

  const top = Platform.OS === "web" ? Math.max(insets.top, 20) : insets.top;

  if (!personaggio) return <View style={s.container} />;

  const p = personaggio;
  const razza = getRazzaById(p.id_razza);
  const bonus = calcolaBonus(p.equip);

  // Totale statistiche (base + bonus equipaggiamento)
  const forTot = p.for + bonus.for;
  const intTot = p.int + bonus.int;
  const velTot = p.vel + bonus.vel;
  const resTot = p.res + bonus.res;
  const lukTot = p.luk + bonus.luk;

  const fameOre = Math.max(0, Math.round(p.contatore_fame / 3600));
  const famePct = Math.min(p.contatore_fame / 259200, 1);
  const expMax = p.livello * 100;

  // Definizione delle tab navigabili nella schermata Eroe
  const tabs: { id: SubTab; label: string; icon: any }[] = [
    { id: "stats", label: "Stats", icon: "analytics" },
    { id: "equip", label: "Equip", icon: "shield" },
    { id: "elementi", label: "Elementi", icon: "flame" },
    { id: "zaino", label: "Zaino", icon: "briefcase" },
  ];

  // Equipaggia un oggetto dall'inventario nello slot corrispondente
  async function equipItem(item: Item, invIdx: number) {
    if (
      item.slot_equip === "Slot_Consumabile" ||
      item.slot_equip === "Slot_Magia"
    )
      return;
    const slotKey = SLOT_MAP[item.slot_equip];
    if (!slotKey) return;
    const newEquip: EquipSlots = { ...p.equip };
    let newInv = [...p.inventario];
    if (item.tipo_mano === "2H") {
      const oldSx = newEquip["Arma_Sx"];
      if (oldSx) {
        const idxSx = newInv.findIndex((s) => s.id_item === oldSx);
        if (idxSx >= 0)
          newInv[idxSx] = {
            ...newInv[idxSx],
            quantita: newInv[idxSx].quantita + 1,
          };
        else newInv.push({ id_item: oldSx, quantita: 1, assicurato: false });
      }
      newEquip["Arma_Sx"] = null;
      newEquip["Arma_Dx"] = item.id;
    } else {
      const oldId = newEquip[slotKey];
      if (oldId) {
        const idxOld = newInv.findIndex((s) => s.id_item === oldId);
        if (idxOld >= 0)
          newInv[idxOld] = {
            ...newInv[idxOld],
            quantita: newInv[idxOld].quantita + 1,
          };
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

  // Rimuove un oggetto dall'equipaggiamento e lo rimette nell'inventario
  async function desequipaItem(slotKey: keyof EquipSlots) {
    const itemId = p.equip[slotKey];
    if (!itemId) return;
    const newEquip: EquipSlots = { ...p.equip, [slotKey]: null };
    const newInv = [...p.inventario];
    const idx = newInv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0)
      newInv[idx] = { ...newInv[idx], quantita: newInv[idx].quantita + 1 };
    else newInv.push({ id_item: itemId, quantita: 1, assicurato: false });
    await aggiornaStat({ equip: newEquip, inventario: newInv });
    setEquipItemModal(null);
  }

  // Vende un oggetto dall'inventario ricevendo argento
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
          await aggiornaStat({
            inventario: newInv,
            argento: p.argento + item.prezzo_oro,
          });
          setItemSel(null);
          setEquipItemModal(null);
          setQuickItemModal(null);
        },
      },
    ]);
  }

  // Vende un oggetto equipaggiato direttamente dallo slot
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
          await aggiornaStat({
            equip: newEquip,
            argento: p.argento + item.prezzo_oro,
          });
          setEquipItemModal(null);
        },
      },
    ]);
  }

  // Formatta la stringa dei bonus statistiche di un oggetto
  function formatBonus(item: Item): string {
    const parts: string[] = [];
    if (item.bonus_for) parts.push(`+${item.bonus_for} FOR`);
    if (item.bonus_int) parts.push(`+${item.bonus_int} INT`);
    if (item.bonus_vel) parts.push(`+${item.bonus_vel} VEL`);
    if (item.bonus_res) parts.push(`+${item.bonus_res} RES`);
    if (item.bonus_luk) parts.push(`+${item.bonus_luk} LUK`);
    if (item.cura_hp) parts.push(`+${item.cura_hp} HP`);
    if (item.recupero_mana) parts.push(`+${item.recupero_mana} MP`);
    if (item.recupero_vigore) parts.push(`+${item.recupero_vigore} VIG`);
    return parts.join("  ") || item.effetto;
  }

  // Controlla se un oggetto in inventario è migliore di quello attualmente equipaggiato nello stesso slot
  function isMigliore(item: Item): boolean {
    const slotKey = SLOT_MAP[item.slot_equip];
    if (!slotKey) return false;
    const equipId = p.equip[slotKey];
    if (!equipId) return true;
    const equipItem = ITEMS.find((i) => i.id === equipId);
    if (!equipItem) return true;
    const bonusNew =
      (item.bonus_for ?? 0) +
      (item.bonus_int ?? 0) +
      (item.bonus_vel ?? 0) +
      (item.bonus_res ?? 0) +
      (item.bonus_luk ?? 0);
    const bonusOld =
      (equipItem.bonus_for ?? 0) +
      (equipItem.bonus_int ?? 0) +
      (equipItem.bonus_vel ?? 0) +
      (equipItem.bonus_res ?? 0) +
      (equipItem.bonus_luk ?? 0);
    return bonusNew > bonusOld;
  }

  // Recupera gli oggetti nell'inventario filtrati per categoria equipaggiamento
  function getInventarioPerSlot(
    categoryFilter: string,
  ): Array<{ item: Item; invIdx: number }> {
    return p.inventario
      .map((slot, idx) => ({
        item: ITEMS.find((i) => i.id === slot.id_item) ?? null,
        invIdx: idx,
      }))
      .filter(
        (x): x is { item: Item; invIdx: number } =>
          x.item !== null && x.item.categoria === categoryFilter,
      );
  }

  // Recupera i consumabili dall'inventario
  function getConsumabili(): Array<{ item: Item; invIdx: number }> {
    return p.inventario
      .map((slot, idx) => ({
        item: ITEMS.find((i) => i.id === slot.id_item) ?? null,
        invIdx: idx,
      }))
      .filter(
        (x): x is { item: Item; invIdx: number } =>
          x.item !== null && x.item.consumabile === true,
      );
  }

  // Slot rapidi oggetti: array di 3 elementi con item_id o null
  const quickSlots: (string | null)[] = [
    p.quick_slots?.[0] ?? null,
    p.quick_slots?.[1] ?? null,
    p.quick_slots?.[2] ?? null,
  ];

  // Assegna un item ad uno slot rapido
  async function setQuickSlot(slotIndex: number, itemId: string) {
    const newQuick = [...quickSlots];
    newQuick[slotIndex] = itemId;
    await aggiornaStat({ quick_slots: newQuick } as any);
    setQuickSlotModal(null);
  }

  // Rimuove un item da uno slot rapido
  async function removeQuickSlot(slotIndex: number) {
    const newQuick = [...quickSlots];
    newQuick[slotIndex] = null;
    await aggiornaStat({ quick_slots: newQuick } as any);
    setQuickItemModal(null);
  }

  // Numero di NPC sconfitti (da stat personaggio se disponibile)
  const npcUccisi: number = (p as any).npc_uccisi ?? 0;
  // Numero di volte che il personaggio è morto
  const mortiTotali: number = (p as any).morti ?? 0;
  // Tornei vinti
  const torneiVinti: number = (p as any).tornei_vinti ?? 0;

  return (
    <View style={s.container}>
      {/* Header profilo personaggio con nome, razza, livello e barra EXP */}
      <View style={[s.profileHeader, { paddingTop: top + norm(12) }]}>
        <View style={s.avatar}>
          <Text style={{ fontSize: norm(22) }}>🧙</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.nomeEroe}>{p.nome}</Text>
          <Text style={s.razzaTxt}>
            {p.nome_razza} · Livello {p.livello}
          </Text>
          <View style={s.expRow}>
            <View style={s.expTrack}>
              <View style={[s.expFill, { width: perc(p.exp, expMax) }]} />
            </View>
            <Text style={s.expTxt}>
              {p.exp}/{expMax} XP
            </Text>
          </View>
        </View>
      </View>

      {/* Barra di navigazione tra le sotto-tab */}
      <View style={s.tabBar}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[s.tabBtn, tab === t.id && s.tabBtnActive]}
            onPress={() => setTab(t.id)}
          >
            <Ionicons
              name={t.icon}
              size={norm(15)}
              color={tab === t.id ? GOLD : DIM}
            />
            <Text style={[s.tabBtnTxt, tab === t.id && s.tabBtnTxtActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ══ TAB STATS ══ */}
        {tab === "stats" && (
          <View style={{ gap: norm(16) }}>
            {/* Riga superiore: radar chart a destra, slot elementi a sinistra */}
            <View style={st.topRow}>
              {/* Colonna elementi equipaggiati */}
              <View style={st.elementiCol}>
                <Text style={s.sectionLabel}>ELEMENTI</Text>
                <ElementoSlotCard slot={p.elementi?.[0]} index={0} />
                <ElementoSlotCard slot={p.elementi?.[1]} index={1} />
              </View>
              {/* Radar chart */}
              <View style={st.chartCol}>
                <RadarChart
                  values={{
                    FOR: forTot,
                    INT: intTot,
                    VEL: velTot,
                    RES: resTot,
                    LUK: lukTot,
                  }}
                  livello={p.livello}
                />
              </View>
            </View>

            {/* Griglia statistiche con bonus evidenziati */}
            <View style={s.statsGrid}>
              {[
                { k: "FOR", base: p.for, bonus: bonus.for, c: ROSSO },
                { k: "INT", base: p.int, bonus: bonus.int, c: BLU },
                { k: "VEL", base: p.vel, bonus: bonus.vel, c: VERDE },
                { k: "RES", base: p.res, bonus: bonus.res, c: "#95A5A6" },
                { k: "LUK", base: p.luk, bonus: bonus.luk, c: GIALLO },
              ].map((stat) => (
                <View key={stat.k} style={s.statBlock}>
                  <Text style={[s.statVal, { color: stat.c }]}>
                    {stat.base + stat.bonus}
                  </Text>
                  {stat.bonus > 0 && (
                    <Text style={s.statBonus}>+{stat.bonus}</Text>
                  )}
                  <Text style={s.statLabel}>{stat.k}</Text>
                </View>
              ))}
            </View>

            {/* Box indicatori vitali: HP, Mana, Vigore, Fame */}
            <View style={s.vitalBox}>
              <Text style={s.sectionLabel}>INDICATORI VITALI</Text>
              {[
                { l: "HP", v: p.hp, max: p.hp_max, c: ROSSO },
                { l: "MANA", v: p.mana, max: p.mana_max, c: BLU },
                { l: "VIGORE", v: p.vigore, max: p.vigore_max, c: GIALLO },
                {
                  l: "FAME",
                  v: famePct,
                  max: 1,
                  c: famePct > 0.3 ? VERDE : ROSSO,
                  val: `${fameOre}h`,
                },
              ].map((b) => (
                <View key={b.l} style={s.barContainer}>
                  <View style={s.barHeader}>
                    <Text style={[s.barLabel, { color: b.c }]}>{b.l}</Text>
                    <Text style={[s.barNum, { color: b.c }]}>
                      {b.val ?? `${Math.round(b.v)}/${b.max}`}
                    </Text>
                  </View>
                  <View style={s.barTrack}>
                    <View
                      style={[
                        s.barFill,
                        { width: perc(b.v, b.max), backgroundColor: b.c },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>

            {/* Box statistiche partita aggiornate in tempo reale */}
            <View style={s.altreStatBox}>
              <Text style={s.sectionLabel}>STATISTICHE PARTITA</Text>
              {[
                {
                  label: "NPC Sconfitti",
                  valore: String(npcUccisi),
                  icon: "skull-outline",
                },
                {
                  label: "Morti",
                  valore: String(mortiTotali),
                  icon: "heart-dislike-outline",
                },
                {
                  label: "Tornei Vinti",
                  valore: String(torneiVinti),
                  icon: "trophy-outline",
                },
              ].map((row) => (
                <View key={row.label} style={s.altreStatRow}>
                  <Ionicons
                    name={row.icon as any}
                    size={norm(16)}
                    color={DIM}
                  />
                  <Text style={s.altreStatLabel}>{row.label}</Text>
                  <Text
                    style={[
                      s.altreStatValore,
                      { color: row.valore !== "0" ? GOLD : DIM },
                    ]}
                  >
                    {row.valore}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ══ TAB EQUIP ══ */}
        {tab === "equip" && (
          <View style={{ gap: norm(14) }}>
            {/* Lista slot equipaggiamento */}
            <Text style={s.sectionLabel}>EQUIPAGGIAMENTO</Text>
            <View style={eq.list}>
              {SLOT_LABELS.map((sl) => {
                // Slot speciale: bloccato e non cliccabile
                if (sl.locked) {
                  return (
                    <View key="Speciale" style={[eq.row, eq.lockedRow]}>
                      <View style={eq.iconBox}>
                        <Text style={[eq.slotIcon, { opacity: 0.3 }]}>
                          {sl.icon}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[eq.slotLabel, { color: "#444" }]}>
                          {sl.label}
                        </Text>
                        <Text style={[eq.slotStatus, { color: "#333" }]}>
                          🔒 Bloccato
                        </Text>
                      </View>
                    </View>
                  );
                }

                const slotKey = sl.key as keyof EquipSlots;
                const itemId = p.equip[slotKey];
                const item = itemId ? ITEMS.find((i) => i.id === itemId) : null;
                const rc = item ? RARITA_COLOR[item.rarita] : "transparent";
                const glow = item ? rc + "33" : "transparent";

                return (
                  <TouchableOpacity
                    key={sl.key}
                    style={[
                      eq.row,
                      item
                        ? { borderColor: rc, backgroundColor: glow }
                        : eq.emptyRow,
                    ]}
                    onPress={() => {
                      if (item) {
                        // Slot pieno: apre modal dettaglio con opzioni
                        setEquipItemModal({ item, slotKey });
                      } else {
                        // Slot vuoto: apre selezione oggetto dalla borsa
                        if (sl.categoryFilter) {
                          setEquipSlotModal({
                            key: slotKey,
                            label: sl.label,
                            categoryFilter: sl.categoryFilter,
                          });
                        }
                      }
                    }}
                    activeOpacity={0.75}
                  >
                    {/* Icona slot */}
                    <View
                      style={[
                        eq.iconBox,
                        item ? { backgroundColor: rc + "22" } : {},
                      ]}
                    >
                      <Text style={eq.slotIcon}>
                        {item ? item.emoji : sl.icon}
                      </Text>
                    </View>
                    {/* Testo slot */}
                    <View style={{ flex: 1 }}>
                      <Text style={eq.slotLabel}>{sl.label}</Text>
                      {item ? (
                        <Text
                          style={[eq.slotStatus, { color: rc }]}
                          numberOfLines={1}
                        >
                          {item.nome}
                        </Text>
                      ) : (
                        <Text style={eq.slotEmpty}>
                          Slot vuoto — Tocca per equipaggiare
                        </Text>
                      )}
                    </View>
                    {/* Indicatore bonus */}
                    {item && (
                      <Text
                        style={[eq.bonusTxt, { color: rc }]}
                        numberOfLines={1}
                      >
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

            {/* Slot magie rapide (vuoti, coming soon) */}
            <Text style={s.sectionLabel}>MAGIE RAPIDE (3)</Text>
            <View style={s.quickRow}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={[s.quickSlot, { opacity: 0.4 }]}>
                  <Text style={s.quickEmoji}>✨</Text>
                  <Text style={s.quickLabel}>Vuoto</Text>
                </View>
              ))}
            </View>

            {/* Slot oggetti rapidi con logica consumabili */}
            <Text style={s.sectionLabel}>OGGETTI RAPIDI (3)</Text>
            <View style={s.quickRow}>
              {[0, 1, 2].map((i) => {
                const qItemId = quickSlots[i];
                const qItem = qItemId
                  ? ITEMS.find((x) => x.id === qItemId)
                  : null;
                return (
                  <TouchableOpacity
                    key={i}
                    style={[
                      s.quickSlot,
                      qItem ? { borderColor: GOLD + "60" } : {},
                    ]}
                    onPress={() => {
                      if (qItem) {
                        setQuickItemModal({ item: qItem, slotIndex: i });
                      } else {
                        setQuickSlotModal(i);
                      }
                    }}
                  >
                    <Text style={s.quickEmoji}>
                      {qItem ? qItem.emoji : "+"}
                    </Text>
                    <Text style={s.quickLabel} numberOfLines={1}>
                      {qItem ? qItem.nome : "Vuoto"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Slot abilità razziali fisse con apertura info al tocco */}
            <Text style={s.sectionLabel}>ABILITÀ RAZZIALI (3)</Text>
            <View style={s.quickRow}>
              {(razza?.abilita ?? p.abilita ?? []).slice(0, 3).map((ab, i) => (
                <TouchableOpacity
                  key={i}
                  style={[s.quickSlot, { borderColor: GOLD + "40" }]}
                  onPress={() =>
                    setAbilitaModal({
                      nome: ab,
                      descrizione: `Abilità razziale ${i + 1} di ${p.nome_razza}. Disponibile in battaglia per attacchi speciali.`,
                    })
                  }
                >
                  <Text style={s.quickEmoji}>⚡</Text>
                  <Text style={s.quickLabel} numberOfLines={2}>
                    {ab}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ══ TAB ELEMENTI (invariato) ══ */}
        {tab === "elementi" &&
          (() => {
            const slot1 = p.elementi?.[0];
            const slot2 = p.elementi?.[1];
            const elem1 = slot1 ? getElementoById(slot1.elemento_id) : null;
            const elem2 = slot2 ? getElementoById(slot2.elemento_id) : null;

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
                  <Text
                    style={[
                      s.elemMastery,
                      { color: MAESTRIA_COLORE[maestria] },
                    ]}
                  >
                    {maestria}
                  </Text>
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
                    const owned = p.elementi?.find(
                      (e) => e.elemento_id === el.id,
                    );
                    return (
                      <View key={el.id} style={s.elemRow}>
                        <Text style={s.elemListEmoji}>{el.emoji}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={[s.elemListNome, { color: el.colore }]}>
                            {el.nome}
                          </Text>
                          <Text style={s.elemListSub}>{el.tipo}</Text>
                        </View>
                        <Text style={s.elemListLvl}>
                          {owned ? `Lv ${owned.livello}` : "--"}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })()}

        {/* ══ TAB ZAINO (invariato) ══ */}
        {tab === "zaino" && (
          <View>
            <View style={s.zainoHeader}>
              <Text style={[s.zainoCol, { width: norm(28) }]}>QTY</Text>
              <Text style={[s.zainoCol, { width: norm(20) }]}> </Text>
              <Text style={[s.zainoCol, { flex: 1 }]}>NOME</Text>
              <Text style={[s.zainoCol, { width: norm(50) }]}>TIPO</Text>
              <Text style={[s.zainoCol, { width: norm(48) }]}>STATS</Text>
              <Text style={[s.zainoCol, { width: norm(40) }]}>VAL</Text>
            </View>
            {p.inventario.length === 0 ? (
              <View style={s.emptyBox}>
                <Text style={s.emptyTxt}>Zaino vuoto</Text>
              </View>
            ) : (
              p.inventario.map((slot, idx) => {
                const item = ITEMS.find((i) => i.id === slot.id_item);
                if (!item) return null;
                const rc = RARITA_COLOR[item.rarita];
                return (
                  <TouchableOpacity
                    key={idx}
                    style={s.zainoRow}
                    onPress={() => {
                      setItemSel(item);
                      setSlotIdx(idx);
                    }}
                  >
                    <View style={[s.qtaBadge, { width: norm(28) }]}>
                      <Text style={s.qtaTxt}>x{slot.quantita}</Text>
                    </View>
                    <Text style={[s.zainoEmoji, { width: norm(20) }]}>
                      {item.emoji}
                    </Text>
                    <Text
                      style={[s.zainoNome, { flex: 1, color: rc }]}
                      numberOfLines={1}
                    >
                      {item.nome}
                    </Text>
                    <Text
                      style={[s.zainoDim, { width: norm(50) }]}
                      numberOfLines={1}
                    >
                      {item.categoria.replace("_", " ")}
                    </Text>
                    <Text
                      style={[s.zainoDim, { width: norm(48), color: VERDE }]}
                      numberOfLines={1}
                    >
                      {formatBonus(item)}
                    </Text>
                    <Text
                      style={[s.zainoDim, { width: norm(40), color: GOLD }]}
                    >
                      {item.prezzo_oro}Ag
                    </Text>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      {/* ══ MODAL SCHEDA OGGETTO (dal zaino) ══ */}
      <Modal
        visible={!!itemSel}
        transparent
        animationType="fade"
        onRequestClose={() => setItemSel(null)}
      >
        <View style={s.overlay}>
          <View style={s.modal}>
            {itemSel &&
              (() => {
                const item = itemSel;
                const rc = RARITA_COLOR[item.rarita];
                const migliore = isMigliore(item);
                return (
                  <>
                    <View style={[s.modalAvatarBig, { borderColor: rc }]}>
                      <Text style={{ fontSize: norm(40) }}>{item.emoji}</Text>
                    </View>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: norm(6),
                      }}
                    >
                      <Text style={[s.modalTitle, { color: rc }]}>
                        {item.nome.toUpperCase()}
                      </Text>
                      {migliore && (
                        <Text
                          style={{
                            color: VERDE,
                            fontSize: norm(16),
                            fontWeight: "900",
                          }}
                        >
                          ↑
                        </Text>
                      )}
                    </View>
                    <Text style={s.modalSub}>
                      {item.rarita} · {item.categoria.replace("_", " ")}
                    </Text>
                    <View style={s.modalStatsBox}>
                      <Text style={s.modalStatsLabel}>STATISTICHE</Text>
                      <Text style={s.modalStatsTxt}>{formatBonus(item)}</Text>
                      <Text style={s.modalStatsLabel}>EFFETTO</Text>
                      <Text style={s.modalStatsTxt}>{item.effetto}</Text>
                      <Text style={s.modalStatsLabel}>VALORE</Text>
                      <Text style={[s.modalStatsTxt, { color: GOLD }]}>
                        {item.prezzo_oro} Argento
                      </Text>
                    </View>
                    <View style={s.modalBtnRow}>
                      <TouchableOpacity
                        style={[s.modalBtn, { borderColor: ROSSO }]}
                        onPress={() => vendiItem(item, slotIdxSel)}
                      >
                        <Text style={[s.modalBtnTxt, { color: ROSSO }]}>
                          VENDI
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[s.modalBtn, { borderColor: DIM }]}
                        onPress={() => Alert.alert("Potenzia", "In arrivo.")}
                      >
                        <Text style={[s.modalBtnTxt, { color: DIM }]}>
                          POTENZIA
                        </Text>
                      </TouchableOpacity>
                      {item.tipo_uso === "Equipaggia" && (
                        <TouchableOpacity
                          style={[
                            s.modalBtn,
                            { borderColor: GOLD, backgroundColor: GOLD + "18" },
                          ]}
                          onPress={() => equipItem(item, slotIdxSel)}
                        >
                          <Text style={[s.modalBtnTxt, { color: GOLD }]}>
                            EQUIPAGGIA
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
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

      {/* ══ MODAL SELEZIONE OGGETTO PER SLOT EQUIP ══ */}
      <Modal
        visible={!!equipSlotModal}
        transparent
        animationType="slide"
        onRequestClose={() => setEquipSlotModal(null)}
      >
        <View style={s.overlay}>
          <View style={[s.modal, { maxHeight: "80%" }]}>
            {equipSlotModal && (
              <>
                <Text style={s.modalTitle}>Scegli {equipSlotModal.label}</Text>
                <Text style={[s.modalSub, { marginBottom: norm(12) }]}>
                  Filtro: {equipSlotModal.categoryFilter.replace("_", " ")}
                </Text>
                <ScrollView>
                  {getInventarioPerSlot(equipSlotModal.categoryFilter)
                    .length === 0 ? (
                    <Text
                      style={[
                        s.modalSub,
                        { textAlign: "center", padding: norm(20) },
                      ]}
                    >
                      Nessun oggetto compatibile nella borsa.
                    </Text>
                  ) : (
                    getInventarioPerSlot(equipSlotModal.categoryFilter).map(
                      ({ item, invIdx }) => {
                        const rc = RARITA_COLOR[item.rarita];
                        const migliore = isMigliore(item);
                        return (
                          <TouchableOpacity
                            key={item.id}
                            style={[eq.pickRow, { borderColor: rc }]}
                            onPress={() => equipItem(item, invIdx)}
                          >
                            <Text
                              style={{
                                fontSize: norm(24),
                                marginRight: norm(10),
                              }}
                            >
                              {item.emoji}
                            </Text>
                            <View style={{ flex: 1 }}>
                              <View
                                style={{
                                  flexDirection: "row",
                                  alignItems: "center",
                                  gap: norm(4),
                                }}
                              >
                                <Text style={[eq.pickNome, { color: rc }]}>
                                  {item.nome}
                                </Text>
                                {migliore && (
                                  <Text
                                    style={{
                                      color: VERDE,
                                      fontWeight: "900",
                                      fontSize: norm(13),
                                    }}
                                  >
                                    ↑
                                  </Text>
                                )}
                              </View>
                              <Text style={eq.pickBonus}>
                                {formatBonus(item)}
                              </Text>
                            </View>
                            <Text style={[eq.pickRarita, { color: rc }]}>
                              {item.rarita}
                            </Text>
                          </TouchableOpacity>
                        );
                      },
                    )
                  )}
                </ScrollView>
                <TouchableOpacity
                  style={s.closeBtn}
                  onPress={() => setEquipSlotModal(null)}
                >
                  <Text style={s.closeBtnTxt}>CHIUDI</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ══ MODAL DETTAGLIO SLOT EQUIP PIENO ══ */}
      <Modal
        visible={!!equipItemModal}
        transparent
        animationType="fade"
        onRequestClose={() => setEquipItemModal(null)}
      >
        <View style={s.overlay}>
          <View style={s.modal}>
            {equipItemModal &&
              (() => {
                const { item, slotKey } = equipItemModal;
                const rc = RARITA_COLOR[item.rarita];
                return (
                  <>
                    <View style={[s.modalAvatarBig, { borderColor: rc }]}>
                      <Text style={{ fontSize: norm(40) }}>{item.emoji}</Text>
                    </View>
                    <Text style={[s.modalTitle, { color: rc }]}>
                      {item.nome.toUpperCase()}
                    </Text>
                    <Text style={s.modalSub}>
                      {item.rarita} · {item.categoria.replace("_", " ")}
                    </Text>
                    <View style={s.modalStatsBox}>
                      <Text style={s.modalStatsLabel}>STATISTICHE</Text>
                      <Text style={s.modalStatsTxt}>{formatBonus(item)}</Text>
                      <Text style={s.modalStatsLabel}>EFFETTO</Text>
                      <Text style={s.modalStatsTxt}>{item.effetto}</Text>
                      <Text style={s.modalStatsLabel}>VALORE</Text>
                      <Text style={[s.modalStatsTxt, { color: GOLD }]}>
                        {item.prezzo_oro} Argento
                      </Text>
                    </View>
                    <View style={s.modalBtnRow}>
                      <TouchableOpacity
                        style={[s.modalBtn, { borderColor: "#888" }]}
                        onPress={() => desequipaItem(slotKey)}
                      >
                        <Text style={[s.modalBtnTxt, { color: "#888" }]}>
                          DESEQUIPA
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[s.modalBtn, { borderColor: DIM }]}
                        onPress={() => Alert.alert("Potenzia", "In arrivo.")}
                      >
                        <Text style={[s.modalBtnTxt, { color: DIM }]}>
                          POTENZIA
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[s.modalBtn, { borderColor: ROSSO }]}
                        onPress={() => vendiEquipItem(slotKey)}
                      >
                        <Text style={[s.modalBtnTxt, { color: ROSSO }]}>
                          VENDI
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                      style={s.closeBtn}
                      onPress={() => setEquipItemModal(null)}
                    >
                      <Text style={s.closeBtnTxt}>CHIUDI</Text>
                    </TouchableOpacity>
                  </>
                );
              })()}
          </View>
        </View>
      </Modal>

      {/* ══ MODAL SELEZIONE OGGETTO RAPIDO (consumabili) ══ */}
      <Modal
        visible={quickSlotModal !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setQuickSlotModal(null)}
      >
        <View style={s.overlay}>
          <View style={[s.modal, { maxHeight: "80%" }]}>
            <Text style={s.modalTitle}>Oggetto Rapido</Text>
            <Text style={[s.modalSub, { marginBottom: norm(12) }]}>
              Filtro: Consumabili
            </Text>
            <ScrollView>
              {getConsumabili().length === 0 ? (
                <Text
                  style={[
                    s.modalSub,
                    { textAlign: "center", padding: norm(20) },
                  ]}
                >
                  Nessun consumabile nella borsa.
                </Text>
              ) : (
                getConsumabili().map(({ item }) => {
                  const rc = RARITA_COLOR[item.rarita];
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[eq.pickRow, { borderColor: rc }]}
                      onPress={() => setQuickSlot(quickSlotModal!, item.id)}
                    >
                      <Text
                        style={{ fontSize: norm(24), marginRight: norm(10) }}
                      >
                        {item.emoji}
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[eq.pickNome, { color: rc }]}>
                          {item.nome}
                        </Text>
                        <Text style={eq.pickBonus}>{formatBonus(item)}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
            <TouchableOpacity
              style={s.closeBtn}
              onPress={() => setQuickSlotModal(null)}
            >
              <Text style={s.closeBtnTxt}>CHIUDI</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL DETTAGLIO OGGETTO RAPIDO (slot pieno) ══ */}
      <Modal
        visible={!!quickItemModal}
        transparent
        animationType="fade"
        onRequestClose={() => setQuickItemModal(null)}
      >
        <View style={s.overlay}>
          <View style={s.modal}>
            {quickItemModal &&
              (() => {
                const { item, slotIndex } = quickItemModal;
                const rc = RARITA_COLOR[item.rarita];
                return (
                  <>
                    <View style={[s.modalAvatarBig, { borderColor: rc }]}>
                      <Text style={{ fontSize: norm(40) }}>{item.emoji}</Text>
                    </View>
                    <Text style={[s.modalTitle, { color: rc }]}>
                      {item.nome.toUpperCase()}
                    </Text>
                    <Text style={s.modalSub}>{item.rarita} · Consumabile</Text>
                    <View style={s.modalStatsBox}>
                      <Text style={s.modalStatsLabel}>EFFETTO</Text>
                      <Text style={s.modalStatsTxt}>{item.effetto}</Text>
                      <Text style={s.modalStatsLabel}>VALORE</Text>
                      <Text style={[s.modalStatsTxt, { color: GOLD }]}>
                        {item.prezzo_oro} Argento
                      </Text>
                    </View>
                    <View style={s.modalBtnRow}>
                      <TouchableOpacity
                        style={[s.modalBtn, { borderColor: "#888" }]}
                        onPress={() => removeQuickSlot(slotIndex)}
                      >
                        <Text style={[s.modalBtnTxt, { color: "#888" }]}>
                          RIMUOVI
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[s.modalBtn, { borderColor: ROSSO }]}
                        onPress={() => {
                          const invIdx = p.inventario.findIndex(
                            (x) => x.id_item === item.id,
                          );
                          if (invIdx >= 0) vendiItem(item, invIdx);
                        }}
                      >
                        <Text style={[s.modalBtnTxt, { color: ROSSO }]}>
                          VENDI
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                      style={s.closeBtn}
                      onPress={() => setQuickItemModal(null)}
                    >
                      <Text style={s.closeBtnTxt}>CHIUDI</Text>
                    </TouchableOpacity>
                  </>
                );
              })()}
          </View>
        </View>
      </Modal>

      {/* ══ MODAL INFO ABILITÀ RAZZIALE ══ */}
      <Modal
        visible={!!abilitaModal}
        transparent
        animationType="fade"
        onRequestClose={() => setAbilitaModal(null)}
      >
        <TouchableOpacity
          style={s.overlay}
          activeOpacity={1}
          onPress={() => setAbilitaModal(null)}
        >
          <View style={s.comingSoonModal}>
            <Text style={{ fontSize: norm(32) }}>⚡</Text>
            <Text style={[s.comingSoonTitle, { fontSize: norm(16) }]}>
              {abilitaModal?.nome ?? ""}
            </Text>
            <View
              style={{
                height: 1,
                backgroundColor: BORDER,
                width: "100%",
                marginVertical: norm(8),
              }}
            />
            <Text style={s.comingSoonSub}>
              {abilitaModal?.descrizione ?? ""}
            </Text>
            <Text style={s.comingSoonHint}>Tocca per chiudere</Text>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ══ MODAL COMING SOON ══ */}
      <Modal
        visible={comingSoon}
        transparent
        animationType="fade"
        onRequestClose={() => setComingSoon(false)}
      >
        <TouchableOpacity
          style={s.overlay}
          activeOpacity={1}
          onPress={() => setComingSoon(false)}
        >
          <View style={s.comingSoonModal}>
            <Text style={{ fontSize: norm(36) }}>🏆</Text>
            <Text style={s.comingSoonTitle}>COMING SOON</Text>
            <Text style={s.comingSoonSub}>
              Questa funzionalità sarà disponibile in un prossimo aggiornamento.
            </Text>
            <Text style={s.comingSoonHint}>Tocca per chiudere</Text>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// Stili per il blocco elementi nella tab Stats
const es = StyleSheet.create({
  // Slot elemento vuoto con bordi stondati e immagine generica
  emptySlot: {
    backgroundColor: "#0F0F0F",
    borderRadius: norm(12),
    borderWidth: 1,
    borderColor: "#2A2A2A",
    padding: norm(10),
    alignItems: "center",
    marginBottom: norm(8),
    minHeight: norm(80),
  },
  // Label livello sopra lo slot vuoto
  emptyLvl: {
    color: "#333",
    fontSize: norm(9),
    fontWeight: "800",
    marginBottom: norm(4),
    alignSelf: "flex-start",
  },
  // Contenuto interno dello slot vuoto
  emptyInner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: norm(4),
  },
  // Icona generica slot vuoto
  emptyIcon: { fontSize: norm(22), opacity: 0.2 },
  // Testo slot vuoto
  emptyTxt: { color: "#333", fontSize: norm(9), fontWeight: "700" },

  // Slot elemento pieno con bordo colorato
  slot: {
    backgroundColor: "#0F0F0F",
    borderRadius: norm(12),
    borderWidth: 2,
    padding: norm(10),
    alignItems: "center",
    marginBottom: norm(8),
    minHeight: norm(80),
  },
  // Label livello sopra lo slot pieno
  slotLvl: {
    color: GOLD,
    fontSize: norm(9),
    fontWeight: "800",
    marginBottom: norm(4),
    alignSelf: "flex-start",
  },
  // Contenuto interno slot pieno
  slotInner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: norm(3),
  },
  // Emoji elemento
  slotEmoji: { fontSize: norm(24) },
  // Nome elemento
  slotNome: { fontSize: norm(10), fontWeight: "800", textAlign: "center" },
  // Testo maestria
  slotMaestria: { fontSize: norm(9), fontWeight: "700" },
});

// Stili per la tab Equip (lista slot equipaggiamento)
const eq = StyleSheet.create({
  // Lista verticale degli slot
  list: { gap: norm(6) },

  // Riga slot equipaggiamento con bordo colorato se pieno
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PANEL,
    borderRadius: norm(10),
    borderWidth: 1,
    borderColor: "#222",
    paddingVertical: norm(10),
    paddingHorizontal: norm(12),
    gap: norm(10),
  },
  // Riga slot vuoto
  emptyRow: { borderColor: "#1A1A1A" },
  // Riga slot bloccato (speciale)
  lockedRow: { opacity: 0.4 },
  // Box icona a sinistra
  iconBox: {
    width: norm(36),
    height: norm(36),
    borderRadius: norm(8),
    backgroundColor: "#0A0A0A",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#1A1A1A",
  },
  // Emoji icona slot
  slotIcon: { fontSize: norm(18) },
  // Label nome slot
  slotLabel: { color: TEXT, fontSize: norm(12), fontWeight: "700" },
  // Stato slot se pieno (nome oggetto)
  slotStatus: { fontSize: norm(10), fontWeight: "600", marginTop: 1 },
  // Testo slot vuoto
  slotEmpty: { color: "#333", fontSize: norm(10), marginTop: 1 },
  // Bonus stats a destra
  bonusTxt: {
    fontSize: norm(9),
    fontWeight: "700",
    maxWidth: norm(60),
    textAlign: "right",
  },

  // Riga nella lista di selezione oggetti (modal)
  pickRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0D0D0D",
    borderRadius: norm(10),
    borderWidth: 1,
    padding: norm(12),
    marginBottom: norm(6),
  },
  // Nome oggetto nella selezione
  pickNome: { fontSize: norm(13), fontWeight: "700" },
  // Bonus oggetto nella selezione
  pickBonus: { color: DIM, fontSize: norm(10), marginTop: 2 },
  // Rarità oggetto nella selezione
  pickRarita: { fontSize: norm(9), fontWeight: "800" },
});

// Stili per il layout della tab Stats (riga superiore con elementi e radar)
const st = StyleSheet.create({
  // Riga superiore: elementi a sinistra, radar a destra
  topRow: {
    flexDirection: "row",
    gap: norm(10),
    alignItems: "flex-start",
  },
  // Colonna sinistra per gli slot elementi
  elementiCol: {
    width: norm(90),
    gap: norm(4),
  },
  // Colonna destra per il radar chart
  chartCol: {
    flex: 1,
    alignItems: "center",
  },
});

// Stili principali della schermata Eroe
const s = StyleSheet.create({
  // Contenitore radice
  container: { flex: 1, backgroundColor: BG },

  // Header profilo in cima (padding top adattivo)
  profileHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: PANEL,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingHorizontal: norm(16),
    paddingBottom: norm(14),
    gap: norm(12),
  },
  // Cerchio avatar personaggio
  avatar: {
    width: norm(44),
    height: norm(44),
    borderRadius: 22,
    backgroundColor: "#1A1A1A",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    marginTop: norm(4),
  },
  // Nome eroe nell'header
  nomeEroe: {
    color: GOLD,
    fontSize: norm(16),
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  // Razza e livello
  razzaTxt: { color: DIM, fontSize: norm(11), marginTop: 2 },
  // Riga barra EXP
  expRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: norm(6),
    marginTop: norm(6),
  },
  // Sfondo barra EXP
  expTrack: {
    flex: 1,
    height: norm(4),
    backgroundColor: "#2A2A2A",
    borderRadius: 2,
    overflow: "hidden",
  },
  // Riempimento barra EXP
  expFill: { height: "100%", backgroundColor: GOLD },
  // Testo valore EXP
  expTxt: { color: DIM, fontSize: norm(9), fontWeight: "700" },

  // Tab bar sotto l'header
  tabBar: {
    flexDirection: "row",
    backgroundColor: PANEL,
    borderBottomWidth: 1,
    borderBottomColor: "#1A1A1A",
  },
  tabBtn: { flex: 1, paddingVertical: norm(10), alignItems: "center", gap: 2 },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: GOLD },
  tabBtnTxt: {
    color: DIM,
    fontSize: norm(9),
    fontWeight: "700",
    textTransform: "uppercase",
  },
  tabBtnTxtActive: { color: GOLD },

  // ScrollView contenuto
  scroll: { flex: 1 },
  scrollContent: { padding: norm(14), paddingBottom: norm(50) },

  // Label sezione (titoletti)
  sectionLabel: {
    color: "#555",
    fontSize: norm(9),
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: norm(6),
  },

  // Griglia statistiche (FOR INT VEL RES LUK)
  statsGrid: { flexDirection: "row", justifyContent: "space-between" },
  statBlock: { alignItems: "center", width: "18%" },
  statVal: { fontSize: norm(22), fontWeight: "900" },
  statBonus: { color: VERDE, fontSize: norm(9), fontWeight: "800" },
  statLabel: { color: DIM, fontSize: norm(9), fontWeight: "700", marginTop: 1 },

  // Box indicatori vitali
  vitalBox: {
    backgroundColor: PANEL,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    padding: norm(14),
    gap: norm(10),
  },
  barContainer: { gap: norm(4) },
  barHeader: { flexDirection: "row", justifyContent: "space-between" },
  barLabel: { fontSize: norm(10), fontWeight: "800", letterSpacing: 1 },
  barNum: { fontSize: norm(10), fontWeight: "700" },
  barTrack: {
    height: norm(6),
    backgroundColor: "#000",
    borderRadius: 3,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#1A1A1A",
  },
  barFill: { height: "100%", borderRadius: 3 },

  // Box statistiche partita
  altreStatBox: {
    backgroundColor: PANEL,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    padding: norm(14),
    gap: 0,
  },
  altreStatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: norm(10),
    paddingVertical: norm(10),
    borderBottomWidth: 1,
    borderBottomColor: "#1A1A1A",
  },
  altreStatLabel: {
    flex: 1,
    color: TEXT,
    fontSize: norm(12),
    fontWeight: "600",
  },
  altreStatValore: {
    fontSize: norm(12),
    fontWeight: "700",
    marginRight: norm(4),
  },

  // Slot azioni rapide (magie/oggetti/abilità)
  quickRow: { flexDirection: "row", gap: norm(8) },
  quickSlot: {
    flex: 1,
    backgroundColor: PANEL,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2A2A2A",
    padding: norm(10),
    alignItems: "center",
    gap: norm(4),
  },
  quickEmoji: { fontSize: norm(20) },
  quickLabel: {
    color: DIM,
    fontSize: norm(9),
    fontWeight: "600",
    textAlign: "center",
  },

  // Riga zaino
  zainoHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: norm(8),
    paddingHorizontal: norm(4),
    borderBottomWidth: 1,
    borderBottomColor: "#1A1A1A",
    marginBottom: norm(4),
  },
  zainoCol: {
    color: DIM,
    fontSize: norm(8),
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  zainoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: norm(9),
    paddingHorizontal: norm(4),
    borderBottomWidth: 1,
    borderBottomColor: "#0F0F0F",
    gap: norm(4),
  },
  zainoEmoji: { fontSize: norm(16), textAlign: "center" },
  zainoNome: { fontSize: norm(11), fontWeight: "700" },
  zainoDim: { fontSize: norm(9), color: DIM },
  qtaBadge: {
    backgroundColor: "#000",
    paddingHorizontal: norm(4),
    paddingVertical: norm(2),
    borderRadius: 4,
  },
  qtaTxt: { color: GOLD, fontSize: norm(9), fontWeight: "800" },

  // Box vuoto (zaino vuoto)
  emptyBox: { alignItems: "center", padding: norm(40) },
  emptyTxt: { color: DIM, fontSize: norm(14) },

  // Overlay modal scuro
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.88)",
    justifyContent: "center",
    alignItems: "center",
    padding: norm(20),
  },
  // Contenitore modal
  modal: {
    backgroundColor: PANEL,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: norm(20),
    width: "100%",
    maxHeight: "85%",
    gap: norm(10),
    alignItems: "center",
  },
  // Avatar grande nel modal
  modalAvatarBig: {
    width: norm(80),
    height: norm(80),
    borderRadius: norm(12),
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  // Titolo modal
  modalTitle: {
    fontSize: norm(16),
    fontWeight: "900",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  // Sottotitolo modal
  modalSub: {
    color: DIM,
    fontSize: norm(11),
    fontWeight: "600",
    textAlign: "center",
  },
  // Box statistiche modal
  modalStatsBox: {
    backgroundColor: "#000",
    borderRadius: 8,
    padding: norm(12),
    width: "100%",
    gap: norm(4),
  },
  // Label sezione nelle stats modal
  modalStatsLabel: {
    color: DIM,
    fontSize: norm(9),
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: norm(4),
  },
  // Testo statistiche modal
  modalStatsTxt: { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  // Riga pulsanti modal
  modalBtnRow: {
    flexDirection: "row",
    gap: norm(8),
    width: "100%",
    marginTop: norm(4),
  },
  // Singolo pulsante modal
  modalBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: norm(12),
    alignItems: "center",
  },
  // Testo pulsante modal
  modalBtnTxt: { fontWeight: "900", fontSize: norm(11), letterSpacing: 0.5 },
  // Pulsante chiudi
  closeBtn: {
    paddingVertical: norm(10),
    alignItems: "center",
    width: "100%",
    marginTop: norm(4),
  },
  closeBtnTxt: {
    color: DIM,
    fontSize: norm(11),
    fontWeight: "800",
    letterSpacing: 1,
  },

  // Stili TAB ELEMENTI (invariati)
  elemTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: norm(12),
  },
  elemSlot: {
    flex: 1,
    backgroundColor: PANEL,
    borderRadius: 10,
    borderWidth: 2,
    padding: norm(12),
    alignItems: "center",
    gap: norm(4),
  },
  elemSlotEmpty: {
    flex: 1,
    backgroundColor: "#111",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#333",
    alignItems: "center",
    justifyContent: "center",
    height: norm(90),
  },
  elemPlus: { color: "#444", fontSize: norm(28) },
  elemEmoji: { fontSize: norm(26) },
  elemLvl: { color: TEXT, fontWeight: "800", fontSize: norm(12) },
  elemMastery: { fontSize: norm(10), fontWeight: "700" },
  magieRow: { flexDirection: "row", gap: norm(10) },
  magiaCard: {
    backgroundColor: PANEL,
    padding: norm(10),
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    gap: norm(6),
  },
  magiaNome: { color: GOLD, fontWeight: "800", fontSize: norm(12) },
  magiaDesc: { color: DIM, fontSize: norm(10) },
  magiaStatsRow: { flexDirection: "row", justifyContent: "space-between" },
  magiaStat: { color: TEXT, fontSize: norm(10) },
  magiaEmpty: {
    backgroundColor: "#0D0D0D",
    borderRadius: 10,
    padding: norm(14),
    alignItems: "center",
  },
  magiaEmptyTxt: { color: DIM },
  elemList: { gap: norm(6) },
  elemRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PANEL,
    padding: norm(10),
    borderRadius: 8,
    gap: norm(10),
  },
  elemListEmoji: { fontSize: norm(18) },
  elemListNome: { fontWeight: "700", fontSize: norm(11) },
  elemListSub: { color: DIM, fontSize: norm(9) },
  elemListLvl: { color: GOLD, fontWeight: "800" },

  // Modal coming soon / info abilità
  comingSoonModal: {
    backgroundColor: PANEL,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: norm(28),
    width: "100%",
    alignItems: "center",
    gap: norm(10),
  },
  comingSoonTitle: {
    color: GOLD,
    fontSize: norm(20),
    fontWeight: "900",
    letterSpacing: 3,
  },
  comingSoonSub: {
    color: DIM,
    fontSize: norm(12),
    textAlign: "center",
    lineHeight: norm(18),
  },
  comingSoonHint: {
    color: "#333",
    fontSize: norm(10),
    fontStyle: "italic",
    marginTop: norm(8),
  },
});
