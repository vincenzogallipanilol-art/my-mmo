import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  PixelRatio,
  Modal,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";
import { getNpcByLuogo } from "@/lib/data/luoghi";
import type { NpcRecord } from "@/lib/data/luoghi";
import { C, tabStyles } from "@/src/theme";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

// ─── TIPI ────────────────────────────────────────────────────────────────────

type TabPrincipale = "Generale" | "NPC" | "Premium";
const TABS: TabPrincipale[] = ["Generale", "NPC", "Premium"];

// Categorie reali da Firestore
const CATEGORIE_ITEM = [
  "COLLEZIONABILE",
  "CONSUMABILE",
  "UTILITA",
  "ARMA",
  "CORAZZA",
  "ANELLO",
  "COLLANA",
  "GUANTI",
  "STIVALI",
  "ELMO",
  "GAMBALI",
  "SCUDO",
] as const;

type CategoriaItem = typeof CATEGORIE_ITEM[number];

const RARITA_KEYS = [
  "Tutti",
  "Comune",
  "Insolito",
  "Raro",
  "Eletto",
  "Nobile",
  "Epico",
  "Leggendario",
  "Etereo",
  "Ancestrale",
] as const;
type RaritaFilter = typeof RARITA_KEYS[number];

// Ordine rarità per sorting
const RARITA_ORDER: Record<string, number> = {
  Rovinato: 0,
  Comune: 1,
  Insolito: 2,
  Raro: 3,
  Eletto: 4,
  Nobile: 5,
  Epico: 6,
  Leggendario: 7,
  Etereo: 8,
  Ancestrale: 9,
};

type ItemPremium = {
  id: string;
  nome: string;
  emoji: string;
  effetto: string;
  prezzo_diamanti: number;
};

const PREMIUM_ITEMS: ItemPremium[] = [
  { id: "prem_01", nome: "Elisir dell'Immortale", emoji: "✨", effetto: "HP e Vigore al 100% istantaneamente", prezzo_diamanti: 10 },
  { id: "prem_02", nome: "Runa del Destino", emoji: "🎮", effetto: "+5 EXP bonus per ogni passo per 24h", prezzo_diamanti: 25 },
  { id: "prem_03", nome: "Borsa Dimensionale", emoji: "👜", effetto: "+10 slot inventario permanenti", prezzo_diamanti: 50 },
];

// ─── COMPONENTE ──────────────────────────────────────────────────────────────

export default function Store() {
  const { personaggio, aggiornaStat } = useAuth();

  const [tab, setTab] = useState<TabPrincipale>("Generale");
  const [catSel, setCatSel] = useState<CategoriaItem | null>(null);
  const [raritaFilter, setRaritaFilter] = useState<RaritaFilter>("Tutti");
  const [itemDettaglio, setItemDettaglio] = useState<Item | null>(null);
  const [acquistando, setAcquistando] = useState<string | null>(null);
  const [npcSel, setNpcSel] = useState<NpcRecord | null>(null);
  const [showNegozio, setShowNegozio] = useState(false);

  if (!personaggio) return null;
  const p = personaggio;

  const npcPresenti = getNpcByLuogo(p.loc_attuale ?? "Loc_0002");
  const npcNegozi = npcPresenti.filter((n) => n.tipo === "Negozio");

  // Item NPC in vendita nella zona
  const itemsNegozio = npcSel?.id === "npc_barnaby"
    ? ITEMS.filter((i) => i && i.consumabile).slice(0, 4)
    : ITEMS.filter((i) => i && !i.consumabile).slice(0, 6);

  // Item della categoria selezionata, filtrati per rarità, ordinati per rarità poi prezzo
  const itemsCategoria: Item[] = catSel
    ? ITEMS.filter((i) => {
        if (!i || i.categoria !== catSel) return false;
        if (raritaFilter !== "Tutti" && i.rarita !== raritaFilter) return false;
        return true;
      }).sort((a, b) => {
        const rDiff = (RARITA_ORDER[b.rarita] ?? 0) - (RARITA_ORDER[a.rarita] ?? 0);
        if (rDiff !== 0) return rDiff;
        return (b.prezzo_oro ?? 0) - (a.prezzo_oro ?? 0);
      })
    : [];

  function addItemInv(itemId: string) {
    const inv = [...p.inventario];
    const idx = inv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0) inv[idx] = { ...inv[idx], quantita: inv[idx].quantita + 1 };
    else inv.push({ id_item: itemId, quantita: 1, assicurato: false });
    return inv;
  }

  async function compra(item: Item) {
    if (p.argento < item.prezzo_oro) {
      Alert.alert("Argento insufficiente", `Servono ${item.prezzo_oro} Ag.`);
      return;
    }
    setAcquistando(item.id);
    try {
      await aggiornaStat({ argento: p.argento - item.prezzo_oro, inventario: addItemInv(item.id) });
      Alert.alert("Acquistato!", `${item.nome} aggiunto alla borsa.`);
      setItemDettaglio(null);
    } catch {
      Alert.alert("Errore", "Transazione fallita.");
    } finally {
      setAcquistando(null);
    }
  }

  async function compraItemNpc(id: string, prezzo: number) {
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    await aggiornaStat({ argento: p.argento - prezzo, inventario: addItemInv(id) });
    Alert.alert("Acquistato!", "Item aggiunto alla borsa.");
  }

  async function riposa() {
    if (p.argento < 10) { Alert.alert("Argento insufficiente", "Servono 10 Ag per riposare."); return; }
    await aggiornaStat({ vigore: p.vigore_max, argento: p.argento - 10 });
    Alert.alert("Riposato!", "Vigore al 100%. -10 Ag.");
    setShowNegozio(false);
  }

  async function mangia() {
    await aggiornaStat({
      contatore_fame: 259200,
      ultima_fame_update: Date.now(),
      hp: Math.min(p.hp + Math.floor(p.hp_max * 0.1), p.hp_max),
    });
    Alert.alert("Pasto", "Sazietà ripristinata! HP +10%.");
    setShowNegozio(false);
  }

  function formatBonus(item: Item): string {
    const parts: string[] = [];
    if (item.bonus_for) parts.push(`+${item.bonus_for} FOR`);
    if (item.bonus_int) parts.push(`+${item.bonus_int} INT`);
    if (item.bonus_vel) parts.push(`+${item.bonus_vel} VEL`);
    if (item.bonus_res) parts.push(`+${item.bonus_res} RES`);
    if (item.bonus_luk) parts.push(`+${item.bonus_luk} LUK`);
    if (item.bonus_hp) parts.push(`+${item.bonus_hp} HP`);
    if (item.bonus_man) parts.push(`+${item.bonus_man} MP`);
    if (item.cura_hp) parts.push(`+${item.cura_hp} cura`);
    return parts.join("  ") || item.effetto || "—";
  }

  // ─── RENDER ────────────────────────────────────────────────────────────────

  return (
    <View style={s.container}>

      {/* Header valute */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>🏪 Negozio</Text>
          <Text style={s.headerSub}>Equipaggiamento e Risorse</Text>
        </View>
        <View style={s.valutaBox}>
          <View style={s.valutaItem}>
            <Text style={s.valutaTxt}>{p.argento} Ag</Text>
          </View>
          <View style={[s.valutaItem, { borderColor: C.DIAM + "40" }]}>
            <Text style={[s.valutaTxt, { color: C.DIAM }]}>{p.diamanti} 💎</Text>
          </View>
        </View>
      </View>

      {/* Tab principali */}
      <View style={s.tabRow}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[s.tabBtn, tab === t && s.tabBtnActive]}
            onPress={() => { setTab(t); setCatSel(null); setRaritaFilter("Tutti"); }}
          >
            <Text style={[s.tabTxt, tab === t && s.tabTxtActive]}>{t.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ══ TAB GENERALE ══ */}
      {tab === "Generale" && (
        catSel === null ? (
          // Griglia categorie
          <ScrollView contentContainerStyle={s.catGrid} showsVerticalScrollIndicator={false}>
            {CATEGORIE_ITEM.map((cat) => {
              const count = ITEMS.filter((i) => i && i.categoria === cat).length;
              return (
                <TouchableOpacity
                  key={cat}
                  style={s.catCard}
                  onPress={() => setCatSel(cat)}
                >
                  <Text style={s.catCardNome}>{cat}</Text>
                  <Text style={s.catCardCount}>{count} items</Text>
                  <Ionicons name="chevron-forward" size={norm(14)} color={C.GOLD} style={{ marginTop: 4 }} />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : (
          // Lista item della categoria
          <View style={{ flex: 1 }}>
            {/* Back header */}
            <TouchableOpacity style={s.backRow} onPress={() => { setCatSel(null); setRaritaFilter("Tutti"); }}>
              <Ionicons name="arrow-back" size={norm(18)} color={C.GOLD} />
              <Text style={s.backTxt}>{catSel}</Text>
              <Text style={s.backCount}>{itemsCategoria.length} items</Text>
            </TouchableOpacity>

            {/* Filtro rarità */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.raritaBar}>
              {RARITA_KEYS.map((r) => {
                const isActive = raritaFilter === r;
                const col = r === "Tutti" ? C.GOLD : (RARITA_COLOR[r as keyof typeof RARITA_COLOR] ?? C.GOLD);
                return (
                  <TouchableOpacity
                    key={r}
                    style={[s.raritaBtn, isActive && { backgroundColor: col + "22", borderColor: col }]}
                    onPress={() => setRaritaFilter(r)}
                  >
                    <Text style={[s.raritaBtnTxt, { color: isActive ? col : C.DIM }]}>{r.toUpperCase()}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Intestazione tabella */}
            <View style={s.tableHead}>
              <Text style={[s.thTxt, { width: norm(24) }]}> </Text>
              <Text style={[s.thTxt, { flex: 1 }]}>NOME</Text>
              <Text style={[s.thTxt, { width: norm(55) }]}>RARITÀ</Text>
              <Text style={[s.thTxt, { width: norm(55) }]}>STATS</Text>
              <Text style={[s.thTxt, { width: norm(42) }]}>VAL</Text>
            </View>

            {itemsCategoria.length === 0 ? (
              <View style={s.emptyBox}>
                <Text style={s.emptyTxt}>Nessun item in questa categoria</Text>
              </View>
            ) : (
              <FlatList
                data={itemsCategoria}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: norm(40) }}
                renderItem={({ item }) => {
                  const rc = RARITA_COLOR[item.rarita] ?? C.DIM;
                  const affordable = p.argento >= item.prezzo_oro;
                  return (
                    <TouchableOpacity
                      style={[s.tableRow, { borderLeftColor: rc }]}
                      onPress={() => setItemDettaglio(item)}
                    >
                      <Text style={[s.rowEmoji, { width: norm(24) }]}>{item.emoji}</Text>
                      <Text style={[s.rowNome, { flex: 1, color: rc }]} numberOfLines={1}>
                        {item.nome}
                      </Text>
                      <Text style={[s.rowDim, { width: norm(55), color: rc }]} numberOfLines={1}>
                        {item.rarita}
                      </Text>
                      <Text style={[s.rowDim, { width: norm(55), color: "#27AE60" }]} numberOfLines={1}>
                        {formatBonus(item)}
                      </Text>
                      <Text style={[s.rowDim, { width: norm(42), color: affordable ? C.GOLD : C.ROSSO }]}>
                        {item.prezzo_oro}Ag
                      </Text>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        )
      )}

      {/* ══ TAB NPC ══ */}
      {tab === "NPC" && (
        <ScrollView contentContainerStyle={s.npcContent} showsVerticalScrollIndicator={false}>
          {npcNegozi.length === 0 ? (
            <View style={s.emptyNpc}>
              <Ionicons name="storefront-outline" size={norm(40)} color="#1A1A1A" />
              <Text style={s.emptyNpcTxt}>Nessun NPC mercante in zona</Text>
              <Text style={s.emptyNpcSub}>Spostati in una città per trovare commercianti</Text>
            </View>
          ) : (
            npcNegozi.map((npc) => (
              <TouchableOpacity
                key={npc.id}
                style={s.cardNpc}
                onPress={() => { setNpcSel(npc); setShowNegozio(true); }}
              >
                <Text style={s.cardNpcEmoji}>{npc.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardNpcNome}>{npc.nome.toUpperCase()}</Text>
                  <Text style={s.cardNpcRuolo}>{npc.ruolo}</Text>
                  <Text style={s.cardNpcOrario}>{npc.orario}</Text>
                </View>
                <Ionicons name="chevron-forward" size={norm(16)} color={C.GOLD} />
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      {/* ══ TAB PREMIUM ══ */}
      {tab === "Premium" && (
        <View style={s.wip}>
          <Text style={s.wipEmoji}>🚧</Text>
          <Text style={s.wipTitle}>LAVORI IN CORSO</Text>
          <Text style={s.wipSub}>Il negozio premium sarà disponibile in un prossimo aggiornamento.</Text>
        </View>
      )}

      {/* ══ MODAL DETTAGLIO ITEM ══ */}
      <Modal
        visible={!!itemDettaglio}
        transparent
        animationType="fade"
        onRequestClose={() => setItemDettaglio(null)}
      >
        <View style={s.overlay}>
          <View style={s.modal}>
            {itemDettaglio && (() => {
              const item = itemDettaglio;
              const rc = RARITA_COLOR[item.rarita] ?? C.DIM;
              const affordable = p.argento >= item.prezzo_oro;
              return (
                <>
                  <View style={[s.modalAvatar, { borderColor: rc }]}>
                    <Text style={{ fontSize: norm(40) }}>{item.emoji}</Text>
                  </View>
                  <Text style={[s.modalTitle, { color: rc }]}>{item.nome.toUpperCase()}</Text>
                  <Text style={s.modalSub}>{item.rarita} · {item.categoria}</Text>

                  <View style={s.modalStatsBox}>
                    <View style={s.modalStatRow}>
                      <Text style={s.modalStatLabel}>TIPO</Text>
                      <Text style={s.modalStatVal}>{item.categoria}</Text>
                    </View>
                    <View style={s.modalStatRow}>
                      <Text style={s.modalStatLabel}>STATS</Text>
                      <Text style={[s.modalStatVal, { color: "#27AE60" }]}>{formatBonus(item)}</Text>
                    </View>
                    <View style={s.modalStatRow}>
                      <Text style={s.modalStatLabel}>EFFETTO</Text>
                      <Text style={s.modalStatVal}>{item.effetto || "—"}</Text>
                    </View>
                    <View style={s.modalStatRow}>
                      <Text style={s.modalStatLabel}>VALORE</Text>
                      <Text style={[s.modalStatVal, { color: C.GOLD }]}>{item.prezzo_oro} Ag</Text>
                    </View>
                    <View style={s.modalStatRow}>
                      <Text style={s.modalStatLabel}>ORO DISPONIBILE</Text>
                      <Text style={[s.modalStatVal, { color: affordable ? C.GOLD : C.ROSSO }]}>
                        {p.argento} Ag
                      </Text>
                    </View>
                  </View>

                  <View style={s.modalBtnRow}>
                    <TouchableOpacity
                      style={[s.modalBtn, { borderColor: affordable ? C.GOLD : C.DIM, backgroundColor: affordable ? C.GOLD + "18" : "transparent" }]}
                      onPress={() => compra(item)}
                      disabled={!affordable || acquistando === item.id}
                    >
                      <Text style={[s.modalBtnTxt, { color: affordable ? C.GOLD : C.DIM }]}>
                        {acquistando === item.id ? "..." : "COMPRA"}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[s.modalBtn, { borderColor: C.DIM }]}
                      onPress={() => setItemDettaglio(null)}
                    >
                      <Text style={[s.modalBtnTxt, { color: C.DIM }]}>CHIUDI</Text>
                    </TouchableOpacity>
                  </View>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      {/* ══ MODAL NEGOZIO NPC ══ */}
      <Modal
        visible={showNegozio}
        transparent
        animationType="fade"
        onRequestClose={() => { setShowNegozio(false); setNpcSel(null); }}
      >
        <View style={s.overlay}>
          <View style={s.modal}>
            {npcSel && (
              <>
                <Text style={s.modalTitle}>{npcSel.emoji} {npcSel.nome}</Text>
                <Text style={s.modalSub}>{npcSel.dialogo}</Text>

                {npcSel.id !== "npc_barnaby" && (
                  <>
                    <Text style={s.sectionLabel}>🛒 BANCONE</Text>
                    <ScrollView style={{ maxHeight: norm(260) }}>
                      {itemsNegozio.map((item) => (
                        <View key={item.id} style={s.shopRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={s.shopNome}>{item.nome}</Text>
                            <Text style={s.shopEff}>{item.effetto}</Text>
                          </View>
                          <View style={s.shopDx}>
                            <Text style={s.shopPrezzo}>🪙 {item.prezzo_oro} Ag</Text>
                            <TouchableOpacity
                              style={s.btnShopCompra}
                              onPress={() => compraItemNpc(item.id, item.prezzo_oro)}
                            >
                              <Text style={s.btnShopCompraTxt}>COMPRA</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </ScrollView>
                  </>
                )}

                {npcSel.id === "npc_barnaby" && (
                  <>
                    <Text style={s.sectionLabel}>🛏 SERVIZI</Text>
                    <TouchableOpacity style={s.npcAction} onPress={riposa}>
                      <Text style={s.npcActionTxt}>🛌 Riposa — Vigore 100% — 10 Ag</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.npcAction} onPress={mangia}>
                      <Text style={s.npcActionTxt}>🍖 Mangia — Sazietà piena</Text>
                    </TouchableOpacity>
                  </>
                )}

                <TouchableOpacity
                  style={s.closeBtn}
                  onPress={() => { setShowNegozio(false); setNpcSel(null); }}
                >
                  <Text style={s.closeBtnTxt}>CHIUDI</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── STILI ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container:        { flex: 1, backgroundColor: C.BG },

  header:           { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(16), backgroundColor: C.PANEL, borderBottomWidth: 1, borderBottomColor: C.BORDER },
  headerTitle:      { color: C.GOLD, fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  headerSub:        { color: C.DIM, fontSize: norm(11), marginTop: 2 },
  valutaBox:        { flexDirection: "row", gap: norm(8) },
  valutaItem:       { paddingHorizontal: norm(10), paddingVertical: norm(5), borderRadius: 8, borderWidth: 1, borderColor: C.BORDER, backgroundColor: "#000" },
  valutaTxt:        { color: C.GOLD, fontSize: norm(12), fontWeight: "800" },

  tabRow:           { flexDirection: "row", backgroundColor: C.PANEL, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  tabBtn:           { flex: 1, paddingVertical: norm(12), alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabBtnActive:     { borderBottomColor: C.GOLD },
  tabTxt:           { color: C.DIM, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },
  tabTxtActive:     { color: C.GOLD },

  // Categorie griglia
  catGrid:          { padding: norm(14), gap: norm(10), flexDirection: "row", flexWrap: "wrap" },
  catCard:          { width: "47%", backgroundColor: C.PANEL, borderRadius: 10, borderWidth: 1, borderColor: C.BORDER, padding: norm(14), gap: norm(4) },
  catCardNome:      { color: C.TEXT, fontSize: norm(13), fontWeight: "800" },
  catCardCount:     { color: C.DIM, fontSize: norm(10) },

  // Back row
  backRow:          { flexDirection: "row", alignItems: "center", gap: norm(10), padding: norm(14), backgroundColor: C.PANEL, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  backTxt:          { color: C.GOLD, fontSize: norm(13), fontWeight: "800", flex: 1 },
  backCount:        { color: C.DIM, fontSize: norm(11) },

  raritaBar:        { paddingHorizontal: norm(12), paddingVertical: norm(8), gap: norm(6) },
  raritaBtn:        { paddingHorizontal: norm(10), paddingVertical: norm(5), borderRadius: 20, borderWidth: 1, borderColor: "#2A2A2A" },
  raritaBtnTxt:     { fontSize: norm(9), fontWeight: "800", letterSpacing: 0.5 },

  // Tabella
  tableHead:        { flexDirection: "row", alignItems: "center", paddingHorizontal: norm(12), paddingVertical: norm(8), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  thTxt:            { color: C.DIM, fontSize: norm(8), fontWeight: "800", letterSpacing: 0.5 },
  tableRow:         { flexDirection: "row", alignItems: "center", paddingHorizontal: norm(12), paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#0F0F0F", borderLeftWidth: 2, gap: norm(4) },
  rowEmoji:         { fontSize: norm(16), textAlign: "center" },
  rowNome:          { fontSize: norm(11), fontWeight: "700" },
  rowDim:           { fontSize: norm(9), color: C.DIM },

  emptyBox:         { alignItems: "center", padding: norm(40) },
  emptyTxt:         { color: C.DIM, fontSize: norm(13) },

  // NPC
  npcContent:       { padding: norm(14), gap: norm(10) },
  cardNpc:          { backgroundColor: C.PANEL, borderRadius: 12, borderWidth: 1, borderColor: C.BORDER, padding: norm(14), flexDirection: "row", alignItems: "center", gap: norm(12) },
  cardNpcEmoji:     { fontSize: norm(30) },
  cardNpcNome:      { color: C.TEXT, fontSize: norm(13), fontWeight: "800" },
  cardNpcRuolo:     { color: C.GOLD, fontSize: norm(11) },
  cardNpcOrario:    { color: C.DIM, fontSize: norm(10) },
  emptyNpc:         { alignItems: "center", paddingVertical: norm(60), gap: norm(10) },
  emptyNpcTxt:      { color: C.DIM, fontSize: norm(13), fontWeight: "700" },
  emptyNpcSub:      { color: C.DIM, fontSize: norm(11) },

  // Premium WIP
  wip:              { flex: 1, alignItems: "center", justifyContent: "center", gap: norm(12), padding: norm(40) },
  wipEmoji:         { fontSize: norm(48) },
  wipTitle:         { color: C.GOLD, fontSize: norm(20), fontWeight: "900", letterSpacing: 3 },
  wipSub:           { color: C.DIM, fontSize: norm(13), textAlign: "center", lineHeight: norm(20) },

  // Modal
  overlay:          { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", justifyContent: "center", alignItems: "center", padding: norm(20) },
  modal:            { backgroundColor: C.PANEL, borderRadius: 16, borderWidth: 1, borderColor: C.BORDER, padding: norm(20), width: "100%", maxHeight: "85%", gap: norm(12), alignItems: "center" },
  modalAvatar:      { width: norm(80), height: norm(80), borderRadius: norm(12), backgroundColor: "#000", alignItems: "center", justifyContent: "center", borderWidth: 2 },
  modalTitle:       { fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5, textAlign: "center", color: C.TEXT },
  modalSub:         { color: C.DIM, fontSize: norm(11), textAlign: "center" },
  modalStatsBox:    { backgroundColor: "#000", borderRadius: 8, padding: norm(12), width: "100%", gap: norm(8) },
  modalStatRow:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalStatLabel:   { color: C.DIM, fontSize: norm(9), fontWeight: "800", letterSpacing: 1 },
  modalStatVal:     { color: C.TEXT, fontSize: norm(12), fontWeight: "600", flex: 1, textAlign: "right" },
  modalBtnRow:      { flexDirection: "row", gap: norm(10), width: "100%" },
  modalBtn:         { flex: 1, borderWidth: 1, borderRadius: 8, paddingVertical: norm(12), alignItems: "center" },
  modalBtnTxt:      { fontWeight: "900", fontSize: norm(12), letterSpacing: 0.5 },

  sectionLabel:     { color: C.GOLD, fontSize: norm(11), fontWeight: "900", letterSpacing: 1, marginTop: norm(4), alignSelf: "flex-start" },
  shopRow:          { flexDirection: "row", alignItems: "center", paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#1A1A1A", gap: norm(10) },
  shopNome:         { color: C.TEXT, fontSize: norm(12), fontWeight: "700" },
  shopEff:          { color: C.DIM, fontSize: norm(10) },
  shopDx:           { alignItems: "flex-end", gap: norm(4) },
  shopPrezzo:       { color: C.GOLD, fontSize: norm(11), fontWeight: "800" },
  btnShopCompra:    { paddingHorizontal: norm(10), paddingVertical: norm(5), borderRadius: 6, borderWidth: 1, borderColor: C.GOLD },
  btnShopCompraTxt: { color: C.GOLD, fontSize: norm(10), fontWeight: "800" },
  npcAction:        { padding: norm(12), borderRadius: 8, borderWidth: 1, borderColor: C.BORDER, backgroundColor: "#000", width: "100%" },
  npcActionTxt:     { color: C.TEXT, fontSize: norm(12), fontWeight: "700" },
  closeBtn:         { padding: norm(12), alignItems: "center", width: "100%" },
  closeBtnTxt:      { color: C.DIM, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },
});