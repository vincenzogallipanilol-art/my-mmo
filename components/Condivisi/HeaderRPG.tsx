import React, { useEffect, useState } from "react";

export const APP_VERSION = "1.00.00";
import {
  View, Text, StyleSheet, Platform,
  TouchableOpacity, Modal, Alert, ScrollView, ActivityIndicator
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";
import { vedeVoceAdmin } from "@/lib/admin";
import { eliminaPersonaggio } from "@/lib/personaggi";
import { leggiRaccolta } from "@/lib/supabase";
import { RARITA_COLOR, ITEMS, Item, getIconaItem } from "@/lib/data/items";
import { calcolaExpPerc, calcolaExpMax, calcolaStatTotali } from "@/components/Condivisi/Formulario";
import { ConfirmPopUp } from "@/components/Condivisi/Pop-Up";
import { getRotazioneNpc, trovaNpcPerItem, type RotazioneNpc } from "@/lib/data/npcRotazione";
import { NPCS } from "@/lib/data/Npc";
import { fetchMappaFromSupabase, getLuogoById } from "@/lib/data/Mappa";
import { TERRE_SELVAGGE } from "@/lib/data/alyseum";
import { cambiaSuoni, suoniAccesi } from "@/lib/game/suoni";
import { norm, useOrizzontale } from "@/src/schermo";
import { impostaModoFoto } from "@/src/modoFoto";
import { cambiaRotazione, useSceltaOrizzontale } from "@/src/rotazione";
import { DueColonne, FinestraScorrevole, Griglia } from "@/components/UI/Adattivi";


const GOLD       = "#E6A15C";
const GOLD_LIGHT = "#FFE3B3";
const BG         = "#0D0D11";
const PANEL_BG   = "#14141C";
const ROSSO      = "#FF4D4D";
const PLAT       = "#E0E0E6";
const BORDER     = "rgba(230,161,92,0.2)";
const DIM        = "#62627A";

// Spazio sopra la barra: di più nell'app installata su iPhone, dove l'ora del telefono copre la pagina
const SPAZIO_SOPRA = Platform.OS === "web" && (globalThis.navigator as any)?.standalone ? norm(22) : norm(5);

const RIGA_MONDO = norm(46); // altezza della barra quando sta sopra il mondo

// Spazio occupato dalla barra quando sta sopra il mondo: serve alla Home per metterci sotto le altre informazioni
export function useAltezzaBarra(): number {
  return Math.max(useSafeAreaInsets().top, SPAZIO_SOPRA) + RIGA_MONDO;
}

// Barra in alto con impostazioni, esperienza e profilo.
// Con "sopraMondo" diventa trasparente, sta sopra la mappa e ha pulsanti e barra dell'esperienza più grandi; "sinistra" è lo spazio dei tasti laterali
export default function HeaderRPG({ sopraMondo = false, sinistra = 0 }: { sopraMondo?: boolean; sinistra?: number }) {
  const orizzontale = useOrizzontale();
  const insets = useSafeAreaInsets();
  const { utente, personaggio: p, signOut, setSlotAttivo } = useAuth();

  const [showSettings, setShowSettings] = useState(false);
  const [suoni,        setSuoni]        = useState(suoniAccesi); // musica delle città accesa o spenta
  const [showElimina,  setShowElimina]  = useState(false);
  const [showInfoPG,   setShowInfoPG]   = useState(false);
  const [eliminando,   setEliminando]   = useState(false);
  const [showStats,    setShowStats]    = useState(false);
  const [showDB,       setShowDB]       = useState(false);
  const [globalStats,  setGlobalStats]  = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [selectedCat,    setSelectedCat]    = useState<string | null>(null);
  const [dbItems,        setDbItems]        = useState<Item[]>([]);
  const [loadingDB,      setLoadingDB]      = useState(false);
  const [selectedDbItem, setSelectedDbItem] = useState<any | null>(null);
  const [rotazione,      setRotazione]      = useState<RotazioneNpc[]>([]);
  const [indagaResult,   setIndagaResult]   = useState<string | null>(null);
  const [indagaLoading,  setIndagaLoading]  = useState(false);

  const [, setLuoghiPronti] = useState(false);

  // Carica i luoghi, per mostrare il nome di quello attuale
  useEffect(() => { fetchMappaFromSupabase().then(() => setLuoghiPronti(true)); }, []);

  const [voceAdmin, setVoceAdmin] = useState(false); // voce Admin visibile nel menu

  // Mostra la voce Admin solo all'account giusto, in base all'email con cui è entrato
  useEffect(() => {
    let attivo = true;
    setVoceAdmin(false);
    vedeVoceAdmin(utente?.email).then((si) => { if (attivo) setVoceAdmin(si); }).catch(console.error);
    return () => { attivo = false; };
  }, [utente?.email]);

  const sceltaOrizzontale = useSceltaOrizzontale();

  if (!p) return null;

  const luogo = getLuogoById(p.loc_attuale);

  // Gira il gioco in orizzontale o in verticale e chiude il menu
  const giraSchermo = async () => {
    await cambiaRotazione();
    setShowSettings(false);
  };

  // Chiude il menu e apre il pannello admin
  const apriAdmin = () => {
    setShowSettings(false);
    router.push("/admin");
  };

  // Chiude la scheda e apre la modalità foto, che sta nella Home
  const apriFoto = () => {
    setShowInfoPG(false);
    if (!sopraMondo) router.replace("/menu-principale/Home");
    impostaModoFoto(true);
  };

  // Recupera le statistiche globali del server da Supabase
  const fetchGlobalStats = async () => {
    setShowSettings(false);
    setShowStats(true);
    setLoadingStats(true);
    try {
      const righe = await leggiRaccolta("global_stats");
      const contatori = righe.find((r) => r.id === "counters");
      if (contatori) setGlobalStats(contatori.dati);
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
    setSelectedDbItem(null);
    setIndagaResult(null);
  };

  // Esegue la ricerca "Indaga": trova quale NPC vende oggi questo item
  const eseguiIndaga = async (itemId: string) => {
    setIndagaLoading(true);
    setIndagaResult(null);
    try {
      const rot = rotazione.length > 0 ? rotazione : await getRotazioneNpc(NPCS);
      if (rotazione.length === 0) setRotazione(rot);
      const npc = trovaNpcPerItem(itemId, rot, NPCS);
      if (npc) {
        setIndagaResult(`Venduto da: ${npc.nome} (${npc.ruolo})\nLuogo: ${npc.luogo_id}`);
      } else {
        setIndagaResult("Nessun mercante vende questo item oggi.");
      }
    } catch {
      setIndagaResult("Errore durante la ricerca.");
    }
    setIndagaLoading(false);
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

  // Carica gli item di una categoria dall'enciclopedia Supabase
  const fetchItemsByCat = async (cat: string) => {
    setSelectedCat(cat);
    setLoadingDB(true);
    try {
      const righe = await leggiRaccolta("Items", { campo: "Categoria_item", valore: cat });
      setDbItems(righe.map((r) => ({ id: r.id, ...r.dati }) as any));
    } catch (e) { console.error(e); }
    setLoadingDB(false);
  };

  const livelloAttuale = p.livello || 1;
  const statTotali = calcolaStatTotali(p);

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

  // Elimina definitivamente il personaggio da Supabase e torna alla selezione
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
    <View style={[s.safeArea, { paddingTop: Math.max(insets.top, SPAZIO_SOPRA) }, sopraMondo && [s.sopraMondo, { left: sinistra }]]} pointerEvents="box-none">

      {/* RIGA UNICA: menu a sinistra, livello ed esperienza al centro, personaggio a destra */}
      <View style={[s.riga, sopraMondo && s.rigaMondo]} pointerEvents="box-none">
        {/* SINISTRA: Impostazioni */}
        <TouchableOpacity
          hitSlop={{ top: 8, bottom: 8, left: 12, right: 8 }}
          onPress={() => setShowSettings(true)}
          accessibilityRole="button"
          accessibilityLabel="Menu di gioco"
        >
          <View style={[s.iconCircle, sopraMondo && s.tondoMondo]}>
            <Ionicons name="options-outline" size={norm(sopraMondo ? 23 : 18)} color={sopraMondo ? GOLD_LIGHT : GOLD} />
          </View>
        </TouchableOpacity>

        {/* CENTRO: livello ed esperienza sopra la barra, luogo attuale sotto (verde = zona sicura, rosso = pericolosa) */}
        <View style={[s.centro, sopraMondo && s.centroMondo]} pointerEvents={sopraMondo ? "none" : "auto"}>
          <Text style={[s.lvLabel, sopraMondo && s.lvMondo]} numberOfLines={1}>
            LIV. {livelloAttuale}
            <Text style={[s.expNumber, sopraMondo && s.expNumberMondo]}>{"   "}{p.exp} / {expMax} XP</Text>
          </Text>
          <View style={[s.expTrack, sopraMondo && s.expTrackMondo]}>
            <View style={[s.expFill, { width: `${expPerc}%` as `${number}%` }]}>
              <View style={s.expGlow} />
            </View>
          </View>
          <View style={s.luogo} accessible accessibilityLabel={luogo ? `${luogo.nome}, ${luogo.safe_zone ? "zona sicura" : "zona pericolosa"}` : undefined}>
            {luogo && <View style={[s.puntoZona, { backgroundColor: luogo.safe_zone ? "#2ECC71" : ROSSO }]} />}
            <Text style={[s.luogoTxt, sopraMondo && s.luogoMondo]} numberOfLines={1}>{luogo?.nome ?? (p.loc_attuale === TERRE_SELVAGGE ? "Terre Selvagge" : " ")}</Text>
          </View>
        </View>

        {/* DESTRA: Avatar personaggio */}
        <TouchableOpacity
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 12 }}
          onPress={() => setShowInfoPG(true)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Scheda del personaggio"
        >
          <View style={[s.avatarCircle, sopraMondo && s.tondoMondo]}>
            <Text style={[s.avatarEmoji, sopraMondo && { fontSize: norm(19) }]}>{getAvatarEmoji()}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* ════ MODAL IMPOSTAZIONI ════ */}
      <Modal visible={showSettings} transparent animationType="fade" onRequestClose={() => setShowSettings(false)}>
        <TouchableOpacity style={sm.overlay} activeOpacity={1} onPress={() => setShowSettings(false)}>
          <FinestraScorrevole>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
            <View style={[sm.menu, orizzontale && { paddingVertical: norm(10) }]}>
              <Text style={sm.title}>MENU DI GIOCO</Text>

              <TouchableOpacity style={[sm.row, orizzontale && { paddingVertical: norm(3) }]} onPress={fetchGlobalStats}>
                <View style={sm.iconBox}><Ionicons name="analytics" size={norm(16)} color={GOLD} /></View>
                <Text style={sm.rowTxt}>Statistiche Globali</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[sm.row, orizzontale && { paddingVertical: norm(3) }]} onPress={() => { setShowSettings(false); setShowDB(true); }}>
                <View style={sm.iconBox}><Ionicons name="library" size={norm(16)} color={GOLD} /></View>
                <Text style={sm.rowTxt}>Enciclopedia Oggetti</Text>
              </TouchableOpacity>

              {Platform.OS === "web" && (
                <TouchableOpacity style={[sm.row, orizzontale && { paddingVertical: norm(3) }]} onPress={giraSchermo}>
                  <View style={sm.iconBox}><Ionicons name={sceltaOrizzontale ? "phone-portrait" : "phone-landscape"} size={norm(16)} color={GOLD} /></View>
                  <Text style={sm.rowTxt}>{sceltaOrizzontale ? "Gioca in verticale" : "Gioca in orizzontale"}</Text>
                </TouchableOpacity>
              )}

              {Platform.OS === "web" && (
                <TouchableOpacity style={[sm.row, orizzontale && { paddingVertical: norm(3) }]} onPress={() => { cambiaSuoni(!suoni); setSuoni(!suoni); }}>
                  <View style={sm.iconBox}><Ionicons name={suoni ? "musical-notes" : "volume-mute"} size={norm(16)} color={GOLD} /></View>
                  <Text style={sm.rowTxt}>{suoni ? "Musica delle città: accesa" : "Musica delle città: spenta"}</Text>
                </TouchableOpacity>
              )}

              {voceAdmin && (
                <TouchableOpacity style={[sm.row, orizzontale && { paddingVertical: norm(3) }]} onPress={apriAdmin}>
                  <View style={sm.iconBox}><Ionicons name="shield-checkmark" size={norm(16)} color={GOLD} /></View>
                  <Text style={sm.rowTxt}>Admin</Text>
                </TouchableOpacity>
              )}

              <View style={sm.sep} />

              {/* FIX EFFETTIVO: Resetta lo slot attivo prima di cambiare pagina per ingannare i middleware di navigazione */}
              <TouchableOpacity 
                style={[sm.row, orizzontale && { paddingVertical: norm(3) }]} 
                onPress={() => { 
                  setShowSettings(false); 
                  setSlotAttivo(null); // Sblocca lo stato di "partita attiva"
                  router.replace("/Auth/SelezionePersonaggio"); 
                }}
              >
                <View style={[sm.iconBox, { backgroundColor: "#222530" }]}><Ionicons name="swap-horizontal" size={norm(16)} color={PLAT} /></View>
                <Text style={sm.rowTxt}>Cambia Eroe</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[sm.row, orizzontale && { paddingVertical: norm(3) }]} onPress={() => { setShowSettings(false); setShowElimina(true); }}>
                <View style={[sm.iconBox, { backgroundColor: "rgba(255,77,77,0.15)" }]}><Ionicons name="trash-bin" size={norm(16)} color={ROSSO} /></View>
                <Text style={[sm.rowTxt, { color: ROSSO }]}>Elimina Personaggio</Text>
              </TouchableOpacity>

              <View style={sm.sep} />

              <TouchableOpacity style={[sm.row, orizzontale && { paddingVertical: norm(3) }]} onPress={() => { setShowSettings(false); signOut(); }}>
                <View style={sm.iconBox}><Ionicons name="log-out" size={norm(16)} color={DIM} /></View>
                <Text style={[sm.rowTxt, { color: DIM }]}>Disconnetti</Text>
              </TouchableOpacity>

              <TouchableOpacity style={sm.closeBtn} onPress={() => setShowSettings(false)}>
                <Text style={sm.closeTxt}>RITORNA</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
          </FinestraScorrevole>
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
            ) : !globalStats ? (
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
                <Text style={{ fontSize: 32 }}>📡</Text>
                <Text style={{ color: DIM, fontSize: norm(12), fontWeight: "700", textAlign: "center" }}>
                  Statistiche non ancora disponibili
                </Text>
                <Text style={{ color: DIM, fontSize: norm(10), textAlign: "center", opacity: 0.6 }}>
                  Il documento global_stats/counters{"\n"}non è ancora stato creato su Supabase.
                </Text>
              </View>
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
                <Griglia>
                {categories.map(c => (
                  <TouchableOpacity key={c} style={ss.catBtn} onPress={() => fetchItemsByCat(c)}>
                    <Text style={ss.catBtnTxt}>{c}</Text>
                    <Ionicons name="chevron-forward" size={16} color={GOLD} />
                  </TouchableOpacity>
                ))}
                </Griglia>
              </ScrollView>
            ) : (
              <View style={{ flex: 1 }}>
                <TouchableOpacity style={ss.backBtn} onPress={() => { setSelectedCat(null); setDbItems([]); }}>
                  <Ionicons name="arrow-back" size={16} color={GOLD} />
                  <Text style={ss.backBtnTxt}>Categorie</Text>
                </TouchableOpacity>
                {loadingDB ? (
                  <ActivityIndicator color={GOLD} style={{ marginTop: 50 }} />
                ) : dbItems.length === 0 ? (
                  <View style={{ alignItems: "center", marginTop: 40 }}>
                    <Text style={{ color: DIM, fontSize: norm(12) }}>Nessun item trovato</Text>
                  </View>
                ) : (
                  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                    {dbItems.map(item => {
                      // Campi raw Supabase
                      const nomeVal    = item.Nome_item    ?? item.nome    ?? "—";
                      const raritaRaw  = item.Rarita_item  ?? item.rarita  ?? "";
                      const raritaVal  = raritaRaw.replace(/^[0-9]\s+/, "").trim();
                      const livelloVal = item.Livello_minimo ?? item.livello_min ?? 1;
                      const catVal     = (item.Categoria_item ?? item.categoria ?? "").toUpperCase().trim();
                      const colorRarity = RARITA_COLOR[raritaVal as keyof typeof RARITA_COLOR] ?? "#BBBBCC";
                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={ss.itemRow}
                          onPress={() => { setSelectedDbItem(item); setIndagaResult(null); }}
                          activeOpacity={0.75}
                        >
                          <View style={[ss.rarityIndicator, { backgroundColor: colorRarity }]} />
                          <Text style={ss.itemEmoji}>{getIconaItem({ nome: nomeVal, categoria: catVal })}</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={[ss.itemName, { color: colorRarity }]} numberOfLines={1}>{nomeVal}</Text>
                            <Text style={[ss.itemRarita, { color: colorRarity }]}>
                              {raritaVal ? raritaVal.toUpperCase() : "N/D"} · Lv.{livelloVal}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ════ MODAL SCHEDA ITEM (da Enciclopedia) ════ */}
      <Modal visible={!!selectedDbItem} transparent animationType="fade" onRequestClose={() => { setSelectedDbItem(null); setIndagaResult(null); }}>
        <TouchableOpacity style={ss.fullOverlay} activeOpacity={1} onPress={() => { setSelectedDbItem(null); setIndagaResult(null); }}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            {selectedDbItem && (() => {
              const it = selectedDbItem;
              const nomeVal    = it.Nome_item    ?? it.nome    ?? "—";
              const raritaRaw  = it.Rarita_item  ?? it.rarita  ?? "";
              const raritaVal  = raritaRaw.replace(/^[0-9]\s+/, "").trim();
              const descVal    = it.Descrizione_item ?? it.descrizione ?? "";
              const livelloVal = it.Livello_minimo ?? it.livello_min ?? 1;
              const catVal     = (it.Categoria_item ?? it.categoria ?? "").toUpperCase().trim();
              const colorRarity = RARITA_COLOR[raritaVal as keyof typeof RARITA_COLOR] ?? "#BBBBCC";
              // Cerca item locale per stats bonus
              const localItem   = ITEMS.find(i => i.id === it.id);
              return (
                <View style={ss.itemDetailCard}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: norm(12), marginBottom: norm(10) }}>
                    <Text style={{ fontSize: norm(32) }}>{getIconaItem({ nome: nomeVal, categoria: catVal })}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[ss.itemName, { fontSize: norm(14), color: colorRarity }]}>{nomeVal}</Text>
                      <Text style={[ss.itemRarita, { color: colorRarity }]}>{raritaVal.toUpperCase()}</Text>
                    </View>
                    <Text style={ss.itemLv}>Lv.{livelloVal}</Text>
                  </View>
                  {descVal ? <Text style={{ color: "#888", fontSize: norm(10), marginBottom: norm(10), lineHeight: norm(16) }}>{descVal}</Text> : null}
                  <View style={{ flexDirection: "row", gap: norm(8), marginBottom: norm(12) }}>
                    {[
                      { label: "💰", val: it.prezzo_oro ?? 0 },
                      { label: "🪙", val: it.prezzo_argento ?? 0 },
                    ].map(({ label, val }) => (
                      <View key={label} style={{ backgroundColor: "#111", borderRadius: 8, padding: norm(8), alignItems: "center", flex: 1 }}>
                        <Text style={{ fontSize: norm(16) }}>{label}</Text>
                        <Text style={{ color: GOLD, fontWeight: "800", fontSize: norm(11) }}>{val}</Text>
                      </View>
                    ))}
                    {localItem && (
                      <View style={{ backgroundColor: "#111", borderRadius: 8, padding: norm(8), alignItems: "center", flex: 1 }}>
                        <Text style={{ fontSize: norm(11), color: "#888" }}>Slot</Text>
                        <Text style={{ color: PLAT, fontWeight: "700", fontSize: norm(9) }}>{localItem.categoria}</Text>
                      </View>
                    )}
                  </View>
                  {/* Pulsante Indaga */}
                  <TouchableOpacity
                    style={[ss.indagaBtn, indagaLoading && { opacity: 0.6 }]}
                    onPress={() => eseguiIndaga(it.id)}
                    disabled={indagaLoading}
                    activeOpacity={0.8}
                  >
                    <Text style={ss.indagaBtnTxt}>{indagaLoading ? "🔍 Indagando..." : "🔍 Indaga"}</Text>
                  </TouchableOpacity>
                  {indagaResult ? (
                    <View style={ss.indagaResult}>
                      <Text style={ss.indagaResultTxt}>{indagaResult}</Text>
                    </View>
                  ) : null}
                </View>
              );
            })()}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ════ MODAL INFO PERSONAGGIO ════ */}
      <Modal visible={showInfoPG} transparent animationType="slide" onRequestClose={() => setShowInfoPG(false)}>
        <TouchableOpacity style={si.overlay} activeOpacity={1} onPress={() => setShowInfoPG(false)}>
          <FinestraScorrevole larga>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={{ width: "88%" }}>
            <View style={si.popup}>

              {/* — Decorazione top — */}
              <View style={si.topDeco} />

              <DueColonne gap={0} separa={0}>
              <>
              {/* — Avatar + nome + razza — */}
              <View style={si.heroHeader}>
                <View style={si.avatarBig}>
                  <Text style={si.avatarBigEmoji}>{getAvatarEmoji()}</Text>
                  <View style={si.lvBadge}>
                    <Text style={si.lvBadgeTxt}>{livelloAttuale}</Text>
                  </View>
                </View>
                <View style={si.heroInfo}>
                  <Text style={si.pgNome}>{p.nome}</Text>
                  <Text style={si.pgRazza}>{(p.nome_razza ?? p.razza ?? "—").toUpperCase()}</Text>
                  <View style={si.expMini}>
                    <View style={[si.expMiniFill, { width: `${Math.round(expPerc)}%` as `${number}%` }]} />
                  </View>
                  <Text style={si.expMiniTxt}>{Math.round(expPerc)}% al prossimo livello</Text>
                </View>
              </View>

              {/* — Sezione Stats Base — */}
              <Text style={si.sectionLabel}>⚔️ STATISTICHE</Text>
              <View style={si.statsGrid}>
                {[
                  { k: "FOR", v: statTotali.for,  color: "#E74C3C" },
                  { k: "INT", v: statTotali.int,  color: "#3498DB" },
                  { k: "VEL", v: statTotali.vel,  color: "#2ECC71" },
                  { k: "COS", v: statTotali.cos,  color: "#E67E22" },
                  { k: "LUK", v: statTotali.luk,  color: "#9B59B6" },
                ].map(({ k, v, color }) => (
                  <View key={k} style={si.statPill}>
                    <Text style={[si.statPillKey, { color }]}>{k}</Text>
                    <Text style={si.statPillVal}>{v}</Text>
                  </View>
                ))}
              </View>

              </>
              <>
              {/* — Sezione Record — */}
              <Text style={si.sectionLabel}>📊 RECORD</Text>
              <View style={si.recordGrid}>
                <View style={si.recordCell}>
                  <Text style={si.recordIcon}>👣</Text>
                  <Text style={si.recordVal}>{p.passi ?? 0}</Text>
                  <Text style={si.recordLbl}>Passi</Text>
                </View>
                <View style={si.recordCell}>
                  <Text style={si.recordIcon}>💀</Text>
                  <Text style={si.recordVal}>{p.npc_uccisi ?? 0}</Text>
                  <Text style={si.recordLbl}>Sconfitti</Text>
                </View>
                <View style={si.recordCell}>
                  <Text style={si.recordIcon}>📜</Text>
                  <Text style={si.recordVal}>{p.quest_completate?.length ?? 0}</Text>
                  <Text style={si.recordLbl}>Quest</Text>
                </View>
                <View style={si.recordCell}>
                  <Text style={si.recordIcon}>🏆</Text>
                  <Text style={si.recordVal}>{p.tornei_vinti ?? 0}</Text>
                  <Text style={si.recordLbl}>Tornei</Text>
                </View>
              </View>

              {/* — Modalità foto — */}
              <TouchableOpacity style={[si.btnEroe, { marginBottom: 8 }]} onPress={apriFoto} accessibilityRole="button" accessibilityLabel="Apri la modalità foto">
                <Ionicons name="camera" size={norm(15)} color={GOLD} />
                <Text style={si.btnEroeTxt}>SCATTA UNA FOTO</Text>
              </TouchableOpacity>

              {/* — Bottone scheda eroe — */}
              <TouchableOpacity style={si.btnEroe} onPress={() => { setShowInfoPG(false); router.push("/menu-principale/Eroe"); }}>
                <Ionicons name="person" size={norm(13)} color={GOLD} />
                <Text style={si.btnEroeTxt}>SCHEDA COMPLETA EROE</Text>
              </TouchableOpacity>

              <Text style={si.versionTxt}>Client v{APP_VERSION}</Text>
              </>
              </DueColonne>
            </View>
          </TouchableOpacity>
          </FinestraScorrevole>
        </TouchableOpacity>
      </Modal>

      {/* ════ CONFERMA ELIMINAZIONE — da Pop-Up.tsx ════ */}
      <ConfirmPopUp
        visible={showElimina}
        titolo="CANCELLAZIONE DEFINITIVA"
        corpo="Sei sicuro di voler eliminare questo eroe? L'azione rimuoverà per sempre tutti i progressi e gli oggetti."
        labelConferma={eliminando ? "ELIMINAZIONE..." : "CONFERMA"}
        labelAnnulla="SALVA EROE"
        loading={eliminando}
        onConferma={confermaElimina}
        onAnnulla={() => setShowElimina(false)}
      />
    </View>
  );
}

const ss = StyleSheet.create({
  fullOverlay:      { flex: 1, backgroundColor: "rgba(5,5,8,0.85)", justifyContent: "flex-end" },
  container:        { backgroundColor: PANEL_BG, height: "80%", width: "100%", maxWidth: norm(640), alignSelf: "center", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" },
  header:           { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  title:            { color: GOLD, fontSize: norm(15), fontWeight: "900", letterSpacing: 1.5 },
  secTitle:         { color: PLAT, fontSize: norm(11), fontWeight: "800", marginTop: 20, marginBottom: 10, letterSpacing: 0.5, opacity: 0.9 },
  grid:             { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statBlock:        { backgroundColor: "#191A24", width: "31%", padding: 12, borderRadius: 10, alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.04)" },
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
  itemDetailCard: {
    backgroundColor: PANEL_BG, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)",
    padding: norm(20), margin: norm(20), maxWidth: norm(420), alignSelf: "center",
  },
  indagaBtn: {
    backgroundColor: "#1A1A2E", borderRadius: 10, borderWidth: 1, borderColor: GOLD + "55",
    paddingVertical: norm(12), alignItems: "center", marginTop: norm(4),
  },
  indagaBtnTxt: { color: GOLD, fontWeight: "900", fontSize: norm(13), letterSpacing: 0.5 },
  indagaResult: {
    marginTop: norm(10), backgroundColor: "#0A0A14", borderRadius: 10,
    borderWidth: 1, borderColor: "rgba(78,205,196,0.3)", padding: norm(12),
  },
  indagaResultTxt: { color: "#4ECDC4", fontSize: norm(11), lineHeight: norm(18) },
});

// Contorno scuro delle scritte, per leggerle su qualsiasi terreno
const OMBRA = { textShadowColor: "#000000", textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } };

const s = StyleSheet.create({
  safeArea: {
    backgroundColor: BG,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.04)",
    zIndex: 999,
    elevation: 999,
    paddingBottom: norm(5),
  },
  // Aspetto della barra quando sta sopra il mondo
  sopraMondo:     { position: "absolute", top: 0, right: 0, backgroundColor: "transparent", borderBottomWidth: 0, paddingBottom: 0 },
  rigaMondo:      { height: RIGA_MONDO, paddingHorizontal: norm(10), gap: norm(10) },
  centroMondo:    { maxWidth: norm(360), gap: norm(2) },
  tondoMondo:     { width: norm(40), height: norm(40), borderRadius: norm(20), backgroundColor: "rgba(10,10,15,0.82)", borderWidth: 2, borderColor: GOLD },
  lvMondo:        { color: GOLD_LIGHT, fontSize: norm(13), lineHeight: norm(16), ...OMBRA },
  expNumberMondo: { color: "#FFFFFF", fontSize: norm(12) },
  expTrackMondo:  { height: norm(11), borderRadius: norm(6), backgroundColor: "rgba(10,10,15,0.82)", borderColor: GOLD_LIGHT },
  luogoMondo:     { color: "#FFFFFF", fontSize: norm(12), lineHeight: norm(15), ...OMBRA },
  riga:   { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: norm(12), gap: norm(14) },
  centro: { flex: 1, maxWidth: norm(320), alignItems: "center", gap: norm(3) },
  iconCircle: {
    width: norm(32), height: norm(32), borderRadius: norm(16),
    backgroundColor: "#161622", alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.05)",
  },
  avatarCircle: { width: norm(32), height: norm(32), borderRadius: norm(16), backgroundColor: "#161622", borderWidth: 1, borderColor: GOLD, alignItems: "center", justifyContent: "center" },
  avatarEmoji:  { fontSize: norm(14) },
  lvLabel:      { color: GOLD, fontSize: norm(11), lineHeight: norm(13), fontWeight: "900", letterSpacing: 0.8, textAlign: "center" },
  expNumber:    { color: PLAT, fontSize: norm(10), fontWeight: "700", letterSpacing: 0.3 },
  luogo:        { flexDirection: "row", alignItems: "center", gap: norm(5), maxWidth: "100%" },
  puntoZona:    { width: norm(6), height: norm(6), borderRadius: norm(3) },
  luogoTxt:     { color: PLAT, fontSize: norm(11), lineHeight: norm(13), fontWeight: "700", letterSpacing: 0.3, flexShrink: 1 },
  expTrack: {
    width: "100%", height: norm(6), backgroundColor: "#090A0E", borderRadius: norm(3), overflow: "hidden",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.08)",
  },
  expFill: {
    height: "100%", backgroundColor: GOLD,
    shadowColor: GOLD, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 4,
  },
  expGlow: { width: "100%", height: "50%", backgroundColor: "rgba(255,255,255,0.25)", position: "absolute", top: 0 },
});

const si = StyleSheet.create({
  overlay:       { flex: 1, backgroundColor: "rgba(0,0,0,0.82)", justifyContent: "center", alignItems: "center" },
  popup:         { width: "100%", backgroundColor: "#0F0F18", borderRadius: 20, borderWidth: 1, borderColor: "rgba(230,161,92,0.25)", overflow: "hidden", paddingBottom: 18 },
  topDeco:       { height: 4, width: "100%", backgroundColor: GOLD, marginBottom: 18 },

  // — Hero header —
  heroHeader:    { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 18, marginBottom: 18 },
  avatarBig:     { width: norm(62), height: norm(62), borderRadius: norm(31), backgroundColor: "#191A24", borderWidth: 2, borderColor: GOLD, alignItems: "center", justifyContent: "center", position: "relative" },
  avatarBigEmoji:{ fontSize: norm(28) },
  lvBadge:       { position: "absolute", bottom: -norm(4), right: -norm(4), backgroundColor: GOLD, borderRadius: norm(10), paddingHorizontal: norm(6), paddingVertical: norm(2), borderWidth: 1.5, borderColor: "#0F0F18" },
  lvBadgeTxt:    { color: "#000", fontSize: norm(9), fontWeight: "900" },
  heroInfo:      { flex: 1, gap: 3 },
  pgNome:        { color: PLAT, fontSize: norm(15), fontWeight: "900", letterSpacing: 0.4 },
  pgRazza:       { color: GOLD, fontSize: norm(9), fontWeight: "700", letterSpacing: 1.5, opacity: 0.85 },
  expMini:       { height: 4, width: "100%", backgroundColor: "#1A1A26", borderRadius: 2, marginTop: 5, overflow: "hidden" },
  expMiniFill:   { height: "100%", backgroundColor: GOLD, borderRadius: 2 },
  expMiniTxt:    { color: DIM, fontSize: norm(8), marginTop: 3, fontWeight: "600" },

  // — Section label —
  sectionLabel:  { color: DIM, fontSize: norm(8), fontWeight: "900", letterSpacing: 2, paddingHorizontal: 18, marginBottom: 8 },

  // — Stats grid (pillole) —
  statsGrid:     { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingHorizontal: 18, marginBottom: 16 },
  statPill:      { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#191A24", borderRadius: norm(8), paddingHorizontal: norm(10), paddingVertical: norm(7), borderWidth: 1, borderColor: "rgba(255,255,255,0.04)", flex: 1, minWidth: "28%" },
  statPillKey:   { fontSize: norm(9), fontWeight: "900", letterSpacing: 0.5 },
  statPillVal:   { color: PLAT, fontSize: norm(13), fontWeight: "900", marginLeft: "auto" },

  // — Record grid —
  recordGrid:    { flexDirection: "row", paddingHorizontal: 18, gap: 8, marginBottom: 18 },
  recordCell:    { flex: 1, alignItems: "center", backgroundColor: "#191A24", borderRadius: norm(10), paddingVertical: norm(10), borderWidth: 1, borderColor: "rgba(255,255,255,0.03)", gap: 3 },
  recordIcon:    { fontSize: norm(16) },
  recordVal:     { color: GOLD_LIGHT, fontSize: norm(14), fontWeight: "900" },
  recordLbl:     { color: DIM, fontSize: norm(7), fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5 },

  // — Bottone —
  btnEroe:       { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, backgroundColor: "rgba(230,161,92,0.08)", marginHorizontal: 18, paddingVertical: norm(13), borderRadius: 12, borderWidth: 1, borderColor: "rgba(230,161,92,0.28)" },
  btnEroeTxt:    { color: GOLD, fontWeight: "900", fontSize: norm(11), letterSpacing: 1 },
  versionTxt:    { color: "#2A2A38", fontSize: norm(8), fontWeight: "700", textAlign: "center", marginTop: 8, letterSpacing: 0.5 },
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

// se rimosso — usa ConfirmPopUp da Pop-Up.tsx