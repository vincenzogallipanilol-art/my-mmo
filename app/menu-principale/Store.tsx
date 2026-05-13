import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Dimensions, PixelRatio, Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR } from "@/lib/data/items";
import type { Item, ItemInventario } from "@/lib/data/items";
import { getNpcByLuogo } from "@/lib/data/luoghi";
import type { NpcRecord } from "@/lib/data/luoghi";

const { width: W } = Dimensions.get("window");
// Normalizza le dimensioni in base alla larghezza schermo
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG     = "#0A0A0A";
const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const DIAM   = "#00BFFF";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#666";
const ROSSO  = "#E74C3C";

// Categorie filtro disponibili nel negozio
type Categoria = "Tutti" | "Consumabili" | "Armature" | "Accessori" | "NPC" | "Premium";
const CATEGORIE: Categoria[] = ["Tutti", "Consumabili", "Armature", "Accessori", "NPC", "Premium"];

  // Mappa categorie item per filtro aggiornata
  const CAT_MAP: Record<Categoria, string[]> = {
    Tutti:       [],
    Consumabili: ["Cibo", "Pozione"],
    Armature:    ["Armatura_Testa", "Armatura_Torso", "Armatura_Piedi", "Arma", "Armatura_Guanti", "Armatura_Gambali"],
    Accessori:   ["Accessorio_Anello", "Accessorio_Collana"],
    NPC:         [],
    Premium:     [],
  };

// Tipo per gli item premium acquistabili con diamanti
type ItemPremium = { id: string; nome: string; emoji: string; effetto: string; prezzo_diamanti: number };

// Lista item premium disponibili
const PREMIUM_ITEMS: ItemPremium[] = [
  { id: "prem_01", nome: "Elisir dell'Immortale", emoji: "✨", effetto: "HP e Vigore al 100% istantaneamente", prezzo_diamanti: 10 },
  { id: "prem_02", nome: "Runa del Destino",      emoji: "🔮", effetto: "+5 EXP bonus per ogni passo per 24h",  prezzo_diamanti: 25 },
  { id: "prem_03", nome: "Borsa Dimensionale",    emoji: "🎒", effetto: "+10 slot inventario permanenti",        prezzo_diamanti: 50 },
];

export default function Store() {
  const { personaggio, aggiornaStat } = useAuth();
  const [cat, setCat]                   = useState<Categoria>("Tutti");
  const [acquistando, setAcquistando]   = useState<string | null>(null);

  // Stato per il modal del negozio NPC selezionato
  const [npcSel, setNpcSel]             = useState<NpcRecord | null>(null);
  const [showNegozio, setShowNegozio]   = useState(false);

  if (!personaggio) return null;
  const p = personaggio;

  // Recupera gli NPC negozio presenti nella zona attuale del personaggio
  const npcPresenti = getNpcByLuogo(p.loc_attuale ?? "Loc_0002");
  const npcNegozi   = npcPresenti.filter((n) => n.tipo === "Negozio");

  // Filtra gli item dello store in base alla categoria selezionata
  const itemsFiltrati = cat === "Tutti"
    ? ITEMS
    : (cat === "Premium" || cat === "NPC") ? [] : ITEMS.filter((i) => CAT_MAP[cat].includes(i.categoria));

  // Items mostrati nel bancone dell'NPC: consumabili per barnaby, equipaggiamento per gli altri
  const itemsNegozio = npcSel?.id === "npc_barnaby"
    ? ITEMS.filter((i) => i && i.consumabile).slice(0, 4)
    : ITEMS.filter((i) => i && !i.consumabile).slice(0, 6);

  // Aggiunge un item all'inventario o incrementa la quantità se già presente
  function addItemInv(itemId: string) {
    const inv = [...p.inventario];
    const idx = inv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0) inv[idx] = { ...inv[idx], quantita: inv[idx].quantita + 1 };
    else inv.push({ id_item: itemId, quantita: 1, assicurato: false });
    return inv;
  }

  // Acquista un item dallo store principale con argento
  async function compra(item: Item) {
    if (p.argento < item.prezzo_oro) {
      Alert.alert("Argento insufficiente", `Ti mancano ${item.prezzo_oro - p.argento} Ag.`);
      return;
    }
    setAcquistando(item.id);
    try {
      const newInv = [...p.inventario];
      const idx = newInv.findIndex((s) => s.id_item === item.id);
      if (idx >= 0) newInv[idx] = { ...newInv[idx], quantita: newInv[idx].quantita + 1 };
      else newInv.push({ id_item: item.id, quantita: 1, assicurato: false });
      await aggiornaStat({ argento: p.argento - item.prezzo_oro, inventario: newInv });
    } catch (e) {
      Alert.alert("Errore", "Transazione fallita.");
    } finally { setAcquistando(null); }
  }

  // Acquista un item premium con diamanti
  async function compraPremium(item: ItemPremium) {
    if (p.diamanti < item.prezzo_diamanti) {
      Alert.alert("Diamanti insufficienti", "Acquista diamanti nel menu ricarica.");
      return;
    }
    setAcquistando(item.id);
    try {
      const updates: any = { diamanti: p.diamanti - item.prezzo_diamanti };
      if (item.id === "prem_01") { updates.hp = p.hp_max; updates.vigore = p.vigore_max; }
      await aggiornaStat(updates);
    } catch (e) {
      Alert.alert("Errore", "Impossibile completare l'acquisto premium.");
    } finally { setAcquistando(null); }
  }

  // Acquista un item dal bancone di un NPC negozio
  async function compraItemNpc(id: string, prezzo: number) {
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    await aggiornaStat({ argento: p.argento - prezzo, inventario: addItemInv(id) });
    Alert.alert("Acquistato!", "Item aggiunto alla borsa.");
  }

  // Riposa nell'osteria per recuperare il vigore al massimo
  async function riposa() {
    if (p.argento < 10) { Alert.alert("Argento insufficiente", "Servono 10 Ag."); return; }
    await aggiornaStat({ vigore: p.vigore_max, argento: p.argento - 10 });
    Alert.alert("Riposato!", "Vigore al 100%. -10 Ag.");
    setShowNegozio(false);
  }

  // Mangia per ripristinare la sazietà e recuperare HP
  async function mangia() {
    await aggiornaStat({ contatore_fame: 259200, ultima_fame_update: Date.now(), hp: Math.min(p.hp + Math.floor(p.hp_max * 0.1), p.hp_max) });
    Alert.alert("Pasto", "Sazietà ripristinata! HP +10%.");
    setShowNegozio(false);
  }

  return (
    <View style={s.container}>

      {/* Header con valute disponibili */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>🛒 Negozio</Text>
          <Text style={s.headerSub}>Equipaggiamento e Risorse</Text>
        </View>
        <View style={s.valutaBox}>
          <View style={s.valutaItem}>
             <Text style={s.valutaTxt}>{p.argento} Ag</Text>
          </View>
          <View style={[s.valutaItem, { borderColor: DIAM + "40" }]}>
             <Text style={[s.valutaTxt, { color: DIAM }]}>{p.diamanti} 💎</Text>
          </View>
        </View>
      </View>

      {/* Filtri categoria con scroll orizzontale */}
      <View style={s.filterWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filtri}>
          {CATEGORIE.map((c) => (
            <TouchableOpacity
              key={c}
              style={[s.filtroBtn, cat === c && s.filtroBtnActive, c === "Premium" && s.filtroPremium, c === "NPC" && s.filtroNpc]}
              onPress={() => setCat(c)}
            >
              <Text style={[s.filtroTxt, cat === c && s.filtroTxtActive]}>
                {c.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>

        {/* Tab NPC: mostra i negozi presenti nella zona attuale */}
        {cat === "NPC" ? (
          npcNegozi.length === 0 ? (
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
                <Ionicons name="chevron-forward" size={norm(16)} color={GOLD} />
              </TouchableOpacity>
            ))
          )

        // Tab Premium: item acquistabili con diamanti
        ) : cat === "Premium" ? (
          PREMIUM_ITEMS.map((item) => (
            <View key={item.id} style={s.cardPremium}>
              <View style={s.premIconBox}><Text style={{ fontSize: norm(24) }}>{item.emoji}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.premNome}>{item.nome.toUpperCase()}</Text>
                <Text style={s.premEff}>{item.effetto}</Text>
                <View style={s.premPriceRow}>
                  <Text style={s.premPriceTxt}>{item.prezzo_diamanti} DIAMANTI</Text>
                  <TouchableOpacity
                    style={s.btnCompraPrem}
                    onPress={() => compraPremium(item)}
                    disabled={acquistando === item.id}
                  >
                    <Text style={s.btnCompraTxt}>ACQUISTA</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))

        // Tab generali: griglia item con filtro categoria
        ) : (
          itemsFiltrati.map((item) => {
            const raritaColor = RARITA_COLOR[item.rarita];
            const affordable = p.argento >= item.prezzo_oro;
            return (
              <View key={item.id} style={[s.card, { borderColor: raritaColor }]}>
                <View style={s.cardHeader}>
                  <Text style={s.cardEmoji}>{item.emoji}</Text>
                  <View style={[s.raritaDot, { backgroundColor: raritaColor }]} />
                </View>
                <Text style={s.cardNome} numberOfLines={1}>{item.nome.toUpperCase()}</Text>
                <Text style={s.cardCateg}>{item.categoria.replace("_", " ")}</Text>
                <View style={s.priceBox}>
                  <Text style={[s.prezzoTxt, !affordable && { color: ROSSO }]}>{item.prezzo_oro} Ag</Text>
                </View>
                <TouchableOpacity
                  style={[s.btnCompra, !affordable && s.btnDisabled]}
                  onPress={() => compra(item)}
                  disabled={acquistando === item.id || !affordable}
                >
                  <Text style={[s.btnCompraTxt, !affordable && { color: DIM }]}>
                    {acquistando === item.id ? "..." : "COMPRA"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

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
                {/* Intestazione NPC con emoji e nome */}
                <Text style={s.modalTitle}>{npcSel.emoji} {npcSel.nome}</Text>
                <Text style={s.modalBody}>{npcSel.dialogo}</Text>

                {/* Bancone acquisti per NPC non barnaby */}
                {npcSel.id !== "npc_barnaby" && (
                  <>
                    <Text style={s.sectionLabel}>🛒 BANCONE</Text>
                    <ScrollView style={{ maxHeight: norm(260) }}>
                      {itemsNegozio.map((item) => (
                        <View key={item.id} style={s.shopRow}>
                          <Text style={s.shopEmoji}>{item.emoji}</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={s.shopNome}>{item.nome}</Text>
                            <Text style={s.shopEff}>{item.effetto}</Text>
                          </View>
                          <View style={s.shopDx}>
                            <Text style={s.shopPrezzo}>🪙 {item.prezzo_oro} Ag</Text>
                            <TouchableOpacity style={s.btnShopCompra} onPress={() => compraItemNpc(item.id, item.prezzo_oro)}>
                              <Text style={s.btnShopCompraTxt}>Compra</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </ScrollView>
                  </>
                )}

                {/* Azioni speciali per l'oste barnaby: riposo e cibo */}
                {npcSel.id === "npc_barnaby" && (
                  <>
                    <Text style={s.sectionLabel}>🏠 SERVIZI</Text>
                    <TouchableOpacity style={s.npcAction} onPress={riposa}>
                      <Text style={s.npcActionTxt}>🛏️ Riposa — Vigore 100% — 10 Ag</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.npcAction} onPress={mangia}>
                      <Text style={s.npcActionTxt}>🍞 Mangia — Sazietà piena</Text>
                    </TouchableOpacity>
                  </>
                )}
              </>
            )}
            {/* Pulsante chiusura modal */}
            <TouchableOpacity style={s.closeBtn} onPress={() => { setShowNegozio(false); setNpcSel(null); }}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: BG },
  header:        { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(16), backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: BORDER },
  headerTitle:   { color: GOLD, fontSize: norm(16), fontWeight: "900", letterSpacing: 1 },
  headerSub:     { color: DIM, fontSize: norm(10), fontWeight: "700", marginTop: 2 },

  valutaBox:     { flexDirection: "row", gap: 8 },
  valutaItem:    { backgroundColor: "#000", paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: 6, borderWidth: 1, borderColor: GOLD + "40" },
  valutaTxt:     { color: GOLD, fontWeight: "800", fontSize: norm(11) },

  filterWrapper: { backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  filtri:        { padding: norm(12), gap: norm(8) },
  filtroBtn:     { paddingHorizontal: norm(14), paddingVertical: norm(8), borderRadius: 4, backgroundColor: "#000", borderWidth: 1, borderColor: "#222" },
  filtroBtnActive: { borderColor: GOLD, backgroundColor: GOLD + "10" },
  filtroPremium: { borderColor: DIAM + "40" },
  filtroNpc:     { borderColor: "#4A4A1A" },
  filtroTxt:     { color: DIM, fontSize: norm(10), fontWeight: "800", letterSpacing: 0.5 },
  filtroTxtActive: { color: GOLD },

  grid:          { padding: norm(16), flexDirection: "row", flexWrap: "wrap", gap: norm(12), paddingBottom: norm(100) },

  card:          { width: "48.2%", backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, padding: norm(12), gap: norm(4) },
  cardHeader:    { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardEmoji:     { fontSize: norm(24) },
  raritaDot:     { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  cardNome:      { color: TEXT, fontSize: norm(11), fontWeight: "900", marginTop: 4 },
  cardCateg:     { color: DIM, fontSize: norm(9), fontWeight: "700" },

  priceBox:      { marginTop: norm(8), marginBottom: norm(4) },
  prezzoTxt:     { color: GOLD, fontWeight: "800", fontSize: norm(12) },

  btnCompra:     { backgroundColor: "#000", borderWidth: 1, borderColor: GOLD, paddingVertical: norm(8), borderRadius: 6, alignItems: "center" },
  btnDisabled:   { borderColor: "#222" },
  btnCompraTxt:  { color: GOLD, fontWeight: "900", fontSize: norm(10), letterSpacing: 0.5 },

  cardPremium:   { width: "100%", backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: DIAM + "40", padding: norm(16), flexDirection: "row", gap: norm(16), marginBottom: norm(4) },
  premIconBox:   { width: norm(50), height: norm(50), backgroundColor: "#000", borderRadius: 8, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: DIAM + "20" },
  premNome:      { color: TEXT, fontSize: norm(13), fontWeight: "900", letterSpacing: 0.5 },
  premEff:       { color: "#aaa", fontSize: norm(11), marginTop: 2, lineHeight: norm(16) },
  premPriceRow:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: norm(12) },
  premPriceTxt:  { color: DIAM, fontWeight: "900", fontSize: norm(10) },
  btnCompraPrem: { backgroundColor: DIAM + "10", borderWidth: 1, borderColor: DIAM, paddingHorizontal: norm(12), paddingVertical: norm(6), borderRadius: 4 },

  // Card NPC negozio in zona
  cardNpc:       { width: "100%", backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: norm(16), flexDirection: "row", alignItems: "center", gap: norm(14), marginBottom: norm(4) },
  cardNpcEmoji:  { fontSize: norm(28) },
  cardNpcNome:   { color: GOLD, fontSize: norm(13), fontWeight: "900", letterSpacing: 0.5 },
  cardNpcRuolo:  { color: DIM, fontSize: norm(10), fontWeight: "700", marginTop: 2 },
  cardNpcOrario: { color: "#3A3A3A", fontSize: norm(9), marginTop: 1 },

  // Stato vuoto tab NPC
  emptyNpc:      { width: "100%", alignItems: "center", paddingVertical: norm(60), gap: norm(10) },
  emptyNpcTxt:   { color: DIM, fontSize: norm(13), fontWeight: "700" },
  emptyNpcSub:   { color: "#2A2A2A", fontSize: norm(10), textAlign: "center" },

  // Modal negozio NPC
  overlay:       { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", alignItems: "center", padding: norm(20) },
  modal:         { backgroundColor: "#111", borderRadius: 15, borderWidth: 1, borderColor: BORDER, padding: norm(20), width: "100%", maxHeight: "85%" },
  modalTitle:    { color: GOLD, fontSize: norm(18), fontWeight: "bold", marginBottom: norm(6), textAlign: "center" },
  modalBody:     { color: TEXT, fontSize: norm(13), textAlign: "center", marginBottom: norm(10), lineHeight: 20, fontStyle: "italic" },
  sectionLabel:  { color: "#999", fontSize: norm(11), fontWeight: "700", letterSpacing: 1, marginTop: norm(12), marginBottom: norm(6) },

  shopRow:       { flexDirection: "row", alignItems: "center", paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#1A1A1A", gap: norm(8) },
  shopEmoji:     { fontSize: norm(20) },
  shopNome:      { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  shopEff:       { color: DIM, fontSize: norm(10), marginTop: 2 },
  shopDx:        { alignItems: "flex-end", gap: norm(4) },
  shopPrezzo:    { color: GOLD, fontSize: norm(11), fontWeight: "700" },
  btnShopCompra: { backgroundColor: GOLD, borderRadius: 6, paddingHorizontal: norm(10), paddingVertical: norm(5) },
  btnShopCompraTxt: { color: "#000", fontWeight: "800", fontSize: norm(11) },

  npcAction:     { backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", padding: norm(12), alignItems: "center", marginTop: norm(8) },
  npcActionTxt:  { color: GOLD, fontSize: norm(13), fontWeight: "700" },

  closeBtn:      { marginTop: norm(16), backgroundColor: "#222", padding: norm(12), borderRadius: 8, alignItems: "center" },
  closeBtnTxt:   { color: TEXT, fontWeight: "600" },
});