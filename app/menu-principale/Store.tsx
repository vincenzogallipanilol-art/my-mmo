import React, { useState, useMemo, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Dimensions, PixelRatio, Modal, FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";
import { getNpcByLuogo, fetchNpcsFromFirestore } from "@/lib/data/luoghi";
import type { NpcRecord } from "@/lib/data/luoghi";

const { width: W, height: H } = Dimensions.get("window");
// Normalizza le dimensioni in base alla larghezza dello schermo
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

// Palette dark fantasy — identica a Home
const BG      = "#050508";
const GOLD    = "#C9A84C";
const GOLD_LT = "#E8C97A";
const BORDER  = "rgba(201,168,76,0.18)";
const BORDER2 = "rgba(201,168,76,0.08)";
const TEXT    = "#EDE8DC";
const DIM     = "#4A4540";
const DIM2    = "#6B6560";
const PANEL   = "#0A0A0E";
const ROSSO   = "#C0392B";
const VERDE   = "#27AE60";

type TabPrincipale = "Generale" | "NPC" | "Premium";
const TABS: TabPrincipale[] = ["Generale", "NPC", "Premium"];

// Categorie disponibili negli item
const CATEGORIE_ITEM = [
  "COLLEZIONABILE", "CONSUMABILE", "UTILITA", "ARMA", "CORAZZA",
  "ANELLO", "COLLANA", "GUANTI", "STIVALI", "ELMO", "GAMBALI", "SCUDO",
] as const;
type CategoriaItem = typeof CATEGORIE_ITEM[number];

// Rarità filtrabili
const RARITA_KEYS = [
  "Tutti", "Comune", "Insolito", "Raro", "Eletto", "Nobile",
  "Epico", "Leggendario", "Etereo", "Ancestrale",
] as const;
type RaritaFilter = typeof RARITA_KEYS[number];

// Ordine numerico rarità per sorting
const RARITA_ORDER: Record<string, number> = {
  Rovinato: 0, Comune: 1, Insolito: 2, Raro: 3, Eletto: 4,
  Nobile: 5, Epico: 6, Leggendario: 7, Etereo: 8, Ancestrale: 9,
};

// Mappa categoria → slot equipaggiamento personaggio
const CATEGORIA_SLOT: Partial<Record<CategoriaItem, string>> = {
  ARMA: "arma", CORAZZA: "corazza", ANELLO: "anello", COLLANA: "collana",
  GUANTI: "guanti", STIVALI: "stivali", ELMO: "elmo", GAMBALI: "gambali", SCUDO: "scudo",
};

// Chiavi stat confrontabili nel modal dettaglio
const STAT_KEYS: Array<{ key: keyof Item; label: string }> = [
  { key: "bonus_for", label: "FOR" }, { key: "bonus_int", label: "INT" },
  { key: "bonus_vel", label: "VEL" }, { key: "bonus_res", label: "RES" },
  { key: "bonus_luk", label: "LUK" }, { key: "bonus_hp",  label: "HP"  },
  { key: "bonus_man", label: "MP"  }, { key: "cura_hp",   label: "CURA" },
  { key: "bonus_dif", label: "DIF" }, { key: "bonus_atk", label: "ATK" },
];

type SortCol = "nome" | "rarita" | "stats" | "val" | null;
type SortDir = "asc" | "desc";

export default function Store() {
  const { personaggio, aggiornaStat } = useAuth();

  // Stato tab principale
  const [tab, setTab]                     = useState<TabPrincipale>("Generale");
  // Categoria selezionata nel tab generale
  const [catSel, setCatSel]               = useState<CategoriaItem | null>(null);
  // Filtro rarità attivo
  const [raritaFilter, setRaritaFilter]   = useState<RaritaFilter>("Tutti");
  // Item aperto nel modal dettaglio
  const [itemDettaglio, setItemDettaglio] = useState<Item | null>(null);
  // ID item in acquisto
  const [acquistando, setAcquistando]     = useState<string | null>(null);
  // NPC selezionato
  const [npcSel, setNpcSel]               = useState<NpcRecord | null>(null);
  // Visibilità modal negozio NPC
  const [showNegozio, setShowNegozio]     = useState(false);
  // Colonna sorting attiva
  const [sortCol, setSortCol]             = useState<SortCol>(null);
  // Direzione sorting
  const [sortDir, setSortDir]             = useState<SortDir>("asc");

  // Carica NPC da Firestore (no-op se già caricati da Home.tsx)
  useEffect(() => { fetchNpcsFromFirestore(); }, []);

  if (!personaggio) return null;
  const p = personaggio;

  // NPC di tipo Negozio nella location attuale
  const npcPresenti = getNpcByLuogo(p.loc_attuale ?? "Loc_0002");
  const npcNegozi   = npcPresenti.filter((n) => n.tipo === "Negozio");

  // Item esposti dall'NPC selezionato
  const itemsNegozio = npcSel?.id === "npc_barnaby"
    ? ITEMS.filter((i) => i && i.consumabile).slice(0, 4)
    : ITEMS.filter((i) => i && !i.consumabile).slice(0, 6);

  // Item filtrati, ordinati per la categoria selezionata
  const itemsCategoria: Item[] = useMemo(() => {
    if (!catSel) return [];
    let lista = ITEMS.filter((i) => {
      if (!i || i.categoria !== catSel) return false;
      if (raritaFilter !== "Tutti" && i.rarita !== raritaFilter) return false;
      return true;
    });
    if (sortCol === "nome") {
      lista = [...lista].sort((a, b) => sortDir === "asc" ? a.nome.localeCompare(b.nome) : b.nome.localeCompare(a.nome));
    } else if (sortCol === "rarita") {
      lista = [...lista].sort((a, b) => { const d = (RARITA_ORDER[a.rarita] ?? 0) - (RARITA_ORDER[b.rarita] ?? 0); return sortDir === "asc" ? d : -d; });
    } else if (sortCol === "stats") {
      const sum = (i: Item) => (i.bonus_for ?? 0) + (i.bonus_int ?? 0) + (i.bonus_vel ?? 0) + (i.bonus_res ?? 0) + (i.bonus_luk ?? 0) + (i.bonus_hp ?? 0) + (i.bonus_man ?? 0) + (i.cura_hp ?? 0);
      lista = [...lista].sort((a, b) => sortDir === "asc" ? sum(a) - sum(b) : sum(b) - sum(a));
    } else if (sortCol === "val") {
      lista = [...lista].sort((a, b) => sortDir === "asc" ? (a.prezzo_oro ?? 0) - (b.prezzo_oro ?? 0) : (b.prezzo_oro ?? 0) - (a.prezzo_oro ?? 0));
    } else {
      lista = [...lista].sort((a, b) => { const r = (RARITA_ORDER[b.rarita] ?? 0) - (RARITA_ORDER[a.rarita] ?? 0); return r !== 0 ? r : (b.prezzo_oro ?? 0) - (a.prezzo_oro ?? 0); });
    }
    return lista;
  }, [catSel, raritaFilter, sortCol, sortDir]);

  // Item equipaggiato nello stesso slot dell'item in dettaglio
  const itemEquipaggiato: Item | null = useMemo(() => {
    if (!itemDettaglio) return null;
    const slot = CATEGORIA_SLOT[itemDettaglio.categoria as CategoriaItem];
    if (!slot) return null;
    const idEquip = (p as any)[slot];
    if (!idEquip) return null;
    return ITEMS.find((i) => i && i.id === idEquip) ?? null;
  }, [itemDettaglio, p]);

  // Alterna direzione sorting o imposta nuova colonna
  function handleSort(col: SortCol) {
    if (sortCol === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortCol(col); setSortDir("asc"); }
  }

  // Freccia direzione colonna sorting
  function sortArrow(col: SortCol) {
    if (sortCol !== col) return " ↕";
    return sortDir === "asc" ? " ↑" : " ↓";
  }

  // Aggiunge o incrementa item nell'inventario
  function addItemInv(itemId: string) {
    const inv = [...p.inventario];
    const idx = inv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0) inv[idx] = { ...inv[idx], quantita: inv[idx].quantita + 1 };
    else inv.push({ id_item: itemId, quantita: 1, assicurato: false });
    return inv;
  }

  // Acquisto dal negozio generale
  async function compra(item: Item) {
    if (p.argento < item.prezzo_oro) { Alert.alert("Argento insufficiente", `Servono ${item.prezzo_oro} Ag.`); return; }
    setAcquistando(item.id);
    try {
      await aggiornaStat({ argento: p.argento - item.prezzo_oro, inventario: addItemInv(item.id) });
      Alert.alert("Acquistato!", `${item.nome} aggiunto all'inventario.`);
      setItemDettaglio(null);
    } catch { Alert.alert("Errore", "Transazione fallita."); }
    finally { setAcquistando(null); }
  }

  // Acquisto da negozio NPC
  async function compraItemNpc(id: string, prezzo: number) {
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    await aggiornaStat({ argento: p.argento - prezzo, inventario: addItemInv(id) });
    Alert.alert("Acquistato!", "Item aggiunto all'inventario.");
  }

  // Riposo dalla locanda
  async function riposa() {
    if (p.argento < 10) { Alert.alert("Argento insufficiente", "Servono 10 Ag per riposare."); return; }
    await aggiornaStat({ vigore: p.vigore_max, argento: p.argento - 10 });
    Alert.alert("Riposato!", "Vigore al 100%. -10 Ag.");
    setShowNegozio(false);
  }

  // Pasto dalla locanda: ripristina HP
  async function mangia() {
    await aggiornaStat({ hp: Math.min(p.hp + Math.floor(p.hp_max * 0.1), p.hp_max) });
    Alert.alert("Pasto", "HP +10%.");
    setShowNegozio(false);
  }

  // Stringa riassuntiva bonus item
  function formatBonus(item: Item): string {
    const parts: string[] = [];
    if (item.bonus_for) parts.push(`+${item.bonus_for} FOR`);
    if (item.bonus_int) parts.push(`+${item.bonus_int} INT`);
    if (item.bonus_vel) parts.push(`+${item.bonus_vel} VEL`);
    if (item.bonus_res) parts.push(`+${item.bonus_res} RES`);
    if (item.bonus_luk) parts.push(`+${item.bonus_luk} LUK`);
    if (item.bonus_hp)  parts.push(`+${item.bonus_hp} HP`);
    if (item.bonus_man) parts.push(`+${item.bonus_man} MP`);
    if (item.cura_hp)   parts.push(`+${item.cura_hp} cura`);
    return parts.join("  ") || item.effetto || "—";
  }

  // Modal dettaglio item con tabella stats comparativa
  function renderModalDettaglio(item: Item) {
    const rc         = RARITA_COLOR[item.rarita] ?? DIM2;
    const affordable = p.argento >= item.prezzo_oro;
    const cat        = item.categoria as CategoriaItem;
    const isCollezionabile = cat === "COLLEZIONABILE";
    const isConsumabile    = cat === "CONSUMABILE" || cat === "UTILITA";
    const isEquipaggiabile = !isCollezionabile && !isConsumabile;

    return (
      <>
        {/* Avatar item con bordo colorato per rarità */}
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

          {/* Collezionabile: descrizione + valore */}
          {isCollezionabile && (
            <>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>DESCRIZIONE</Text>
                <Text style={s.modalStatVal}>{item.descrizione || item.effetto || "—"}</Text>
              </View>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>VALORE</Text>
                <Text style={[s.modalStatVal, { color: GOLD_LT }]}>{item.prezzo_oro} Ag</Text>
              </View>
            </>
          )}

          {/* Consumabile: effetto + valore */}
          {isConsumabile && (
            <>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>EFFETTO</Text>
                <Text style={[s.modalStatVal, { color: VERDE }]}>{item.effetto || "—"}</Text>
              </View>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>VALORE</Text>
                <Text style={[s.modalStatVal, { color: GOLD_LT }]}>{item.prezzo_oro} Ag</Text>
              </View>
            </>
          )}

          {/* Equipaggiabile: tabella stats con confronto */}
          {isEquipaggiabile && (
            <>
              {item.descrizione ? (
                <View style={s.modalStatRow}>
                  <Text style={s.modalStatLabel}>DESCRIZIONE</Text>
                  <Text style={s.modalStatVal}>{item.descrizione}</Text>
                </View>
              ) : null}
              <View style={s.statTable}>
                <View style={s.statTableHead}>
                  <Text style={[s.statTableHeaderTxt, { flex: 1, textAlign: "left" }]}>STAT</Text>
                  <Text style={s.statTableHeaderTxt}>ATT.</Text>
                  <Text style={s.statTableHeaderTxt}>NUOVO</Text>
                  <Text style={s.statTableHeaderTxt}>Δ</Text>
                </View>
                {STAT_KEYS.map(({ key, label }) => {
                  const valNuovo   = (item[key] as number) || 0;
                  const valAttuale = itemEquipaggiato ? ((itemEquipaggiato[key] as number) || 0) : 0;
                  const diff       = valNuovo - valAttuale;
                  const diffColor  = diff > 0 ? VERDE : diff < 0 ? ROSSO : DIM2;
                  const diffTxt    = diff > 0 ? `+${diff}` : diff < 0 ? `${diff}` : "—";
                  if (valNuovo === 0 && valAttuale === 0) return null;
                  return (
                    <View key={label} style={s.statTableRow}>
                      <Text style={[s.statTableCell, { flex: 1, textAlign: "left", color: DIM2 }]}>{label}</Text>
                      <Text style={[s.statTableCell, { color: TEXT }]}>{valAttuale || "—"}</Text>
                      <Text style={[s.statTableCell, { color: diffColor }]}>{valNuovo || "—"}</Text>
                      <Text style={[s.statTableCell, { color: diffColor, fontWeight: "900" }]}>{diffTxt}</Text>
                    </View>
                  );
                })}
              </View>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>VALORE</Text>
                <Text style={[s.modalStatVal, { color: GOLD_LT }]}>{item.prezzo_oro} Ag</Text>
              </View>
            </>
          )}
        </View>

        {/* Bottoni acquisto e chiusura */}
        <View style={s.modalBtnRow}>
          <TouchableOpacity
            style={[s.btnPrimario, !affordable && s.btnDisabled]}
            onPress={() => compra(item)}
            disabled={!affordable || acquistando === item.id}
          >
            <Text style={[s.btnPrimarioTxt, !affordable && { color: DIM2 }]}>
              {acquistando === item.id ? "…" : "COMPRA"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnSecondario} onPress={() => setItemDettaglio(null)}>
            <Text style={s.btnSecondarioTxt}>CHIUDI</Text>
          </TouchableOpacity>
        </View>
      </>
    );
  }

  // Modal negozio NPC
  function renderModalNpc() {
    if (!npcSel) return null;
    return (
      <>
        <View style={[s.modalAvatar, { borderColor: GOLD }]}>
          <Text style={{ fontSize: norm(40) }}>{npcSel.emoji}</Text>
        </View>
        <Text style={[s.modalTitle, { color: GOLD_LT }]}>{npcSel.nome.toUpperCase()}</Text>
        <Text style={s.modalSub}>{npcSel.ruolo} · {npcSel.orario}</Text>
        <Text style={[s.modalSub, { fontStyle: "italic", marginTop: -norm(4) }]}>"{npcSel.dialogo}"</Text>

        {/* Bancone item NPC */}
        {npcSel.id !== "npc_barnaby" && (
          <>
            <SectionLabel label="🛒 BANCONE" />
            <ScrollView style={{ maxHeight: norm(260), width: "100%" }} showsVerticalScrollIndicator={false}>
              {itemsNegozio.map((item) => {
                const rc         = RARITA_COLOR[item.rarita] ?? DIM2;
                const affordable = p.argento >= item.prezzo_oro;
                return (
                  <View key={item.id} style={[s.shopRow, { borderLeftColor: rc }]}>
                    <Text style={s.shopEmoji}>{item.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.shopNome, { color: rc }]}>{item.nome}</Text>
                      <Text style={s.shopEff}>{item.effetto || formatBonus(item)}</Text>
                    </View>
                    <View style={s.shopDx}>
                      <Text style={[s.shopPrezzo, { color: affordable ? GOLD_LT : ROSSO }]}>🪙 {item.prezzo_oro} Ag</Text>
                      <TouchableOpacity
                        style={[s.btnShopCompra, !affordable && s.btnDisabled]}
                        onPress={() => compraItemNpc(item.id, item.prezzo_oro)}
                        disabled={!affordable}
                      >
                        <Text style={[s.btnShopCompraTxt, !affordable && { color: DIM2 }]}>COMPRA</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </>
        )}

        {/* Servizi locanda */}
        {npcSel.id === "npc_barnaby" && (
          <>
            <SectionLabel label="🛏 SERVIZI" />
            <TouchableOpacity style={s.npcAction} onPress={riposa}>
              <Text style={s.npcActionTxt}>🛌 Riposa — Vigore 100% — 10 Ag</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.npcAction} onPress={mangia}>
              <Text style={s.npcActionTxt}>🍖 Mangia — HP +10%</Text>
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity style={s.closeBtn} onPress={() => { setShowNegozio(false); setNpcSel(null); }}>
          <Text style={s.closeBtnTxt}>Chiudi</Text>
        </TouchableOpacity>
      </>
    );
  }

  return (
    <View style={s.container}>

      {/* Header — nessun pannello separato */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>🏪 Negozio</Text>
          <Text style={s.headerSub}>Equipaggiamento e Risorse</Text>
        </View>
        {/* Valute compatte senza box opaco */}
        <View style={s.valutaCol}>
          <Text style={s.valutaTxt}>🪙 {p.argento} Ag</Text>
          <Text style={[s.valutaTxt, { color: "#4FC3F7" }]}>💎 {p.diamanti}</Text>
        </View>
      </View>

      {/* Tab principali */}
      <View style={s.tabRow}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[s.tabBtn, tab === t && s.tabBtnActive]}
            onPress={() => { setTab(t); setCatSel(null); setRaritaFilter("Tutti"); setSortCol(null); setSortDir("asc"); }}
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
                <TouchableOpacity key={cat} style={s.catCard} onPress={() => setCatSel(cat)}>
                  <Text style={s.catCardNome}>{cat}</Text>
                  <Text style={s.catCardCount}>{count} items</Text>
                  <Ionicons name="chevron-forward" size={norm(14)} color={GOLD} style={{ marginTop: 4 }} />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>
            {/* Riga back + nome categoria */}
            <TouchableOpacity style={s.backRow} onPress={() => { setCatSel(null); setRaritaFilter("Tutti"); setSortCol(null); setSortDir("asc"); }}>
              <Ionicons name="arrow-back" size={norm(18)} color={GOLD} />
              <Text style={s.backTxt}>{catSel}</Text>
              <Text style={s.backCount}>{itemsCategoria.length} items</Text>
            </TouchableOpacity>

            {/* Intestazioni colonne sortabili */}
            <View style={s.tableHead}>
              <Text style={[s.thTxt, { width: norm(24) }]}> </Text>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => handleSort("nome")}>
                <Text style={[s.thTxt, sortCol === "nome" && s.thActive]}>NOME{sortArrow("nome")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ width: norm(55) }} onPress={() => handleSort("rarita")}>
                <Text style={[s.thTxt, sortCol === "rarita" && s.thActive]}>RARITÀ{sortArrow("rarita")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ width: norm(55) }} onPress={() => handleSort("stats")}>
                <Text style={[s.thTxt, sortCol === "stats" && s.thActive]}>STATS{sortArrow("stats")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ width: norm(42) }} onPress={() => handleSort("val")}>
                <Text style={[s.thTxt, sortCol === "val" && s.thActive]}>VAL{sortArrow("val")}</Text>
              </TouchableOpacity>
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
                  const rc         = RARITA_COLOR[item.rarita] ?? DIM2;
                  const affordable = p.argento >= item.prezzo_oro;
                  return (
                    <TouchableOpacity style={[s.tableRow, { borderLeftColor: rc }]} onPress={() => setItemDettaglio(item)}>
                      <Text style={[s.rowEmoji, { width: norm(24) }]}>{item.emoji}</Text>
                      <Text style={[s.rowNome, { flex: 1, color: rc }]} numberOfLines={1}>{item.nome}</Text>
                      <Text style={[s.rowDim, { width: norm(55), color: rc }]} numberOfLines={1}>{item.rarita}</Text>
                      <Text style={[s.rowDim, { width: norm(55), color: VERDE }]} numberOfLines={1}>{formatBonus(item)}</Text>
                      <Text style={[s.rowDim, { width: norm(42), color: affordable ? GOLD_LT : ROSSO }]}>{item.prezzo_oro}Ag</Text>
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
            <View style={s.emptyBox}>
              <Ionicons name="storefront-outline" size={norm(40)} color={DIM} />
              <Text style={s.emptyTxt}>Nessun NPC mercante in zona</Text>
              <Text style={[s.emptyTxt, { fontSize: norm(11) }]}>Spostati in una città per trovare commercianti</Text>
            </View>
          ) : (
            npcNegozi.map((npc) => (
              <TouchableOpacity key={npc.id} style={s.cardNpc} onPress={() => { setNpcSel(npc); setShowNegozio(true); }}>
                <Text style={s.cardNpcEmoji}>{npc.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardNpcNome}>{npc.nome.toUpperCase()}</Text>
                  <Text style={s.cardNpcRuolo}>{npc.ruolo}</Text>
                  <Text style={s.cardNpcOrario}>{npc.orario}</Text>
                </View>
                <Ionicons name="chevron-forward" size={norm(16)} color={GOLD} />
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

      {/* Modal dettaglio item */}
      <Modal visible={!!itemDettaglio} transparent animationType="fade" onRequestClose={() => setItemDettaglio(null)}>
        <View style={s.overlay}>
          <ScrollView contentContainerStyle={s.modalScroll} showsVerticalScrollIndicator={false}>
            <View style={s.modal}>
              {itemDettaglio && renderModalDettaglio(itemDettaglio)}
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Modal negozio NPC */}
      <Modal visible={showNegozio} transparent animationType="fade" onRequestClose={() => { setShowNegozio(false); setNpcSel(null); }}>
        <View style={s.overlay}>
          <ScrollView contentContainerStyle={s.modalScroll} showsVerticalScrollIndicator={false}>
            <View style={s.modal}>
              {renderModalNpc()}
            </View>
          </ScrollView>
        </View>
      </Modal>

    </View>
  );
}

// ── Componente label sezione con linea divisoria — identico a Home ──
function SectionLabel({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: norm(6), marginTop: norm(10), marginBottom: norm(6), width: "100%" }}>
      <Text style={{ color: GOLD, fontSize: norm(9), fontWeight: "800", letterSpacing: 1 }}>{label}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: BORDER }} />
    </View>
  );
}

const s = StyleSheet.create({

  // Contenitore radice
  container: { flex: 1, backgroundColor: BG },

  // Header senza pannello separato
  header:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: norm(16), paddingTop: norm(14), paddingBottom: norm(10) },
  headerTitle: { color: GOLD_LT, fontSize: norm(16), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: DIM2, fontSize: norm(10), marginTop: 1 },
  valutaCol:   { alignItems: "flex-end", gap: norm(3) },
  valutaTxt:   { color: GOLD_LT, fontSize: norm(11), fontWeight: "800" },

  // Tab principali — bordo inferiore attivo
  tabRow:       { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: BORDER2 },
  tabBtn:       { flex: 1, paddingVertical: norm(12), alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabBtnActive: { borderBottomColor: GOLD },
  tabTxt:       { color: DIM2, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },
  tabTxtActive: { color: GOLD_LT },

  // Griglia categorie
  catGrid:      { padding: norm(14), gap: norm(10), flexDirection: "row", flexWrap: "wrap" },
  catCard:      { width: "47%", backgroundColor: PANEL, borderRadius: norm(10), borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: norm(4) },
  catCardNome:  { color: TEXT, fontSize: norm(13), fontWeight: "800" },
  catCardCount: { color: DIM2, fontSize: norm(10) },

  // Back alla lista categorie
  backRow:   { flexDirection: "row", alignItems: "center", gap: norm(10), paddingHorizontal: norm(14), paddingVertical: norm(12), borderBottomWidth: 1, borderBottomColor: BORDER2 },
  backTxt:   { color: GOLD_LT, fontSize: norm(13), fontWeight: "800", flex: 1 },
  backCount: { color: DIM2, fontSize: norm(11) },

  // Intestazione tabella item
  tableHead:          { flexDirection: "row", alignItems: "center", paddingHorizontal: norm(12), paddingVertical: norm(8), borderBottomWidth: 1, borderBottomColor: BORDER2 },
  thTxt:              { color: DIM2, fontSize: norm(8), fontWeight: "800", letterSpacing: 0.5 },
  thActive:           { color: GOLD_LT },

  // Righe tabella item
  tableRow:  { flexDirection: "row", alignItems: "center", paddingHorizontal: norm(12), paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.03)", borderLeftWidth: 2, gap: norm(4) },
  rowEmoji:  { fontSize: norm(16), textAlign: "center" },
  rowNome:   { fontSize: norm(11), fontWeight: "700" },
  rowDim:    { fontSize: norm(9) },
  emptyBox:  { alignItems: "center", paddingVertical: norm(60), gap: norm(10) },
  emptyTxt:  { color: DIM2, fontSize: norm(13), fontWeight: "700" },

  // Tab NPC
  npcContent:    { padding: norm(14), gap: norm(10) },
  cardNpc:       { backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, padding: norm(14), flexDirection: "row", alignItems: "center", gap: norm(12) },
  cardNpcEmoji:  { fontSize: norm(30) },
  cardNpcNome:   { color: TEXT, fontSize: norm(13), fontWeight: "800" },
  cardNpcRuolo:  { color: GOLD, fontSize: norm(11) },
  cardNpcOrario: { color: DIM2, fontSize: norm(10) },

  // Premium WIP
  wip:      { flex: 1, alignItems: "center", justifyContent: "center", gap: norm(12), padding: norm(40) },
  wipEmoji: { fontSize: norm(48) },
  wipTitle: { color: GOLD_LT, fontSize: norm(20), fontWeight: "900", letterSpacing: 3 },
  wipSub:   { color: DIM2, fontSize: norm(13), textAlign: "center", lineHeight: norm(20) },

  // Modal
  overlay:     { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", justifyContent: "center", padding: norm(20) },
  modalScroll: { flexGrow: 1, justifyContent: "center" },
  modal:       { backgroundColor: PANEL, borderRadius: norm(16), borderWidth: 1, borderColor: BORDER, padding: norm(20), width: "100%", gap: norm(12), alignItems: "center" },

  // Avatar item nel modal
  modalAvatar: { width: norm(80), height: norm(80), borderRadius: norm(12), backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center", borderWidth: 2 },
  modalTitle:  { fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5, textAlign: "center" },
  modalSub:    { color: DIM2, fontSize: norm(11), textAlign: "center" },

  // Box stats nel modal
  modalStatsBox:  { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: norm(8), borderWidth: 1, borderColor: BORDER2, padding: norm(12), width: "100%", gap: norm(8) },
  modalStatRow:   { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  modalStatLabel: { color: DIM2, fontSize: norm(9), fontWeight: "800", letterSpacing: 1 },
  modalStatVal:   { color: TEXT, fontSize: norm(12), fontWeight: "600", flex: 1, textAlign: "right" },

  // Bottoni modal
  modalBtnRow:  { flexDirection: "row", gap: norm(10), width: "100%" },
  btnPrimario:  { flex: 1, backgroundColor: GOLD + "18", borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "55", paddingVertical: norm(12), alignItems: "center" },
  btnPrimarioTxt: { color: GOLD_LT, fontWeight: "900", fontSize: norm(12), letterSpacing: 0.5 },
  btnSecondario:  { flex: 1, backgroundColor: "rgba(255,255,255,0.03)", borderRadius: norm(8), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", paddingVertical: norm(12), alignItems: "center" },
  btnSecondarioTxt: { color: DIM2, fontWeight: "700", fontSize: norm(12) },
  btnDisabled:    { backgroundColor: "transparent", borderColor: "rgba(255,255,255,0.06)" },

  // Tabella stats comparativa
  statTable:          { backgroundColor: "rgba(0,0,0,0.4)", borderRadius: norm(6), overflow: "hidden", width: "100%", marginTop: norm(4) },
  statTableHead:      { flexDirection: "row", paddingHorizontal: norm(10), paddingVertical: norm(6), borderBottomWidth: 1, borderBottomColor: BORDER2 },
  statTableHeaderTxt: { color: DIM2, fontSize: norm(8), fontWeight: "900", letterSpacing: 0.5, width: norm(38), textAlign: "center" },
  statTableRow:       { flexDirection: "row", paddingHorizontal: norm(10), paddingVertical: norm(7), borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.03)" },
  statTableCell:      { fontSize: norm(11), fontWeight: "700", width: norm(38), textAlign: "center" },

  // Righe shop NPC nel modal
  shopRow:        { flexDirection: "row", alignItems: "center", paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: BORDER2, gap: norm(10), borderLeftWidth: 2, paddingLeft: norm(8) },
  shopEmoji:      { fontSize: norm(20), width: norm(28), textAlign: "center" },
  shopNome:       { fontSize: norm(12), fontWeight: "700" },
  shopEff:        { color: DIM2, fontSize: norm(10) },
  shopDx:         { alignItems: "flex-end", gap: norm(4) },
  shopPrezzo:     { fontSize: norm(11), fontWeight: "800" },
  btnShopCompra:  { backgroundColor: GOLD + "18", paddingHorizontal: norm(10), paddingVertical: norm(5), borderRadius: norm(6), borderWidth: 1, borderColor: GOLD + "55" },
  btnShopCompraTxt: { color: GOLD_LT, fontSize: norm(10), fontWeight: "800" },

  // Azioni NPC locanda
  npcAction:    { backgroundColor: GOLD + "0A", borderRadius: norm(8), borderWidth: 1, borderColor: BORDER, padding: norm(12), width: "100%" },
  npcActionTxt: { color: GOLD_LT, fontSize: norm(12), fontWeight: "700" },

  // Chiusura modal
  closeBtn:    { marginTop: norm(4), backgroundColor: "rgba(255,255,255,0.03)", paddingVertical: norm(12), borderRadius: norm(8), alignItems: "center", width: "100%", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)" },
  closeBtnTxt: { color: DIM2, fontSize: norm(11), fontWeight: "700", letterSpacing: 0.5 },
});