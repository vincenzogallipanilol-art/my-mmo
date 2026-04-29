import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Dimensions, PixelRatio,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR } from "@/lib/data/items";
import type { Item, ItemInventario } from "@/lib/data/items";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG     = "#0A0A0A";
const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const DIAM   = "#00BFFF";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#666";
const ROSSO  = "#E74C3C";

type Categoria = "Tutti" | "Consumabili" | "Armature" | "Accessori" | "Premium";
const CATEGORIE: Categoria[] = ["Tutti", "Consumabili", "Armature", "Accessori", "Premium"];

const CAT_MAP: Record<Categoria, string[]> = {
  Tutti:       [],
  Consumabili: ["Cibo", "Pozione"],
  Armature:    ["Armatura_Testa", "Armatura_Torso", "Armatura_Piedi", "Arma_1H", "Arma_2H"],
  Accessori:   ["Accessorio_Anello", "Accessorio_Collana"],
  Premium:     [],
};

type ItemPremium = { id: string; nome: string; emoji: string; effetto: string; prezzo_diamanti: number };
const PREMIUM_ITEMS: ItemPremium[] = [
  { id: "prem_01", nome: "Elisir dell'Immortale", emoji: "✨", effetto: "HP e Vigore al 100% istantaneamente", prezzo_diamanti: 10 },
  { id: "prem_02", nome: "Runa del Destino",      emoji: "🔮", effetto: "+5 EXP bonus per ogni passo per 24h",  prezzo_diamanti: 25 },
  { id: "prem_03", nome: "Borsa Dimensionale",    emoji: "🎒", effetto: "+10 slot inventario permanenti",        prezzo_diamanti: 50 },
];

export default function Store() {
  const { personaggio, aggiornaStat } = useAuth();
  const [cat, setCat] = useState<Categoria>("Tutti");
  const [acquistando, setAcquistando] = useState<string | null>(null);

  if (!personaggio) return null;
  const p = personaggio;

  const itemsFiltrati = cat === "Tutti"
    ? ITEMS
    : cat === "Premium" ? [] : ITEMS.filter((i) => CAT_MAP[cat].includes(i.categoria));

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

  return (
    <View style={s.container}>
      {/* Header Valute */}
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

      {/* Filtri Coerenti */}
      <View style={s.filterWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filtri}>
          {CATEGORIE.map((c) => (
            <TouchableOpacity
              key={c}
              style={[s.filtroBtn, cat === c && s.filtroBtnActive, c === "Premium" && s.filtroPremium]}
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
        {cat === "Premium" ? (
          PREMIUM_ITEMS.map((item) => (
            <View key={item.id} style={s.cardPremium}>
              <View style={s.premIconBox}><Text style={{fontSize: norm(24)}}>{item.emoji}</Text></View>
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
});