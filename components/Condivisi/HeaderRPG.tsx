import React, { useState } from "react";
import {
  View, Text, StyleSheet, Dimensions, PixelRatio, Platform,
  TouchableOpacity, Modal, Alert, ScrollView, ActivityIndicator, FlatList
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { eliminaPersonaggio } from "@/lib/firestore";
import { db } from "@/lib/firebase";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { RARITA_COLOR, Item } from "@/lib/data/items";
import { calcolaExpPerc, calcolaExpMax } from "@/components/Condivisi/Formulario";

const { width: W, height: H } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD       = "#E6A15C";
const GOLD_LIGHT = "#FFE3B3";
const BG         = "#0D0D11";
const PANEL_BG   = "#14141C";
const ROSSO      = "#FF4D4D";
const PLAT       = "#E0E0E6";
const BORDER     = "rgba(230,161,92,0.2)";
const DIM        = "#62627A";

export default function HeaderRPG() {
  const { personaggio: p, signOut, setSlotAttivo } = useAuth();

  const [showSettings, setShowSettings] = useState(false);
  const [showElimina,  setShowElimina]  = useState(false);
  const [showInfoPG,   setShowInfoPG]   = useState(false);
  const [eliminando,   setEliminando]   = useState(false);
  const [showStats,    setShowStats]    = useState(false);
  const [showDB,       setShowDB]       = useState(false);
  const [globalStats,  setGlobalStats]  = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [selectedCat,  setSelectedCat]  = useState<string | null>(null);
  const [dbItems,      setDbItems]      = useState<Item[]>([]);
  const [loadingDB,    setLoadingDB]    = useState(false);

  if (!p) return null;

  // Recupera le statistiche globali del server da Firestore
  const fetchGlobalStats = async () => {
    setShowSettings(false);
    setShowStats(true);
    setLoadingStats(true);
    try {
      const d = await getDoc(doc(db, "global_stats", "counters"));
      if (d.exists()) setGlobalStats(d.data());
    } catch (e) { console.error(e); }
    setLoadingStats(false);
  };

  // Chiude il modal statistiche e resetta i dati
  const chiudiStats = () => {
    setShowStats(false);
    setGlobalStats(null);
  };

  // Chiude il modal database oggetti e resetta la categoria selezionata
  const chiudiDB = () => {
    setShowDB(false);
    setSelectedCat(null);
    setDbItems([]);
  };

  // Componente blocco statistico con label, valore e sottotitolo opzionale
  const StatBlock = ({ label, value, sub }: { label: string; value: any; sub?: string }) => (
    <View style={ss.statBlock}>
      <Text style={ss.statValue}>{value || 0}</Text>
      <Text style={ss.statLabel}>{label}</Text>
      {sub && <Text style={ss.statSub}>{sub}</Text>}
    </View>
  );

  const categories = ["ARMA", "ELMO", "CORAZZA", "GUANTI", "GAMBALI", "STIVALI", "ANELLO", "COLLANA", "CONSUMABILE"];

  // Carica gli item di una categoria dall'enciclopedia Firestore
  const fetchItemsByCat = async (cat: string) => {
    setSelectedCat(cat);
    setLoadingDB(true);
    try {
      const q = query(collection(db, "Items"), where("Categoria_item", "==", cat));
      const snap = await getDocs(q);
      const items: any[] = [];
      snap.forEach(d => items.push({ id: d.id, ...d.data() }));
      setDbItems(items);
    } catch (e) { console.error(e); }
    setLoadingDB(false);
  };

  const livelloAttuale = p.livello || 1;

  // Calcola la percentuale EXP usando Formulario — coerente con checkLevelUp
  const expMax = (p.expMax ?? 0) > 0 ? p.expMax! : calcolaExpMax(livelloAttuale);
  const expPerc = calcolaExpPerc(p.exp, livelloAttuale, expMax);

  // Restituisce l'emoji avatar in base alla razza del personaggio
  const getAvatarEmoji = () => {
    switch (p.razza) {
      case "Elfo":      return "🧝";
      case "Nano":      return "⛏️";
      case "Orco":      return "👹";
      case "Non Morto": return "💀";
      default:          return "⚔️";
    }
  };

  // Elimina definitivamente il personaggio da Firestore e torna alla selezione
  const confermaElimina = async () => {
    if (!p.id) return;
    setEliminando(true);
    try {
      await eliminaPersonaggio(p.uid, p.id);
      setShowElimina(false);
      setSlotAttivo(null);
      router.replace("/SelezionePersonaggio");
    } catch {
      Alert.alert("Errore", "Impossibile eliminare.");
    } finally { setEliminando(false); }
  };

  return (
    <View style={s.safeArea}>

      {/* RIGA SUPERIORE: pulsanti impostazioni e profilo */}
      <View style={s.topControlsRow}>
        {/* SINISTRA: Impostazioni */}
        <TouchableOpacity
          style={s.stripLeft}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          onPress={() => setShowSettings(true)}
        >
          <View style={s.iconCircle}>
            <Ionicons name="options-outline" size={norm(18)} color={GOLD} />
          </View>
        </TouchableOpacity>

        {/* DESTRA: Nome e avatar personaggio */}
        <TouchableOpacity style={s.stripRight} onPress={() => setShowInfoPG(true)} activeOpacity={0.8}>
          <View style={s.avatarContainer}>
            <Text style={s.charName} numberOfLines={1}>{p.nome ?? "Eroe"}</Text>
            <View style={s.avatarCircle}>
              <Text style={s.avatarEmoji}>{getAvatarEmoji()}</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* RIGA INFERIORE: barra EXP orizzontale — usa calcolaExpPerc da Formulario */}
      <View style={s.bottomProgressRow}>
        <View style={s.progressHeader}>
          <Text style={s.lvLabel}>LIV. {livelloAttuale}</Text>
          <Text style={s.expNumber}>{p.exp} / {expMax} XP ({Math.round(expPerc)}%)</Text>
        </View>
        <View style={s.expTrack}>
          <View style={[s.expFill, { width: `${expPerc}%` as `${number}%` }]}>
            <View style={s.expGlow} />
          </View>
          <View style={s.trackSplitter} />
        </View>
      </View>

      {/* ════ MODAL IMPOSTAZIONI ════ */}
      <Modal visible={showSettings} transparent animationType="fade" onRequestClose={() => setShowSettings(false)}>
        <TouchableOpacity style={sm.overlay} activeOpacity={1} onPress={() => setShowSettings(false)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
            <View style={sm.menu}>
              <Text style={sm.title}>MENU DI GIOCO</Text>

              <TouchableOpacity style={sm.row} onPress={fetchGlobalStats}>
                <View style={sm.iconBox}><Ionicons name="analytics" size={norm(16)} color={GOLD} /></View>
                <Text style={sm.rowTxt}>Statistiche Globali</Text>
              </TouchableOpacity>

              <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); setShowDB(true); }}>
                <View style={sm.iconBox}><Ionicons name="library" size={norm(16)} color={GOLD} /></View>
                <Text style={sm.rowTxt}>Enciclopedia Oggetti</Text>
              </TouchableOpacity>

              <View style={sm.sep} />

              {/* FIX EFFETTIVO: Resetta lo slot attivo prima di cambiare pagina per ingannare i middleware di navigazione */}
              <TouchableOpacity 
                style={sm.row} 
                onPress={() => { 
                  setShowSettings(false); 
                  setSlotAttivo(null); // Sblocca lo stato di "partita attiva"
                  router.replace("/Auth/SelezionePersonaggio"); 
                }}
              >
                <View style={[sm.iconBox, { backgroundColor: "#222530" }]}><Ionicons name="swap-horizontal" size={norm(16)} color={PLAT} /></View>
                <Text style={sm.rowTxt}>Cambia Eroe</Text>
              </TouchableOpacity>

              <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); setShowElimina(true); }}>
                <View style={[sm.iconBox, { backgroundColor: "rgba(255,77,77,0.15)" }]}><Ionicons name="trash-bin" size={norm(16)} color={ROSSO} /></View>
                <Text style={[sm.rowTxt, { color: ROSSO }]}>Elimina Personaggio</Text>
              </TouchableOpacity>

              <View style={sm.sep} />

              <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); signOut(); }}>
                <View style={sm.iconBox}><Ionicons name="log-out" size={norm(16)} color={DIM} /></View>
                <Text style={[sm.rowTxt, { color: DIM }]}>Disconnetti</Text>
              </TouchableOpacity>

              <TouchableOpacity style={sm.closeBtn} onPress={() => setShowSettings(false)}>
                <Text style={sm.closeTxt}>RITORNA</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ════ MODAL STATISTICHE GLOBALI ════ */}
      <Modal visible={showStats} transparent animationType="slide" onRequestClose={chiudiStats}>
        <TouchableOpacity style={ss.fullOverlay} activeOpacity={1} onPress={chiudiStats}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={ss.container}>
            <View style={ss.header}>
              <Text style={ss.title}>STATISTICHE MONDO</Text>
              <TouchableOpacity onPress={chiudiStats} style={s.iconCircle}>
                <Ionicons name="close" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>
            {loadingStats ? (
              <ActivityIndicator color={GOLD} style={{ marginTop: 50 }} />
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={ss.secTitle}>📊 Popolazione</Text>
                <View style={ss.grid}>
                  <StatBlock label="Registrati" value={globalStats?.players_total} />
                  <StatBlock label="Attivi 24h"  value={globalStats?.players_24h}   />
                  <StatBlock label="Attivi 7g"   value={globalStats?.players_7d}    />
                </View>
                <Text style={ss.secTitle}>⚔️ Economia e Oggetti</Text>
                <View style={ss.grid}>
                  <StatBlock label="Item Totali"   value={globalStats?.items_total}   />
                  <StatBlock label="Artefatti"      value={globalStats?.items_custom}  />
                  <StatBlock label="In Inventario" value={globalStats?.items_in_inv}  />
                </View>
                <Text style={ss.secTitle}>🌌 Attività Server</Text>
                <View style={ss.grid}>
                  <StatBlock label="Gilde Unite"  value={globalStats?.world_guilds}              />
                  <StatBlock label="Nel Mercato"  value={globalStats?.world_market}              />
                  <StatBlock label="Oro Totale"   value={globalStats?.world_gold_circulating}    />
                </View>
                <View style={{ height: 30 }} />
              </ScrollView>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ════ MODAL ENCICLOPEDIA OGGETTI ════ */}
      <Modal visible={showDB} transparent animationType="slide" onRequestClose={chiudiDB}>
        <TouchableOpacity style={ss.fullOverlay} activeOpacity={1} onPress={chiudiDB}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={ss.container}>
            <View style={ss.header}>
              <Text style={ss.title}>ENCICLOPEDIA OGGETTI</Text>
              <TouchableOpacity onPress={chiudiDB} style={s.iconCircle}>
                <Ionicons name="close" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>
            {!selectedCat ? (
              <ScrollView contentContainerStyle={ss.catList} showsVerticalScrollIndicator={false}>
                {categories.map(c => (
                  <TouchableOpacity key={c} style={ss.catBtn} onPress={() => fetchItemsByCat(c)}>
                    <Text style={ss.catBtnTxt}>{c}</Text>
                    <Ionicons name="chevron-forward" size={16} color={GOLD} />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              <View style={{ flex: 1 }}>
                <TouchableOpacity style={ss.backBtn} onPress={() => { setSelectedCat(null); setDbItems([]); }}>
                  <Ionicons name="arrow-back" size={16} color={GOLD} />
                  <Text style={ss.backBtnTxt}>Categorie</Text>
                </TouchableOpacity>
                {loadingDB ? (
                  <ActivityIndicator color={GOLD} style={{ marginTop: 50 }} />
                ) : (
                  <FlatList
                    data={dbItems}
                    keyExtractor={item => item.id}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item }) => {
                      const colorRarity = RARITA_COLOR[item.rarita] || "#FFF";
                      return (
                        <View style={ss.itemRow}>
                          <View style={[ss.rarityIndicator, { backgroundColor: colorRarity }]} />
                          <Text style={ss.itemEmoji}>📦</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={ss.itemName}>{item.nome}</Text>
                            <Text style={[ss.itemRarita, { color: colorRarity }]}>
                              {item.rarita.toUpperCase()}
                            </Text>
                          </View>
                          <Text style={ss.itemLv}>REQ. LV.{item.livello_min || 1}</Text>
                        </View>
                      );
                    }}
                  />
                )}
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ════ MODAL INFO PERSONAGGIO ════ */}
      <Modal visible={showInfoPG} transparent animationType="fade" onRequestClose={() => setShowInfoPG(false)}>
        <TouchableOpacity style={si.overlay} activeOpacity={1} onPress={() => setShowInfoPG(false)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={si.popup}>
              <Text style={si.pgNome}>{p.nome}</Text>
              <Text style={si.pgLiv}>LIV. {livelloAttuale} • {p.razza?.toUpperCase()}</Text>
              <View style={si.statsGrid}>
                <View style={si.statRow}>
                  <Text style={si.label}>❤️ Vitalità (HP)</Text>
                  <Text style={si.val}>{p.hp} / {p.hp_max}</Text>
                </View>
                <View style={si.statRow}>
                  <Text style={si.label}>✨ Energia (MANA)</Text>
                  <Text style={si.val}>{p.mana} / {p.mana_max}</Text>
                </View>
                <View style={si.statRow}>
                  <Text style={si.label}>💰 Monete d'Oro</Text>
                  <Text style={[si.val, { color: GOLD }]}>{p.oro}</Text>
                </View>
                <View style={si.statRow}>
                  <Text style={si.label}>💎 Diamanti Astrali</Text>
                  <Text style={[si.val, { color: "#5DADE2" }]}>{p.diamanti || 0}</Text>
                </View>
              </View>
              <TouchableOpacity style={si.btnEroe} onPress={() => { setShowInfoPG(false); router.push("/menu-principale/Eroe"); }}>
                <Text style={si.btnEroeTxt}>SCHEDA COMPLETA EROE</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ════ MODAL CONFERMA ELIMINAZIONE ════ */}
      <Modal visible={showElimina} transparent animationType="fade" onRequestClose={() => setShowElimina(false)}>
        <View style={se.overlay}>
          <View style={se.box}>
            <View style={se.warnCircle}><Text style={se.icon}>⚠️</Text></View>
            <Text style={se.title}>CANCELLAZIONE DEFINITIVA</Text>
            <Text style={se.body}>Sei sicuro di voler eliminare questo eroe? L'azione rimuoverà per sempre tutti i progressi e gli oggetti.</Text>
            <View style={se.btns}>
              <TouchableOpacity style={se.btnAnnulla} onPress={() => setShowElimina(false)}>
                <Text style={se.btnAnnullaTxt}>SALVA EROE</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[se.btnConferma, eliminando && { opacity: 0.5 }]}
                onPress={confermaElimina}
                disabled={eliminando}
              >
                <Text style={se.btnConfermaTxt}>{eliminando ? "ELIMINAZIONE..." : "CONFERMA"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const ss = StyleSheet.create({
  fullOverlay:      { flex: 1, backgroundColor: "rgba(5,5,8,0.85)", justifyContent: "flex-end" },
  container:        { backgroundColor: PANEL_BG, height: H * 0.8, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" },
  header:           { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  title:            { color: GOLD, fontSize: norm(15), fontWeight: "900", letterSpacing: 1.5 },
  secTitle:         { color: PLAT, fontSize: norm(11), fontWeight: "800", marginTop: 20, marginBottom: 10, letterSpacing: 0.5, opacity: 0.9 },
  grid:             { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statBlock:        { backgroundColor: "#191A24", width: (W - 56) / 3, padding: 12, borderRadius: 10, alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.04)" },
  statValue:        { color: GOLD_LIGHT, fontSize: norm(14), fontWeight: "800" },
  statLabel:        { color: DIM, fontSize: norm(9), marginTop: 4, fontWeight: "600", textAlign: "center" },
  statSub:          { color: GOLD, fontSize: 8, marginTop: 2 },
  catList:          { gap: 8, paddingVertical: 5 },
  catBtn:           { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#191A24", padding: 15, borderRadius: 10, borderWidth: 1, borderColor: "rgba(255,255,255,0.04)" },
  catBtnTxt:        { color: PLAT, fontSize: norm(12), fontWeight: "700", letterSpacing: 0.5 },
  backBtn:          { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 15 },
  backBtnTxt:       { color: GOLD, fontWeight: "800", fontSize: norm(12) },
  itemRow:          { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#191A24", padding: 12, borderRadius: 8, marginBottom: 6, overflow: "hidden" },
  rarityIndicator:  { width: 4, height: "140%", position: "absolute", left: 0 },
  itemEmoji:        { fontSize: 18, marginLeft: 4 },
  itemName:         { color: PLAT, fontWeight: "700", fontSize: norm(12) },
  itemRarita:       { fontSize: norm(9), fontWeight: "800", marginTop: 1, letterSpacing: 0.5 },
  itemLv:           { color: DIM, fontSize: norm(9), fontWeight: "800" },
});

const s = StyleSheet.create({
  safeArea: {
    backgroundColor: BG,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.04)",
    zIndex: 999,
    elevation: 999,
    paddingTop: Platform.OS === "ios" ? norm(35) : norm(10),
    paddingBottom: norm(10),
  },
  topControlsRow: {
    height: norm(44),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: norm(16),
  },
  stripLeft:  { justifyContent: "center", alignItems: "flex-start" },
  iconCircle: {
    width: norm(32), height: norm(32), borderRadius: 16,
    backgroundColor: "#161622", alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.05)",
  },
  stripRight:      { justifyContent: "center", alignItems: "flex-end" },
  avatarContainer: { flexDirection: "row", alignItems: "center", gap: 8 },
  charName:        { color: PLAT, fontSize: norm(11), fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5, maxWidth: norm(110) },
  avatarCircle:    { width: norm(32), height: norm(32), borderRadius: 16, backgroundColor: "#161622", borderWidth: 1, borderColor: GOLD, alignItems: "center", justifyContent: "center" },
  avatarEmoji:     { fontSize: norm(14) },
  bottomProgressRow: { marginTop: norm(10), paddingHorizontal: norm(16), width: "100%", alignItems: "center" },
  progressHeader:    { flexDirection: "row", width: "100%", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  lvLabel:           { color: GOLD, fontSize: norm(10), fontWeight: "900", letterSpacing: 1 },
  expNumber:         { color: DIM, fontSize: norm(9), fontWeight: "700", letterSpacing: 0.3 },
  expTrack: {
    width: "100%", height: 7, backgroundColor: "#090A0E", borderRadius: 4, overflow: "hidden",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.04)", position: "relative",
  },
  expFill: {
    height: "100%", backgroundColor: GOLD,
    shadowColor: GOLD, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 4,
  },
  expGlow:       { width: "100%", height: "50%", backgroundColor: "rgba(255,255,255,0.25)", position: "absolute", top: 0 },
  trackSplitter: { position: "absolute", width: "100%", height: "100%", borderLeftWidth: 1, borderRightWidth: 1, borderColor: "rgba(0,0,0,0.3)", transform: [{ scaleX: 0.25 }] },
});

const si = StyleSheet.create({
  overlay:   { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "center", alignItems: "center" },
  popup:     { width: W * 0.8, backgroundColor: PANEL_BG, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 20, alignItems: "center" },
  pgNome:    { color: PLAT, fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5 },
  pgLiv:     { color: GOLD, fontSize: norm(10), fontWeight: "700", marginBottom: 20, marginTop: 2, letterSpacing: 1 },
  statsGrid: { width: "100%", gap: 8, marginBottom: 20 },
  statRow:   { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#191A24", padding: 12, borderRadius: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.02)" },
  label:     { color: DIM, fontSize: norm(11), fontWeight: "600" },
  val:       { color: PLAT, fontSize: norm(11), fontWeight: "800" },
  btnEroe:   { backgroundColor: "rgba(230,161,92,0.1)", width: "100%", padding: 14, borderRadius: 10, alignItems: "center", borderWidth: 1, borderColor: "rgba(230,161,92,0.3)" },
  btnEroeTxt: { color: GOLD, fontWeight: "900", fontSize: norm(11), letterSpacing: 1 },
});

const sm = StyleSheet.create({
  overlay:  { flex: 1, backgroundColor: "rgba(5,5,8,0.85)", justifyContent: "center", alignItems: "center" },
  menu:     { backgroundColor: PANEL_BG, width: "80%", borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", padding: norm(18) },
  title:    { color: GOLD, fontSize: norm(13), fontWeight: "900", marginBottom: norm(15), textAlign: "center", letterSpacing: 2 },
  row:      { flexDirection: "row", alignItems: "center", gap: norm(10), paddingVertical: norm(12) },
  iconBox:  { width: norm(28), height: norm(28), borderRadius: 6, backgroundColor: "rgba(230,161,92,0.1)", alignItems: "center", justifyContent: "center" },
  rowTxt:   { color: PLAT, fontSize: norm(13), fontWeight: "600" },
  sep:      { height: 1, backgroundColor: "rgba(255,255,255,0.05)", marginVertical: 4 },
  closeBtn: { marginTop: norm(10), alignItems: "center", padding: 10, backgroundColor: "#191A24", borderRadius: 8 },
  closeTxt: { color: DIM, fontSize: norm(10), fontWeight: "800", letterSpacing: 1 },
});

const se = StyleSheet.create({
  overlay:       { flex: 1, backgroundColor: "rgba(0,0,0,0.9)", justifyContent: "center", alignItems: "center", padding: 20 },
  box:           { backgroundColor: PANEL_BG, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,77,77,0.3)", padding: norm(20), width: "100%", alignItems: "center" },
  warnCircle:    { width: 50, height: 50, borderRadius: 25, backgroundColor: "rgba(255,77,77,0.1)", alignItems: "center", justifyContent: "center", marginBottom: 15 },
  icon:          { fontSize: 20 },
  title:         { color: ROSSO, fontSize: norm(14), fontWeight: "900", marginBottom: 8, letterSpacing: 1 },
  body:          { color: DIM, fontSize: norm(11), textAlign: "center", marginBottom: 20, lineHeight: 16 },
  btns:          { flexDirection: "row", gap: 10 },
  btnAnnulla:    { flex: 1, height: 42, backgroundColor: "#191A24", borderRadius: 8, alignItems: "center", justifyContent: "center" },
  btnAnnullaTxt: { color: PLAT, fontWeight: "700", fontSize: norm(11) },
  btnConferma:   { flex: 1, height: 42, backgroundColor: ROSSO, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  btnConfermaTxt: { color: "#FFF", fontWeight: "900", fontSize: norm(11) },
});