import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Dimensions, PixelRatio,
} from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import { ITEMS, RARITA_COLOR } from "@/lib/data/items";
import type { Item, ItemInventario } from "@/lib/data/items";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG    = "#0A0A0A";
const PANEL = "#111111";
const GOLD  = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT  = "#F5F5F5";
const DIM   = "#666";
const ROSSO = "#E74C3C";
const VERDE = "#27AE60";

type Categoria = "Tutti" | "Consumabili" | "Armature" | "Accessori";
const CATEGORIE: Categoria[] = ["Tutti", "Consumabili", "Armature", "Accessori"];

const CAT_MAP: Record<Categoria, string[]> = {
  Tutti: [],
  Consumabili: ["Cibo", "Pozione"],
  Armature: ["Armatura_Testa", "Armatura_Torso", "Armatura_Piedi", "Arma_1H", "Arma_2H"],
  Accessori: ["Accessorio_Anello", "Accessorio_Collana"],
};

export default function Store() {
  const { personaggio, aggiornaStat } = useAuth();
  const [cat, setCat] = useState<Categoria>("Tutti");
  const [acquistando, setAcquistando] = useState<string | null>(null);

  if (!personaggio) {
    return <View style={s.centered}><Text style={s.vuoto}>Nessun personaggio trovato.</Text></View>;
  }

  const p = personaggio;

  const itemsFiltrati = cat === "Tutti"
    ? ITEMS
    : ITEMS.filter((i) => CAT_MAP[cat].includes(i.categoria));

  async function compra(item: Item) {
    if (p.oro < item.prezzo_oro) {
      Alert.alert("Oro insufficiente", `Servono ${item.prezzo_oro} oro. Hai solo ${p.oro} oro.`);
      return;
    }
    setAcquistando(item.id);
    try {
      const newInv = [...p.inventario];
      const idxEsistente = newInv.findIndex((s) => s.id_item === item.id);
      if (idxEsistente >= 0) {
        newInv[idxEsistente] = { ...newInv[idxEsistente], quantita: newInv[idxEsistente].quantita + 1 };
      } else {
        const nuovoSlot: ItemInventario = { id_item: item.id, quantita: 1, assicurato: false };
        newInv.push(nuovoSlot);
      }
      await aggiornaStat({ oro: p.oro - item.prezzo_oro, inventario: newInv });
      Alert.alert("Acquistato!", `${item.emoji} ${item.nome} aggiunto alla borsa. -${item.prezzo_oro} 🪙`);
    } catch (e: unknown) {
      Alert.alert("Errore", e instanceof Error ? e.message : "Impossibile acquistare.");
    } finally {
      setAcquistando(null);
    }
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>🛒 Negozio</Text>
        <View style={s.oroBox}>
          <Text style={s.oroTxt}>🪙 {p.oro}</Text>
        </View>
      </View>

      {/* Filtri categoria */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filtriScroll} contentContainerStyle={s.filtri}>
        {CATEGORIE.map((c) => (
          <TouchableOpacity
            key={c}
            style={[s.filtroBtn, cat === c && s.filtroBtnActive]}
            onPress={() => setCat(c)}
          >
            <Text style={[s.filtroTxt, cat === c && s.filtroTxtActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>
        {itemsFiltrati.map((item) => {
          const raritaColor = RARITA_COLOR[item.rarita];
          const nonAffordable = p.oro < item.prezzo_oro;
          const loading = acquistando === item.id;
          return (
            <View key={item.id} style={[s.card, { borderColor: raritaColor }]}>
              <Text style={s.cardEmoji}>{item.emoji}</Text>
              <View style={[s.raritaBadge, { backgroundColor: raritaColor + "20" }]}>
                <Text style={[s.raritaTxt, { color: raritaColor }]}>{item.rarita}</Text>
              </View>
              <Text style={s.cardNome}>{item.nome}</Text>
              <Text style={s.cardEff}>{item.effetto}</Text>
              <Text style={s.cardCateg}>{item.categoria.replace("_", " ")}</Text>
              <View style={s.cardFooter}>
                <Text style={[s.prezzo, nonAffordable && s.prezzoInsuff]}>
                  🪙 {item.prezzo_oro}
                </Text>
                <TouchableOpacity
                  style={[s.btnCompra, nonAffordable && s.btnCompraDis]}
                  onPress={() => compra(item)}
                  disabled={loading || nonAffordable}
                >
                  <Text style={[s.btnCompraTxt, nonAffordable && { color: DIM }]}>
                    {loading ? "..." : nonAffordable ? "💸 Insuff." : "Compra"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:      { flex: 1, backgroundColor: BG },
  centered:       { flex: 1, backgroundColor: BG, alignItems: "center", justifyContent: "center" },
  vuoto:          { color: DIM, fontSize: norm(14) },
  header:         { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(14), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  headerTitle:    { color: GOLD, fontSize: norm(16), fontWeight: "700" },
  oroBox:         { backgroundColor: GOLD + "15", paddingHorizontal: norm(10), paddingVertical: norm(5), borderRadius: 8, borderWidth: 1, borderColor: GOLD + "40" },
  oroTxt:         { color: GOLD, fontWeight: "700", fontSize: norm(13) },
  filtriScroll:   { flexGrow: 0 },
  filtri:         { paddingHorizontal: norm(12), paddingVertical: norm(10), gap: norm(8), flexDirection: "row" },
  filtroBtn:      { paddingHorizontal: norm(12), paddingVertical: norm(6), borderRadius: 16, backgroundColor: PANEL, borderWidth: 1, borderColor: "#222" },
  filtroBtnActive:{ backgroundColor: GOLD + "20", borderColor: GOLD },
  filtroTxt:      { color: DIM, fontSize: norm(12), fontWeight: "600" },
  filtroTxtActive:{ color: GOLD },
  grid:           { padding: norm(12), flexDirection: "row", flexWrap: "wrap", gap: norm(10), paddingBottom: norm(100) },
  card:           { width: "47%", backgroundColor: PANEL, borderRadius: 10, borderWidth: 1.5, padding: norm(12), gap: norm(6) },
  cardEmoji:      { fontSize: norm(28) },
  raritaBadge:    { alignSelf: "flex-start", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  raritaTxt:      { fontSize: norm(9), fontWeight: "700" },
  cardNome:       { color: TEXT, fontSize: norm(12), fontWeight: "700" },
  cardEff:        { color: "#aaa", fontSize: norm(10) },
  cardCateg:      { color: DIM, fontSize: norm(9) },
  cardFooter:     { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  prezzo:         { color: GOLD, fontWeight: "700", fontSize: norm(13) },
  prezzoInsuff:   { color: ROSSO },
  btnCompra:      { backgroundColor: GOLD, paddingHorizontal: norm(10), paddingVertical: norm(6), borderRadius: 6 },
  btnCompraDis:   { backgroundColor: "#222" },
  btnCompraTxt:   { color: "#000", fontWeight: "800", fontSize: norm(11) },
});
