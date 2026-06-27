import React, { useState, useEffect, memo } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, PixelRatio, Alert, ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchRecipesFromFirestore, checkMateriali, puoCraftare,
  type Recipe,
} from "@/lib/data/crafting";
import { getItemById, ITEMS, fetchItemsFromFirestore } from "@/lib/data/items";
import type { ItemInventario } from "@/lib/data/items";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG      = "#050508";
const GOLD    = "#C9A84C";
const GOLD_LT = "#E8C97A";
const BORDER  = "rgba(201,168,76,0.18)";
const BORDER2 = "rgba(201,168,76,0.08)";
const TEXT    = "#EDE8DC";
const DIM     = "#4A4540";
const DIM2    = "#6B6560";
const PANEL   = "#0A0A0E";
const GREEN   = "#2ECC71";
const RED     = "#D63A3A";

type CatFilter = "Tutti" | "Arma" | "Armatura" | "Consumabile" | "Materiale";
const CATEGORIE: CatFilter[] = ["Tutti", "Arma", "Armatura", "Consumabile", "Materiale"];

// ─────────────────────────────────────────────────────────────
// Card ricetta
// ─────────────────────────────────────────────────────────────
const RecipeCard = memo(function RecipeCard({
  recipe, inventario, argento, livello, onCrafta,
}: {
  recipe: Recipe;
  inventario: ItemInventario[];
  argento: number;
  livello: number;
  onCrafta: () => void;
}) {
  const check    = checkMateriali(inventario, recipe);
  const canCraft = puoCraftare(inventario, recipe, argento);
  const locked   = livello < recipe.livello_min;

  return (
    <View style={[s.card, locked && s.cardLocked]}>
      {/* Header */}
      <View style={s.cardRow}>
        <Text style={s.resultEmoji}>{recipe.emoji_risultato}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[s.resultNome, locked && { color: DIM2 }]}>{recipe.nome_risultato}</Text>
          <Text style={s.resultDesc}>{recipe.descrizione}</Text>
        </View>
        {locked && (
          <View style={s.lockBadge}>
            <Ionicons name="lock-closed" size={norm(10)} color={DIM2} />
            <Text style={s.lockTxt}>Lv {recipe.livello_min}</Text>
          </View>
        )}
      </View>

      {/* Materiali richiesti */}
      <View style={s.materialiBox}>
        {check.map((m) => {
          const item = ITEMS.find(i => i.id === m.item_id);
          const nome = item?.nome ?? m.item_id;
          return (
            <View key={m.item_id} style={s.materiale}>
              <Ionicons
                name={m.ok ? "checkmark-circle" : "close-circle"}
                size={norm(12)}
                color={m.ok ? GREEN : RED}
              />
              <Text style={[s.materialeTxt, { color: m.ok ? TEXT : DIM2 }]}>
                {nome} {m.disponibili}/{m.richiesti}
              </Text>
            </View>
          );
        })}
        {recipe.costo_forge_argento > 0 && (
          <View style={s.materiale}>
            <Ionicons
              name={argento >= recipe.costo_forge_argento ? "checkmark-circle" : "close-circle"}
              size={norm(12)}
              color={argento >= recipe.costo_forge_argento ? GREEN : RED}
            />
            <Text style={[s.materialeTxt, { color: argento >= recipe.costo_forge_argento ? TEXT : DIM2 }]}>
              Costo forgia: {recipe.costo_forge_argento} Ag
            </Text>
          </View>
        )}
      </View>

      {/* Pulsante */}
      {!locked && (
        <TouchableOpacity
          style={[s.btnCrafta, !canCraft && s.btnCraftaDisabled]}
          onPress={onCrafta}
          disabled={!canCraft}
        >
          <Text style={[s.btnCraftaTxt, !canCraft && { color: DIM }]}>
            {canCraft ? `🔥 FORGIA${recipe.quantita_risultato > 1 ? ` x${recipe.quantita_risultato}` : ""}` : "MATERIALI MANCANTI"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

// ─────────────────────────────────────────────────────────────
// Schermata
// ─────────────────────────────────────────────────────────────
export default function Crafting() {
  const { personaggio, aggiornaStat } = useAuth();
  const [recipes, setRecipes]   = useState<Recipe[]>([]);
  const [loading, setLoading]   = useState(true);
  const [catFilt, setCatFilt]   = useState<CatFilter>("Tutti");

  useEffect(() => {
    Promise.all([fetchRecipesFromFirestore(), fetchItemsFromFirestore()])
      .then(([r]) => { setRecipes(r); setLoading(false); });
  }, []);

  if (!personaggio) return null;
  const pg  = personaggio;
  const inv = pg.inventario ?? [];

  const lista = catFilt === "Tutti" ? recipes : recipes.filter(r => r.categoria === catFilt);

  async function crafta(recipe: Recipe) {
    if (!puoCraftare(inv, recipe, pg.argento)) return;

    // Rimuovi materiali
    let nuovoInv: ItemInventario[] = [...inv];
    for (const mat of recipe.materiali) {
      const idx = nuovoInv.findIndex(i => i.id_item === mat.item_id);
      if (idx === -1) return;
      if (nuovoInv[idx].quantita <= mat.quantita) {
        nuovoInv.splice(idx, 1);
      } else {
        nuovoInv[idx] = { ...nuovoInv[idx], quantita: nuovoInv[idx].quantita - mat.quantita };
      }
    }

    // Aggiungi item risultato
    const idxRis = nuovoInv.findIndex(i => i.id_item === recipe.item_risultato);
    if (idxRis >= 0) {
      nuovoInv[idxRis] = { ...nuovoInv[idxRis], quantita: nuovoInv[idxRis].quantita + recipe.quantita_risultato };
    } else {
      nuovoInv.push({ id_item: recipe.item_risultato, quantita: recipe.quantita_risultato, assicurato: false });
    }

    await aggiornaStat({
      inventario: nuovoInv,
      argento: pg.argento - recipe.costo_forge_argento,
    });

    Alert.alert("✅ Forgiato!", `${recipe.emoji_risultato} ${recipe.nome_risultato} aggiunto all'inventario.`);
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>🔥 Forgia & Crafting</Text>
        <Text style={s.headerSub}>{recipes.length} ricette disponibili</Text>
      </View>

      {/* Filtri categoria */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterRow} contentContainerStyle={s.filterContent}>
        {CATEGORIE.map(c => (
          <TouchableOpacity
            key={c}
            style={[s.filterBtn, catFilt === c && s.filterBtnActive]}
            onPress={() => setCatFilt(c)}
          >
            <Text style={[s.filterTxt, catFilt === c && s.filterTxtActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={s.loadBox}>
          <ActivityIndicator size="small" color={GOLD} />
          <Text style={s.loadTxt}>Caricamento ricette...</Text>
        </View>
      ) : lista.length === 0 ? (
        <View style={s.emptyBox}>
          <Ionicons name="construct-outline" size={norm(48)} color={DIM} />
          <Text style={s.emptyTxt}>Nessuna ricetta disponibile</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.lista} showsVerticalScrollIndicator={false}>
          {lista.map(r => (
            <RecipeCard
              key={r.id}
              recipe={r}
              inventario={inv}
              argento={pg.argento}
              livello={pg.livello}
              onCrafta={() => crafta(r)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  header:      { paddingHorizontal: norm(16), paddingTop: norm(14), paddingBottom: norm(10) },
  headerTitle: { color: GOLD_LT, fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: DIM2, fontSize: norm(11), marginTop: norm(2) },
  filterRow:   { maxHeight: norm(42) },
  filterContent:{ paddingHorizontal: norm(12), gap: norm(6), flexDirection: "row", alignItems: "center" },
  filterBtn:   { paddingHorizontal: norm(12), paddingVertical: norm(6), borderRadius: norm(20), borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
  filterBtnActive:{ borderColor: GOLD, backgroundColor: GOLD + "18" },
  filterTxt:   { color: DIM2, fontSize: norm(10), fontWeight: "700" },
  filterTxtActive: { color: GOLD_LT },
  lista:       { paddingHorizontal: norm(12), paddingTop: norm(10), paddingBottom: norm(40), gap: norm(10) },
  loadBox:     { flex: 1, alignItems: "center", justifyContent: "center", gap: norm(10) },
  loadTxt:     { color: DIM2, fontSize: norm(12) },
  emptyBox:    { flex: 1, alignItems: "center", justifyContent: "center", gap: norm(10) },
  emptyTxt:    { color: DIM2, fontSize: norm(13), fontWeight: "700" },

  card:        { backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: norm(10) },
  cardLocked:  { opacity: 0.4 },
  cardRow:     { flexDirection: "row", alignItems: "flex-start", gap: norm(10) },
  resultEmoji: { fontSize: norm(28), lineHeight: norm(32) },
  resultNome:  { color: TEXT, fontSize: norm(14), fontWeight: "800" },
  resultDesc:  { color: DIM2, fontSize: norm(11), marginTop: norm(2) },
  lockBadge:   { flexDirection: "row", alignItems: "center", gap: norm(3) },
  lockTxt:     { color: DIM2, fontSize: norm(10) },

  materialiBox:{ gap: norm(4) },
  materiale:   { flexDirection: "row", alignItems: "center", gap: norm(6) },
  materialeTxt:{ fontSize: norm(11) },

  btnCrafta:          { backgroundColor: GOLD + "18", paddingVertical: norm(10), borderRadius: norm(10), borderWidth: 1, borderColor: GOLD + "55", alignItems: "center" },
  btnCraftaDisabled:  { backgroundColor: "transparent", borderColor: "rgba(255,255,255,0.06)" },
  btnCraftaTxt:       { color: GOLD_LT, fontSize: norm(12), fontWeight: "900", letterSpacing: 0.5 },
});