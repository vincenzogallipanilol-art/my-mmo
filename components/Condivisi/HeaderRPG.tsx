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

const { width: W, height: H } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD   = "#D4AF37";
const BG     = "#0A0A0A";
const ROSSO  = "#E74C3C";
const PLAT   = "#C0C0C0";
const BORDER = "rgba(212,175,55,0.15)";
const DIM    = "#888";

export default function HeaderRPG() {
  const { personaggio: p, signOut, setSlotAttivo } = useAuth();

  const [showSettings, setShowSettings] = useState(false);
  const [showElimina, setShowElimina] = useState(false);
  const [showInfoPG, setShowInfoPG] = useState(false);
  const [eliminando, setEliminando] = useState(false);

  const [showStats, setShowStats] = useState(false);
  const [showDB, setShowDB] = useState(false);
  const [globalStats, setGlobalStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [dbItems, setDbItems] = useState<Item[]>([]);
  const [loadingDB, setLoadingDB] = useState(false);

  if (!p) return null;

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

  const chiudiStats = () => {
    setShowStats(false);
    setGlobalStats(null);
  };

  const chiudiDB = () => {
    setShowDB(false);
    setSelectedCat(null);
    setDbItems([]);
  };

  const StatBlock = ({ label, value, sub }: { label: string; value: any; sub?: string }) => (
    <View style={ss.statBlock}>
      <Text style={ss.statValue}>{value || 0}</Text>
      <Text style={ss.statLabel}>{label}</Text>
      {sub && <Text style={ss.statSub}>{sub}</Text>}
    </View>
  );

  const categories = ["ARMA", "ELMO", "CORAZZA", "GUANTI", "GAMBALI", "STIVALI", "ANELLO", "COLLANA", "CONSUMABILE"];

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
  const expPerc = (p.expMax ?? 0) > 0 ? (p.exp / (p.expMax ?? 1)) * 100 : 0;

  const getAvatarEmoji = () => {
    switch (p.razza) {
      case "Elfo": return "🧝";
      case "Nano": return "⛏️";
      case "Orco": return "👹";
      case "Non Morto": return "💀";
      default: return "⚔️";
    }
  };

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
      <View style={s.statusStrip}>

        {/* TASTO IMPOSTAZIONI — icona sempre visibile */}
        <TouchableOpacity
          style={s.stripLeft}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          onPress={() => setShowSettings(true)}
        >
          <Ionicons name="settings-outline" size={norm(20)} color={GOLD} />
        </TouchableOpacity>

        <View style={s.stripCenter}>
          <Text style={s.lvLabel}>LV. {livelloAttuale}</Text>
          <View style={s.expTrack}>
            <View style={[s.expFill, { width: `${expPerc}%` }]} />
          </View>
        </View>

        <TouchableOpacity style={s.stripRight} onPress={() => setShowInfoPG(true)} activeOpacity={0.7}>
          <View style={s.avatarContainer}>
            <View style={s.avatarCircle}>
              <Text style={s.avatarEmoji}>{getAvatarEmoji()}</Text>
            </View>
            <Text style={s.charName} numberOfLines={1}>{p.nome ?? "Eroe"}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* ════ MODAL IMPOSTAZIONI ════ */}
      <Modal
        visible={showSettings}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSettings(false)}
      >
        <TouchableOpacity style={sm.overlay} activeOpacity={1} onPress={() => setShowSettings(false)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={sm.menu}>
              <Text style={sm.title}>⚙️ Impostazioni</Text>

              <TouchableOpacity style={sm.row} onPress={fetchGlobalStats}>
                <Ionicons name="stats-chart-outline" size={norm(18)} color={GOLD} />
                <Text style={sm.rowTxt}>Game Statistics</Text>
              </TouchableOpacity>

              <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); setShowDB(true); }}>
                <Ionicons name="book-outline" size={norm(18)} color={GOLD} />
                <Text style={sm.rowTxt}>Database Oggetti</Text>
              </TouchableOpacity>

              <View style={sm.sep} />

              <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); router.push("/SelezionePersonaggio"); }}>
                <Ionicons name="people-outline" size={norm(18)} color={PLAT} />
                <Text style={sm.rowTxt}>Cambia Personaggio</Text>
              </TouchableOpacity>

              <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); setShowElimina(true); }}>
                <Ionicons name="skull-outline" size={norm(18)} color={ROSSO} />
                <Text style={[sm.rowTxt, { color: ROSSO }]}>Elimina Personaggio</Text>
              </TouchableOpacity>

              <View style={sm.sep} />

              <TouchableOpacity style={sm.row} onPress={() => { setShowSettings(false); signOut(); }}>
                <Ionicons name="log-out-outline" size={norm(18)} color={DIM} />
                <Text style={[sm.rowTxt, { color: DIM }]}>Esci dal Gioco</Text>
              </TouchableOpacity>

              <TouchableOpacity style={sm.closeBtn} onPress={() => setShowSettings(false)}>
                <Text style={sm.closeTxt}>Chiudi</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ════ MODAL GAME STATISTICS ════ */}
      <Modal
        visible={showStats}
        transparent
        animationType="slide"
        onRequestClose={chiudiStats}
      >
        {/* overlay cliccabile per chiudere */}
        <TouchableOpacity style={ss.fullOverlay} activeOpacity={1} onPress={chiudiStats}>
          {/* blocca propagazione tap dentro il pannello */}
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={ss.container}>
            <View style={ss.header}>
              <Text style={ss.title}>GAME INSIGHTS</Text>
              <TouchableOpacity onPress={chiudiStats} hitSlop={12}>
                <Ionicons name="close" size={28} color="#FFF" />
              </TouchableOpacity>
            </View>

            {loadingStats ? (
              <ActivityIndicator color={GOLD} style={{ marginTop: 50 }} />
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={ss.secTitle}>PLAYERS</Text>
                <View style={ss.grid}>
                  <StatBlock label="Registered" value={globalStats?.players_total} />
                  <StatBlock label="Online 24h" value={globalStats?.players_24h} />
                  <StatBlock label="Online 7d" value={globalStats?.players_7d} />
                </View>

                <Text style={ss.secTitle}>ITEMS</Text>
                <View style={ss.grid}>
                  <StatBlock label="Total Items" value={globalStats?.items_total} />
                  <StatBlock label="Custom" value={globalStats?.items_custom} />
                  <StatBlock label="Inventory" value={globalStats?.items_in_inv} />
                </View>

                <Text style={ss.secTitle}>WORLD</Text>
                <View style={ss.grid}>
                  <StatBlock label="Guilds" value={globalStats?.world_guilds} />
                  <StatBlock label="Market" value={globalStats?.world_market} />
                  <StatBlock label="Total Gold" value={globalStats?.world_gold_circulating} />
                </View>

                <View style={{ height: 30 }} />
              </ScrollView>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ════ MODAL DATABASE ════ */}
      <Modal
        visible={showDB}
        transparent
        animationType="slide"
        onRequestClose={chiudiDB}
      >
        <TouchableOpacity style={ss.fullOverlay} activeOpacity={1} onPress={chiudiDB}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={ss.container}>
            <View style={ss.header}>
              <Text style={ss.title}>DATABASE OGGETTI</Text>
              <TouchableOpacity onPress={chiudiDB} hitSlop={12}>
                <Ionicons name="close" size={28} color="#FFF" />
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
                  <Ionicons name="arrow-back" size={18} color={GOLD} />
                  <Text style={ss.backBtnTxt}>Torna alle Categorie</Text>
                </TouchableOpacity>

                {loadingDB ? (
                  <ActivityIndicator color={GOLD} style={{ marginTop: 50 }} />
                ) : (
                  <FlatList
                    data={dbItems}
                    keyExtractor={item => item.id}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item }) => (
                      <View style={ss.itemRow}>
                        <Text style={ss.itemEmoji}>📦</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={ss.itemName}>{item.nome}</Text>
                          <Text style={[ss.itemRarita, { color: RARITA_COLOR[item.rarita] || "#FFF" }]}>
                            {item.rarita}
                          </Text>
                        </View>
                        <Text style={ss.itemLv}>Lv. {item.livello_min || 1}</Text>
                      </View>
                    )}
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
              <Text style={si.pgLiv}>Livello {livelloAttuale} {p.razza}</Text>
              <View style={si.statsGrid}>
                <View style={si.statRow}><Text style={si.label}>❤️ HP:</Text><Text style={si.val}>{p.hp}/{p.hp_max}</Text></View>
                <View style={si.statRow}><Text style={si.label}>✨ MANA:</Text><Text style={si.val}>{p.mana}/{p.mana_max}</Text></View>
                <View style={si.statRow}><Text style={si.label}>💰 ORO:</Text><Text style={[si.val, { color: GOLD }]}>{p.oro}</Text></View>
                <View style={si.statRow}><Text style={si.label}>💎 DIAMANTI:</Text><Text style={[si.val, { color: '#5DADE2' }]}>{p.diamanti || 0}</Text></View>
              </View>
              <TouchableOpacity style={si.btnEroe} onPress={() => { setShowInfoPG(false); router.push("/menu-principale/Eroe"); }}>
                <Text style={si.btnEroeTxt}>SCHEDA COMPLETA</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ════ MODAL CONFERMA ELIMINAZIONE ════ */}
      <Modal visible={showElimina} transparent animationType="fade" onRequestClose={() => setShowElimina(false)}>
        <View style={se.overlay}>
          <View style={se.box}>
            <Text style={se.icon}>⚠️</Text>
            <Text style={se.title}>Sei sicuro?</Text>
            <Text style={se.body}>L'eliminazione è definitiva. Perderai tutto.</Text>
            <View style={se.btns}>
              <TouchableOpacity style={se.btnAnnulla} onPress={() => setShowElimina(false)}>
                <Text style={se.btnAnnullaTxt}>Annulla</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[se.btnConferma, eliminando && { opacity: 0.5 }]}
                onPress={confermaElimina}
                disabled={eliminando}
              >
                <Text style={se.btnConfermaTxt}>{eliminando ? "Eliminando…" : "Conferma"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}

// ─── STILI ───────────────────────────────────────────────────────────────────

const ss = StyleSheet.create({
  fullOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "flex-end" },
  container: { backgroundColor: "#0F0F0F", height: H * 0.85, borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20, borderWidth: 1, borderColor: BORDER },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 25 },
  title: { color: GOLD, fontSize: norm(18), fontWeight: "900", letterSpacing: 2 },
  secTitle: { color: GOLD, fontSize: norm(12), fontWeight: "800", marginTop: 25, marginBottom: 15, opacity: 0.7, textTransform: "uppercase" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statBlock: { backgroundColor: "#151515", width: (W - 60) / 3, padding: 15, borderRadius: 12, alignItems: "center", borderWidth: 1, borderColor: "#222" },
  statValue: { color: "#FFF", fontSize: norm(16), fontWeight: "900" },
  statLabel: { color: DIM, fontSize: norm(9), marginTop: 4, textAlign: "center" },
  statSub: { color: GOLD, fontSize: 8, marginTop: 2 },
  catList: { gap: 10, paddingVertical: 10 },
  catBtn: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#151515", padding: 18, borderRadius: 12, borderWidth: 1, borderColor: "#222" },
  catBtnTxt: { color: "#FFF", fontSize: norm(14), fontWeight: "700" },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 20, padding: 10 },
  backBtnTxt: { color: GOLD, fontWeight: "bold" },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 15, backgroundColor: "#151515", padding: 15, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: "#222" },
  itemEmoji: { fontSize: 20 },
  itemName: { color: "#FFF", fontWeight: "bold", fontSize: norm(13) },
  itemRarita: { fontSize: norm(11), fontWeight: "600", marginTop: 2 },
  itemLv: { color: PLAT, fontSize: norm(10), fontWeight: "bold" },
});

const s = StyleSheet.create({
  safeArea: {
    backgroundColor: BG,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    zIndex: 999,
    elevation: 999,
    paddingTop: Platform.OS === "ios" ? norm(35) : norm(10),
  },
  statusStrip: {
    height: norm(50),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: norm(15),
    marginTop: 0,
  },
  stripLeft: {
    minWidth: norm(50),
    height: "100%",
    justifyContent: "center",
    alignItems: "flex-start",
  },
  stripCenter: { flex: 1, alignItems: "center", justifyContent: "center" },
  stripRight: { justifyContent: "center", alignItems: "flex-end", minWidth: norm(80), height: "100%" },
  lvLabel: { color: PLAT, fontSize: norm(11), fontWeight: "800", marginBottom: 3 },
  expTrack: { width: "60%", height: 4, backgroundColor: "#1A1A1A", borderRadius: 2, overflow: "hidden" },
  expFill: { height: "100%", backgroundColor: GOLD },
  avatarContainer: { alignItems: "center", flexDirection: "row", gap: 6 },
  charName: { color: GOLD, fontSize: norm(10), fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5 },
  avatarCircle: { width: norm(26), height: norm(26), borderRadius: 13, backgroundColor: "#151515", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
  avatarEmoji: { fontSize: norm(13) },
});

const si = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", alignItems: "center" },
  popup: { width: W * 0.75, backgroundColor: "#111", borderRadius: 12, borderWidth: 1, borderColor: GOLD, padding: 20, alignItems: "center" },
  pgNome: { color: "#FFF", fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  pgLiv: { color: DIM, fontSize: norm(12), marginBottom: 20 },
  statsGrid: { width: "100%", gap: 10, marginBottom: 20 },
  statRow: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#222", paddingBottom: 5 },
  label: { color: "#AAA", fontSize: norm(12) },
  val: { color: "#FFF", fontSize: norm(12), fontWeight: "bold" },
  btnEroe: { backgroundColor: "#222", width: "100%", padding: 12, borderRadius: 6, alignItems: "center", borderWidth: 1, borderColor: "#333" },
  btnEroeTxt: { color: GOLD, fontWeight: "bold", fontSize: norm(11) },
});

const sm = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", alignItems: "center" },
  menu: { backgroundColor: "#111", width: "80%", borderRadius: 16, borderWidth: 1, borderColor: GOLD + "40", padding: norm(20) },
  title: { color: GOLD, fontSize: norm(16), fontWeight: "900", marginBottom: norm(20), textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: norm(12), paddingVertical: norm(15) },
  rowTxt: { color: "#F0F0F0", fontSize: norm(14), fontWeight: "600" },
  sep: { height: 1, backgroundColor: "#222" },
  closeBtn: { marginTop: norm(15), alignItems: "center", padding: 10 },
  closeTxt: { color: "#666", fontSize: norm(12), fontWeight: "bold" },
});

const se = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.95)", justifyContent: "center", alignItems: "center", padding: 25 },
  box: { backgroundColor: "#111", borderRadius: 20, borderWidth: 1, borderColor: ROSSO + "40", padding: norm(25), width: "100%", alignItems: "center" },
  icon: { fontSize: 40, marginBottom: 15 },
  title: { color: ROSSO, fontSize: norm(18), fontWeight: "900", marginBottom: 10 },
  body: { color: "#BBB", fontSize: norm(13), textAlign: "center", marginBottom: 25 },
  btns: { flexDirection: "row", gap: 12 },
  btnAnnulla: { flex: 1, height: 45, backgroundColor: "#222", borderRadius: 8, alignItems: "center", justifyContent: "center" },
  btnAnnullaTxt: { color: "#FFF", fontWeight: "600" },
  btnConferma: { flex: 1, height: 45, backgroundColor: ROSSO, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  btnConfermaTxt: { color: "#FFF", fontWeight: "900" },
});