import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, PixelRatio, Modal, Alert, Platform,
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
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

// Palette colori coerente con le altre schermate
const BG     = "#0A0A0A";
const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#666";
const ROSSO  = "#E74C3C";
const BLU    = "#3498DB";
const GIALLO = "#F1C40F";
const VERDE  = "#27AE60";

// Tipo dei tab disponibili nella schermata Eroe
type SubTab = "stats" | "equip" | "elementi" | "zaino";

// Calcola la percentuale per le barre di progresso
function perc(v: number, max: number): DimensionValue {
  if (max <= 0) return "0%";
  return `${Math.round(Math.max(0, Math.min(1, v / max)) * 100)}%`;
}

// Definizione degli slot equipaggiamento con label e icona
const SLOT_LABELS: Array<{ key: keyof EquipSlots; label: string; icon: string; parte: string }> = [
  { key: "Elmo",     label: "Testa",   icon: "🪖",  parte: "testa"   },
  { key: "Collana",  label: "Collo",   icon: "📿",  parte: "collo"   },
  { key: "Corazza",  label: "Busto",   icon: "🛡️", parte: "busto"   },
  { key: "Guanti",   label: "Mani",    icon: "🧤",  parte: "mani"    },
  { key: "Anello",   label: "Gioiello",icon: "💍",  parte: "gioiello"},
  { key: "Arma_Dx",  label: "Arma",    icon: "🗡️", parte: "arma"    },
  { key: "Arma_Sx",  label: "Scudo",   icon: "🔱",  parte: "scudo"   },
  { key: "Gambali",  label: "Gambe",   icon: "🦵",  parte: "gambe"   },
  { key: "Stivali",  label: "Piedi",   icon: "👢",  parte: "piedi"   },
];

// ── Calcola i bonus totali di tutte le stats dagli oggetti equipaggiati ──
function calcolaBonus(equip: EquipSlots): {
  for: number; int: number; vel: number; res: number; luk: number;
} {
  const bonus = { for: 0, int: 0, vel: 0, res: 0, luk: 0 };
  Object.values(equip).forEach(itemId => {
    if (!itemId) return;
    const item = ITEMS.find(i => i.id === itemId);
    if (!item) return;
    bonus.for += item.bonus_for ?? 0;
    bonus.int += item.bonus_int ?? 0;
    bonus.vel += item.bonus_vel ?? 0;
    bonus.res += item.bonus_res ?? 0;
    bonus.luk += item.bonus_luk ?? 0;
  });
  return bonus;
}

// ── Radar chart SVG che mostra le statistiche del personaggio ──
function RadarChart({ values }: { values: Record<string, number> }) {
  const labels = Object.keys(values);
  const cx = 95; const cy = 95; const r = 65;
  const n = labels.length;
  const pts = labels.map((_, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    const v = Math.min((values[labels[i]] ?? 0) / 15, 1);
    return {
      x: cx + r * v * Math.cos(angle),
      y: cy + r * v * Math.sin(angle),
      lx: cx + (r + 20) * Math.cos(angle),
      ly: cy + (r + 20) * Math.sin(angle),
      label: labels[i],
    };
  });
  const polygon = pts.map(p => `${p.x},${p.y}`).join(" ");
  const outer = pts.map((_, i) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(" ");

  return (
    <Svg width={190} height={190} viewBox="0 0 190 190">
      {/* Griglia esterna */}
      <Polygon points={outer} fill="none" stroke={GOLD + "20"} strokeWidth="1" />
      {/* Griglia intermedia al 50% */}
      <Polygon
        points={pts.map((_, i) => {
          const a = (2 * Math.PI * i) / n - Math.PI / 2;
          return `${cx + r * 0.5 * Math.cos(a)},${cy + r * 0.5 * Math.sin(a)}`;
        }).join(" ")}
        fill="none" stroke={GOLD + "12"} strokeWidth="1"
      />
      {/* Area colorata delle stats */}
      <Polygon points={polygon} fill={GOLD + "28"} stroke={GOLD} strokeWidth="1.5" />
      {/* Label delle stats */}
      {pts.map((p, i) => (
        <SvgText key={i} x={p.lx} y={p.ly + 3} fill={GOLD} fontSize="9" fontWeight="800" textAnchor="middle">
          {p.label}
        </SvgText>
      ))}
    </Svg>
  );
}

// ── Sagoma stilizzata dell'eroe con parti che si illuminano in base all'equip ──
function SagomaSilhouette({ equip }: { equip: EquipSlots }) {
  // Mappa ogni parte del corpo al colore di rarità dell'oggetto equipaggiato
  function getGlow(key: keyof EquipSlots): string | null {
    const id = equip[key];
    if (!id) return null;
    const item = ITEMS.find(i => i.id === id);
    if (!item) return null;
    return RARITA_COLOR[item.rarita];
  }

  const headGlow    = getGlow("Elmo");
  const bodyGlow    = getGlow("Corazza");
  const leftGlow    = getGlow("Arma_Sx");
  const rightGlow   = getGlow("Arma_Dx");
  const handsGlow   = getGlow("Guanti");
  const legsGlow    = getGlow("Gambali");
  const feetGlow    = getGlow("Stivali");
  const neckGlow    = getGlow("Collana");
  const ringGlow    = getGlow("Anello");

  // Funzione di utilità: restituisce stile glow se illuminato
  const glowStyle = (color: string | null) =>
    color ? { backgroundColor: color + "33", borderColor: color, borderWidth: 1.5 } : {};

  return (
    <View style={sil.container}>
      {/* Testa */}
      <View style={[sil.head, glowStyle(headGlow)]}>
        <Text style={sil.partEmoji}>🪖</Text>
      </View>
      {/* Collo */}
      <View style={[sil.neck, glowStyle(neckGlow)]}>
        <Text style={sil.neckEmoji}>📿</Text>
      </View>
      {/* Riga centrale: braccio sx + busto + braccio dx */}
      <View style={sil.midRow}>
        <View style={[sil.arm, glowStyle(leftGlow ?? handsGlow)]}>
          <Text style={sil.partEmoji}>{leftGlow ? "🔱" : "🧤"}</Text>
        </View>
        <View style={[sil.torso, glowStyle(bodyGlow)]}>
          <Text style={sil.partEmoji}>🛡️</Text>
        </View>
        <View style={[sil.arm, glowStyle(rightGlow ?? handsGlow)]}>
          <Text style={sil.partEmoji}>{rightGlow ? "🗡️" : "🧤"}</Text>
        </View>
      </View>
      {/* Gambe */}
      <View style={[sil.legs, glowStyle(legsGlow)]}>
        <Text style={sil.partEmoji}>🦵</Text>
      </View>
      {/* Piedi */}
      <View style={[sil.feet, glowStyle(feetGlow)]}>
        <Text style={sil.partEmoji}>👢</Text>
      </View>
      {/* Anello (piccolo in basso a destra) */}
      {ringGlow && (
        <View style={[sil.ring, { borderColor: ringGlow, backgroundColor: ringGlow + "33" }]}>
          <Text style={{ fontSize: norm(10) }}>💍</Text>
        </View>
      )}
    </View>
  );
}

export default function Eroe() {
  const insets = useSafeAreaInsets();
  const { personaggio, aggiornaStat } = useAuth();

  const [tab, setTab]             = useState<SubTab>("stats");
  const [itemSel, setItemSel]     = useState<Item | null>(null);
  const [slotIdxSel, setSlotIdx]  = useState<number>(-1);
  const [comingSoon, setComingSoon] = useState(false);

  // Calcola padding top coerente con l'header della Home
  const top = Platform.OS === "web" ? Math.max(insets.top, 20) : insets.top;

  if (!personaggio) return null;

  const p      = personaggio;
  const razza  = getRazzaById(p.id_razza);
  const bonus  = calcolaBonus(p.equip);

  // Stats totali = base personaggio + bonus equipaggiamento
  const forTot = p.for + bonus.for;
  const intTot = p.int + bonus.int;
  const velTot = p.vel + bonus.vel;
  const resTot = p.res + bonus.res;
  const lukTot = p.luk + bonus.luk;

  const fameOre = Math.max(0, Math.round(p.contatore_fame / 3600));
  const famePct = Math.min(p.contatore_fame / 259200, 1);
  const expMax  = p.livello * 100;

  const tabs: { id: SubTab; label: string; icon: any }[] = [
    { id: "stats",    label: "Stats",    icon: "analytics"  },
    { id: "equip",    label: "Equip",    icon: "shield"     },
    { id: "elementi", label: "Elementi", icon: "flame"      },
    { id: "zaino",    label: "Zaino",    icon: "briefcase"  },
  ];

  // ── Equipaggia un item dalla lista zaino con auto-swap ──
  async function equipItem(item: Item, invIdx: number) {
    if (item.slot_equip === "Slot_Consumabile" || item.slot_equip === "Slot_Magia") return;
    const slotKey = SLOT_MAP[item.slot_equip];
    if (!slotKey) return;

    const newEquip: EquipSlots = { ...p.equip };
    let newInv = [...p.inventario];

    // Gestione arma a 2 mani: libera anche la mano sinistra
    if (item.tipo_mano === "2H") {
      const oldSx = newEquip["Arma_Sx"];
      if (oldSx) {
        // L'arma sinistra precedente torna in inventario
        const idxSx = newInv.findIndex(s => s.id_item === oldSx);
        if (idxSx >= 0) newInv[idxSx] = { ...newInv[idxSx], quantita: newInv[idxSx].quantita + 1 };
        else newInv.push({ id_item: oldSx, quantita: 1, assicurato: false });
      }
      newEquip["Arma_Sx"] = null;
      newEquip["Arma_Dx"] = item.id;
    } else {
      // Auto-swap: se c'era già un item in questo slot, torna in inventario
      const oldId = newEquip[slotKey];
      if (oldId) {
        const idxOld = newInv.findIndex(s => s.id_item === oldId);
        if (idxOld >= 0) newInv[idxOld] = { ...newInv[idxOld], quantita: newInv[idxOld].quantita + 1 };
        else newInv.push({ id_item: oldId, quantita: 1, assicurato: false });
      }
      newEquip[slotKey] = item.id;
    }

    // Rimuove l'item equipaggiato dall'inventario
    const slot = newInv[invIdx];
    if (slot.quantita <= 1) newInv.splice(invIdx, 1);
    else newInv[invIdx] = { ...slot, quantita: slot.quantita - 1 };

    await aggiornaStat({ equip: newEquip, inventario: newInv });
    setItemSel(null);
  }

  // ── Vende un item: rimuove dall'inventario e accredita il valore ──
  async function vendiItem(item: Item, invIdx: number) {
    Alert.alert("Vendi", `Ricevi ${item.prezzo_oro} Ag per ${item.nome}?`, [
      { text: "Annulla", style: "cancel" },
      { text: "Vendi", onPress: async () => {
        const newInv = [...p.inventario];
        const slot = newInv[invIdx];
        if (slot.quantita <= 1) newInv.splice(invIdx, 1);
        else newInv[invIdx] = { ...slot, quantita: slot.quantita - 1 };
        await aggiornaStat({ inventario: newInv, argento: p.argento + item.prezzo_oro });
        setItemSel(null);
      }},
    ]);
  }

  // ── Formatta la stringa dei bonus di un item ──
  function formatBonus(item: Item): string {
    const parts: string[] = [];
    if (item.bonus_for) parts.push(`+${item.bonus_for} FOR`);
    if (item.bonus_int) parts.push(`+${item.bonus_int} INT`);
    if (item.bonus_vel) parts.push(`+${item.bonus_vel} VEL`);
    if (item.bonus_res) parts.push(`+${item.bonus_res} RES`);
    if (item.bonus_luk) parts.push(`+${item.bonus_luk} LUK`);
    if (item.cura_hp)   parts.push(`+${item.cura_hp} HP`);
    if (item.recupero_mana)   parts.push(`+${item.recupero_mana} MP`);
    if (item.recupero_vigore) parts.push(`+${item.recupero_vigore} VIG`);
    return parts.join("  ") || item.effetto;
  }

  return (
    <View style={s.container}>

      {/* ══ HEADER: Icona, Nome, Razza, Livello + barra EXP ══ */}
      <View style={[s.profileHeader, { paddingTop: top + norm(12) }]}>
        {/* Icona avatar */}
        <View style={s.avatar}>
          <Text style={{ fontSize: norm(22) }}>🧙</Text>
        </View>
        {/* Info personaggio */}
        <View style={{ flex: 1 }}>
          <Text style={s.nomeEroe}>{p.nome}</Text>
          <Text style={s.razzaTxt}>{p.nome_razza} · Livello {p.livello}</Text>
          {/* Barra esperienza integrata nell'header */}
          <View style={s.expRow}>
            <View style={s.expTrack}>
              <View style={[s.expFill, { width: perc(p.exp, expMax) }]} />
            </View>
            <Text style={s.expTxt}>{p.exp}/{expMax} XP</Text>
          </View>
        </View>
      </View>

      {/* ══ TAB BAR ══ */}
      <View style={s.tabBar}>
        {tabs.map(t => (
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

        {/* ══ TAB 1: STATS ══ */}
        {tab === "stats" && (
          <View style={{ gap: norm(16) }}>

            {/* Radar chart con valori totali (base + bonus equip) */}
            <View style={s.chartContainer}>
              <RadarChart values={{ FOR: forTot, INT: intTot, VEL: velTot, RES: resTot, LUK: lukTot }} />
            </View>

            {/* Stats principali con valore base + bonus equip visibile */}
            <View style={s.statsGrid}>
              {[
                { k: "FOR", base: p.for, bonus: bonus.for, c: ROSSO   },
                { k: "INT", base: p.int, bonus: bonus.int, c: BLU     },
                { k: "VEL", base: p.vel, bonus: bonus.vel, c: VERDE   },
                { k: "RES", base: p.res, bonus: bonus.res, c: "#95A5A6" },
                { k: "LUK", base: p.luk, bonus: bonus.luk, c: GIALLO  },
              ].map(stat => (
                <View key={stat.k} style={s.statBlock}>
                  {/* Valore totale */}
                  <Text style={[s.statVal, { color: stat.c }]}>{stat.base + stat.bonus}</Text>
                  {/* Bonus equip in verde se presente */}
                  {stat.bonus > 0 && (
                    <Text style={s.statBonus}>+{stat.bonus}</Text>
                  )}
                  <Text style={s.statLabel}>{stat.k}</Text>
                </View>
              ))}
            </View>

            {/* Riepilogo vitale: HP, Mana, Vigore, Fame */}
            <View style={s.vitalBox}>
              <Text style={s.sectionLabel}>INDICATORI VITALI</Text>
              {[
                { l: "HP",     v: p.hp,     max: p.hp_max,     c: ROSSO  },
                { l: "MANA",   v: p.mana,   max: p.mana_max,   c: BLU    },
                { l: "VIGORE", v: p.vigore, max: p.vigore_max, c: GIALLO },
                { l: "FAME",   v: famePct,  max: 1,            c: famePct > 0.3 ? VERDE : ROSSO, val: `${fameOre}h` },
              ].map(b => (
                <View key={b.l} style={s.barContainer}>
                  <View style={s.barHeader}>
                    <Text style={[s.barLabel, { color: b.c }]}>{b.l}</Text>
                    <Text style={[s.barNum, { color: b.c }]}>{b.val ?? `${Math.round(b.v)}/${b.max}`}</Text>
                  </View>
                  <View style={s.barTrack}>
                    <View style={[s.barFill, { width: perc(b.v, b.max), backgroundColor: b.c }]} />
                  </View>
                </View>
              ))}
            </View>

            {/* Altre statistiche: NPC uccisi, morti, tornei vinti */}
            <View style={s.altreStatBox}>
              <Text style={s.sectionLabel}>STATISTICHE PARTITA</Text>
              {[
                { label: "NPC Uccisi",      valore: "—", icon: "skull-outline"   },
                { label: "Morti",           valore: "—", icon: "heart-dislike-outline" },
                { label: "Tornei Vinti",    valore: "—", icon: "trophy-outline"  },
              ].map(row => (
                <TouchableOpacity
                  key={row.label}
                  style={s.altreStatRow}
                  onPress={() => setComingSoon(true)}
                >
                  <Ionicons name={row.icon as any} size={norm(16)} color={DIM} />
                  <Text style={s.altreStatLabel}>{row.label}</Text>
                  <Text style={s.altreStatValore}>{row.valore}</Text>
                  <Ionicons name="chevron-forward" size={norm(12)} color={DIM} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ══ TAB 2: EQUIPAGGIAMENTO ══ */}
        {tab === "equip" && (
          <View style={{ gap: norm(16) }}>

            {/* Sagoma silhouette con glow per gli slot equipaggiati */}
            <SagomaSilhouette equip={p.equip} />

            {/* Lista equipaggiamento a due colonne */}
            <Text style={s.sectionLabel}>EQUIPAGGIAMENTO</Text>
            <View style={s.equipListWrapper}>
              {/* Colonna sinistra: prime 5 righe */}
              <View style={s.equipCol}>
                {SLOT_LABELS.slice(0, 5).map(sl => {
                  const itemId = p.equip[sl.key];
                  const item   = itemId ? ITEMS.find(i => i.id === itemId) : null;
                  const rc     = item ? RARITA_COLOR[item.rarita] : "#1A1A1A";
                  return (
                    <View key={sl.key} style={[s.equipRow, { borderLeftColor: rc, borderLeftWidth: 2 }]}>
                      <Text style={s.equipEmoji}>{item ? item.emoji : sl.icon}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.equipNome, { color: item ? rc : DIM }]} numberOfLines={1}>
                          {item ? item.nome : sl.label}
                        </Text>
                        {item && <Text style={s.equipStats} numberOfLines={1}>{formatBonus(item)}</Text>}
                      </View>
                    </View>
                  );
                })}
              </View>
              {/* Colonna destra: ultime 4 righe */}
              <View style={s.equipCol}>
                {SLOT_LABELS.slice(5, 9).map(sl => {
                  const itemId = p.equip[sl.key];
                  const item   = itemId ? ITEMS.find(i => i.id === itemId) : null;
                  const rc     = item ? RARITA_COLOR[item.rarita] : "#1A1A1A";
                  return (
                    <View key={sl.key} style={[s.equipRow, { borderLeftColor: rc, borderLeftWidth: 2 }]}>
                      <Text style={s.equipEmoji}>{item ? item.emoji : sl.icon}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.equipNome, { color: item ? rc : DIM }]} numberOfLines={1}>
                          {item ? item.nome : sl.label}
                        </Text>
                        {item && <Text style={s.equipStats} numberOfLines={1}>{formatBonus(item)}</Text>}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Slot azioni rapide: 3 magie */}
            <Text style={s.sectionLabel}>MAGIE RAPIDE (3)</Text>
            <View style={s.quickRow}>
              {[0, 1, 2].map(i => (
                <View key={i} style={s.quickSlot}>
                  <Text style={s.quickEmoji}>✨</Text>
                  <Text style={s.quickLabel}>{p.abilita?.[i] ?? `Magia ${i + 1}`}</Text>
                </View>
              ))}
            </View>

            {/* Slot oggetti rapidi: 3 slot per pozioni/item */}
            <Text style={s.sectionLabel}>OGGETTI RAPIDI (3)</Text>
            <View style={s.quickRow}>
              {[0, 1, 2].map(i => {
                const consItem = p.inventario.find(s => {
                  const it = ITEMS.find(x => x.id === s.id_item);
                  return it?.consumabile;
                });
                return (
                  <View key={i} style={s.quickSlot}>
                    <Text style={s.quickEmoji}>{i === 0 ? "🧪" : i === 1 ? "⚡" : "🔮"}</Text>
                    <Text style={s.quickLabel}>{i === 0 ? "HP" : i === 1 ? "Vigore" : "Mana"}</Text>
                  </View>
                );
              })}
            </View>

            {/* Slot abilità: 3 abilità razziali */}
            <Text style={s.sectionLabel}>ABILITÀ (3)</Text>
            <View style={s.quickRow}>
              {(razza?.abilita ?? p.abilita).map((ab, i) => (
                <View key={i} style={[s.quickSlot, { borderColor: GOLD + "40" }]}>
                  <Text style={s.quickEmoji}>⚡</Text>
                  <Text style={s.quickLabel} numberOfLines={2}>{ab}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ══ TAB 3: ELEMENTI */}
        {tab === "elementi" && (() => {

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
                <Text style={[s.elemMastery, { color: MAESTRIA_COLORE[maestria] }]}>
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

              {/* SLOT ELEMENTI */}
              <View style={s.elemTopRow}>
                {renderElementoSlot(slot1)}
                {renderElementoSlot(slot2)}
              </View>

              {/* MAGIE */}
              <View style={s.magieRow}>
                <View style={{ flex: 1 }}>
                  {renderMagie(elem1)}
                </View>
                <View style={{ flex: 1 }}>
                  {renderMagie(elem2)}
                </View>
              </View>

              {/* LISTA ELEMENTI */}
              <Text style={s.sectionLabel}>TUTTI GLI ELEMENTI</Text>

              <View style={s.elemList}>
                {altriElementi.map(el => {
                  const owned = p.elementi?.find(e => e.elemento_id === el.id);

                  return (
                    <View key={el.id} style={s.elemRow}>
                      <Text style={s.elemListEmoji}>{el.emoji}</Text>

                      <View style={{ flex: 1 }}>
                        <Text style={[s.elemListNome, { color: el.colore }]}>
                          {el.nome}
                        </Text>
                        <Text style={s.elemListSub}>
                          {el.tipo}
                        </Text>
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

        {/* ══ TAB 4: ZAINO ══ */}
        {tab === "zaino" && (
          <View>
            {/* Intestazioni colonne */}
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
                const item = ITEMS.find(i => i.id === slot.id_item);
                if (!item) return null;
                const rc = RARITA_COLOR[item.rarita];
                return (
                  <TouchableOpacity
                    key={idx}
                    style={s.zainoRow}
                    onPress={() => { setItemSel(item); setSlotIdx(idx); }}
                  >
                    {/* Quantità */}
                    <View style={[s.qtaBadge, { width: norm(28) }]}>
                      <Text style={s.qtaTxt}>x{slot.quantita}</Text>
                    </View>
                    {/* Icona */}
                    <Text style={[s.zainoEmoji, { width: norm(20) }]}>{item.emoji}</Text>
                    {/* Nome con colore rarità */}
                    <Text style={[s.zainoNome, { flex: 1, color: rc }]} numberOfLines={1}>{item.nome}</Text>
                    {/* Tipo */}
                    <Text style={[s.zainoDim, { width: norm(50) }]} numberOfLines={1}>{item.categoria.replace("_", " ")}</Text>
                    {/* Stats */}
                    <Text style={[s.zainoDim, { width: norm(48), color: VERDE }]} numberOfLines={1}>{formatBonus(item)}</Text>
                    {/* Valore */}
                    <Text style={[s.zainoDim, { width: norm(40), color: GOLD }]}>{item.prezzo_oro}Ag</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      {/* ══ MODAL SCHEDA OGGETTO (dal zaino) ══ */}
      <Modal visible={!!itemSel} transparent animationType="fade" onRequestClose={() => setItemSel(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {itemSel && (() => {
              const item = itemSel;
              const rc   = RARITA_COLOR[item.rarita];
              return (
                <>
                  {/* Icona grande centrata */}
                  <View style={[s.modalAvatarBig, { borderColor: rc }]}>
                    <Text style={{ fontSize: norm(40) }}>{item.emoji}</Text>
                  </View>
                  <Text style={[s.modalTitle, { color: rc }]}>{item.nome.toUpperCase()}</Text>
                  <Text style={s.modalSub}>{item.rarita} · {item.categoria.replace("_", " ")}</Text>

                  {/* Stats che potenzia */}
                  <View style={s.modalStatsBox}>
                    <Text style={s.modalStatsLabel}>STATISTICHE</Text>
                    <Text style={s.modalStatsTxt}>{formatBonus(item)}</Text>
                    <Text style={s.modalStatsLabel}>EFFETTO</Text>
                    <Text style={s.modalStatsTxt}>{item.effetto}</Text>
                    <Text style={s.modalStatsLabel}>VALORE</Text>
                    <Text style={[s.modalStatsTxt, { color: GOLD }]}>{item.prezzo_oro} Argento</Text>
                  </View>

                  {/* 3 pulsanti: Vendi / Potenzia / Equipaggia */}
                  <View style={s.modalBtnRow}>
                    <TouchableOpacity
                      style={[s.modalBtn, { borderColor: ROSSO }]}
                      onPress={() => vendiItem(item, slotIdxSel)}
                    >
                      <Text style={[s.modalBtnTxt, { color: ROSSO }]}>VENDI</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[s.modalBtn, { borderColor: DIM }]}
                      onPress={() => Alert.alert("Potenzia", "Funzionalità in arrivo.")}
                    >
                      <Text style={[s.modalBtnTxt, { color: DIM }]}>POTENZIA</Text>
                    </TouchableOpacity>
                    {item.tipo_uso === "Equipaggia" && (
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

/* ─── Stili sagoma silhouette ─────────────────────── */
const sil = StyleSheet.create({
  // Contenitore centrato della sagoma
  container:  { alignItems: "center", gap: norm(4), paddingVertical: norm(12), backgroundColor: "#0D0D0D", borderRadius: norm(12), borderWidth: 1, borderColor: BORDER },
  // Testa
  head:       { width: norm(44), height: norm(44), borderRadius: norm(22), backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#2A2A2A" },
  // Collo/accessorio
  neck:       { width: norm(30), height: norm(20), backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", borderRadius: norm(4), borderWidth: 1, borderColor: "#2A2A2A" },
  // Riga centrale con braccia e torso
  midRow:     { flexDirection: "row", gap: norm(4), alignItems: "center" },
  // Braccio (sinistro o destro)
  arm:        { width: norm(38), height: norm(60), backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", borderRadius: norm(6), borderWidth: 1, borderColor: "#2A2A2A" },
  // Torso
  torso:      { width: norm(58), height: norm(68), backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", borderRadius: norm(8), borderWidth: 1, borderColor: "#2A2A2A" },
  // Gambe
  legs:       { width: norm(56), height: norm(42), backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", borderRadius: norm(6), borderWidth: 1, borderColor: "#2A2A2A" },
  // Piedi
  feet:       { width: norm(56), height: norm(28), backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", borderRadius: norm(6), borderWidth: 1, borderColor: "#2A2A2A" },
  // Anello piccolo in overlay
  ring:       { position: "absolute", bottom: norm(8), right: norm(12), width: norm(22), height: norm(22), borderRadius: norm(11), alignItems: "center", justifyContent: "center", borderWidth: 1 },
  // Emoji dentro ogni parte
  partEmoji:  { fontSize: norm(16) },
  // Emoji accessorio collo (più piccola)
  neckEmoji:  { fontSize: norm(12) },
});

/* ─── Stili principali ───────────────────────────── */
const s = StyleSheet.create({
  // Contenitore radice
  container:      { flex: 1, backgroundColor: BG },

  // Header con padding top adeguato come la Home
  profileHeader:  { flexDirection: "row", alignItems: "flex-start", backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: BORDER, paddingHorizontal: norm(16), paddingBottom: norm(14), gap: norm(12) },
  // Icona avatar rotonda
  avatar:         { width: norm(44), height: norm(44), borderRadius: 22, backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: BORDER, marginTop: norm(4) },
  // Nome eroe
  nomeEroe:       { color: GOLD, fontSize: norm(16), fontWeight: "800", letterSpacing: 0.5 },
  // Razza e livello
  razzaTxt:       { color: DIM, fontSize: norm(11), marginTop: 2 },
  // Riga barra EXP nell'header
  expRow:         { flexDirection: "row", alignItems: "center", gap: norm(6), marginTop: norm(6) },
  // Sfondo barra EXP
  expTrack:       { flex: 1, height: norm(4), backgroundColor: "#2A2A2A", borderRadius: 2, overflow: "hidden" },
  // Riempimento barra EXP
  expFill:        { height: "100%", backgroundColor: GOLD },
  // Testo valore EXP
  expTxt:         { color: DIM, fontSize: norm(9), fontWeight: "700" },

  // Tab bar
  tabBar:         { flexDirection: "row", backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  tabBtn:         { flex: 1, paddingVertical: norm(10), alignItems: "center", gap: 2 },
  tabBtnActive:   { borderBottomWidth: 2, borderBottomColor: GOLD },
  tabBtnTxt:      { color: DIM, fontSize: norm(9), fontWeight: "700", textTransform: "uppercase" },
  tabBtnTxtActive:{ color: GOLD },

  // ScrollView
  scroll:         { flex: 1 },
  scrollContent:  { padding: norm(14), paddingBottom: norm(50) },

  // Label sezione
  sectionLabel:   { color: "#555", fontSize: norm(9), fontWeight: "800", letterSpacing: 1.5, marginBottom: norm(6) },

  // ── Stats ──
  chartContainer: { alignItems: "center" },
  statsGrid:      { flexDirection: "row", justifyContent: "space-between" },
  statBlock:      { alignItems: "center", width: "18%" },
  statVal:        { fontSize: norm(22), fontWeight: "900" },
  statBonus:      { color: VERDE, fontSize: norm(9), fontWeight: "800" },
  statLabel:      { color: DIM, fontSize: norm(9), fontWeight: "700", marginTop: 1 },

  // Box vitale
  vitalBox:       { backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: norm(10) },
  barContainer:   { gap: norm(4) },
  barHeader:      { flexDirection: "row", justifyContent: "space-between" },
  barLabel:       { fontSize: norm(10), fontWeight: "800", letterSpacing: 1 },
  barNum:         { fontSize: norm(10), fontWeight: "700" },
  barTrack:       { height: norm(6), backgroundColor: "#000", borderRadius: 3, overflow: "hidden", borderWidth: 1, borderColor: "#1A1A1A" },
  barFill:        { height: "100%", borderRadius: 3 },

  // Altre statistiche (NPC uccisi ecc.)
  altreStatBox:   { backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: 0 },
  altreStatRow:   { flexDirection: "row", alignItems: "center", gap: norm(10), paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  altreStatLabel: { flex: 1, color: TEXT, fontSize: norm(12), fontWeight: "600" },
  altreStatValore:{ color: DIM, fontSize: norm(12), fontWeight: "700", marginRight: norm(4) },

  // ── Equip ──
  equipListWrapper: { flexDirection: "row", gap: norm(8) },
  equipCol:         { flex: 1, gap: norm(6) },
  equipRow:         { flexDirection: "row", alignItems: "center", gap: norm(6), backgroundColor: PANEL, borderRadius: 8, padding: norm(8), paddingLeft: norm(10) },
  equipEmoji:       { fontSize: norm(18), width: norm(24) },
  equipNome:        { fontSize: norm(10), fontWeight: "700" },
  equipStats:       { color: VERDE, fontSize: norm(9), marginTop: 1 },

  // Slot azioni rapide (3 quadranti)
  quickRow:         { flexDirection: "row", gap: norm(8) },
  quickSlot:        { flex: 1, backgroundColor: PANEL, borderRadius: 8, borderWidth: 1, borderColor: "#2A2A2A", padding: norm(10), alignItems: "center", gap: norm(4) },
  quickEmoji:       { fontSize: norm(20) },
  quickLabel:       { color: DIM, fontSize: norm(9), fontWeight: "600", textAlign: "center" },

  // ── Zaino ──
  zainoHeader:    { flexDirection: "row", alignItems: "center", paddingVertical: norm(8), paddingHorizontal: norm(4), borderBottomWidth: 1, borderBottomColor: "#1A1A1A", marginBottom: norm(4) },
  zainoCol:       { color: DIM, fontSize: norm(8), fontWeight: "800", letterSpacing: 0.5 },
  zainoRow:       { flexDirection: "row", alignItems: "center", paddingVertical: norm(9), paddingHorizontal: norm(4), borderBottomWidth: 1, borderBottomColor: "#0F0F0F", gap: norm(4) },
  zainoEmoji:     { fontSize: norm(16), textAlign: "center" },
  zainoNome:      { fontSize: norm(11), fontWeight: "700" },
  zainoDim:       { fontSize: norm(9), color: DIM },
  qtaBadge:       { backgroundColor: "#000", paddingHorizontal: norm(4), paddingVertical: norm(2), borderRadius: 4 },
  qtaTxt:         { color: GOLD, fontSize: norm(9), fontWeight: "800" },

  emptyBox:       { alignItems: "center", padding: norm(40) },
  emptyTxt:       { color: DIM, fontSize: norm(14) },

  // ── Modal oggetto ──
  overlay:        { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", justifyContent: "center", alignItems: "center", padding: norm(20) },
  modal:          { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: norm(20), width: "100%", maxHeight: "85%", gap: norm(10), alignItems: "center" },
  modalAvatarBig: { width: norm(80), height: norm(80), borderRadius: norm(12), backgroundColor: "#000", alignItems: "center", justifyContent: "center", borderWidth: 2 },
  modalTitle:     { fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5, textAlign: "center" },
  modalSub:       { color: DIM, fontSize: norm(11), fontWeight: "600", textAlign: "center" },
  modalStatsBox:  { backgroundColor: "#000", borderRadius: 8, padding: norm(12), width: "100%", gap: norm(4) },
  modalStatsLabel:{ color: DIM, fontSize: norm(9), fontWeight: "800", letterSpacing: 1, marginTop: norm(4) },
  modalStatsTxt:  { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  modalBtnRow:    { flexDirection: "row", gap: norm(8), width: "100%", marginTop: norm(4) },
  modalBtn:       { flex: 1, borderWidth: 1, borderRadius: 8, paddingVertical: norm(12), alignItems: "center" },
  modalBtnTxt:    { fontWeight: "900", fontSize: norm(11), letterSpacing: 0.5 },
  closeBtn:       { paddingVertical: norm(10), alignItems: "center", width: "100%", marginTop: norm(4) },
  closeBtnTxt:    { color: DIM, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },
  // ELEMENTI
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

  elemPlus: {
    color: "#444",
    fontSize: norm(28),
  },

  elemEmoji: {
    fontSize: norm(26),
  },

  elemLvl: {
    color: TEXT,
    fontWeight: "800",
    fontSize: norm(12),
  },

  elemMastery: {
    fontSize: norm(10),
    fontWeight: "700",
  },

  // MAGIE
  magieRow: {
    flexDirection: "row",
    gap: norm(10),
  },

  magiaCard: {
    backgroundColor: PANEL,
    padding: norm(10),
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    gap: norm(6),
  },

  magiaNome: {
    color: GOLD,
    fontWeight: "800",
    fontSize: norm(12),
  },

  magiaDesc: {
    color: DIM,
    fontSize: norm(10),
  },

  magiaStatsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  magiaStat: {
    color: TEXT,
    fontSize: norm(10),
  },

  magiaEmpty: {
    backgroundColor: "#0D0D0D",
    borderRadius: 10,
    padding: norm(14),
    alignItems: "center",
  },

  magiaEmptyTxt: {
    color: DIM,
  },

  // LISTA
  elemList: {
    gap: norm(6),
  },

  elemRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PANEL,
    padding: norm(10),
    borderRadius: 8,
    gap: norm(10),
  },

  elemListEmoji: {
    fontSize: norm(18),
  },

  elemListNome: {
    fontWeight: "700",
    fontSize: norm(11),
  },

  elemListSub: {
    color: DIM,
    fontSize: norm(9),
  },

  elemListLvl: {
    color: GOLD,
    fontWeight: "800",
  },
  // ── Coming soon ──
  comingSoonBox:    { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: norm(80), gap: norm(12) },
  comingSoonModal:  { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: norm(28), width: "100%", alignItems: "center", gap: norm(10) },
  comingSoonTitle:  { color: GOLD, fontSize: norm(20), fontWeight: "900", letterSpacing: 3 },
  comingSoonSub:    { color: DIM, fontSize: norm(12), textAlign: "center", lineHeight: norm(18) },
  comingSoonHint:   { color: "#333", fontSize: norm(10), fontStyle: "italic", marginTop: norm(8) },
});