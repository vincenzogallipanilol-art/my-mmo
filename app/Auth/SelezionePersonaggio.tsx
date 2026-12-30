import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Platform, ActivityIndicator, ImageBackground, Animated, Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";
import { BottoneInstalla } from "@/components/UI/BottoneInstalla";
import { useOrizzontale } from "@/src/schermo";
import { calcolaStatTotali } from "@/components/Condivisi/Formulario";

const BG     = "#000000";
const GOLD   = "#D4AF37";
const PANEL  = "rgba(17, 17, 17, 0.85)";
const BORDER = "rgba(212,175,55,0.3)";
const DIM    = "#888";

// Numero massimo di slot personaggio disponibili
const MAX_SLOT = 3;

// Scelta dell'eroe: posti uno sotto l'altro in verticale, affiancati in orizzontale
export default function SelezionePersonaggio() {
  const insets = useSafeAreaInsets();
  const orizzontale = useOrizzontale();
  const top    = orizzontale ? insets.top + 12 : Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;
  const bot    = orizzontale ? insets.bottom : Platform.OS === "web" ? 34 : insets.bottom;

  const { personaggi, setSlotAttivo, signOut } = useAuth();
  const [caricando, setCaricando] = useState<string | null>(null);

  // Riferimento all'animazione per poterla fermare al dismount
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  // Valori di opacità per il fade-in sfondo e contenuto
  const fadeSfondo    = useRef(new Animated.Value(0)).current;
  const fadeContenuto = useRef(new Animated.Value(0)).current;

  // Avvia la sequenza di animazione al mount e la pulisce al dismount
  useEffect(() => {
    animRef.current = Animated.sequence([
      Animated.timing(fadeSfondo, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: false,
      }),
      Animated.timing(fadeContenuto, {
        toValue: 1,
        duration: 600,
        useNativeDriver: false,
      }),
    ]);
    animRef.current.start();

    return () => {
      animRef.current?.stop();
    };
  }, []);

  // Seleziona un personaggio per lo slot attivo e naviga alla Home
  async function seleziona(pgId: string) {
    setCaricando(pgId);
    try {
      await setSlotAttivo(pgId);
      router.replace("/menu-principale/Home");
    } catch (e: unknown) {
      // Mostra un alert in caso di errore durante la selezione
      Alert.alert("Errore", e instanceof Error ? e.message : "Impossibile selezionare il personaggio.");
    } finally {
      setCaricando(null);
    }
  }

  // Costruisce l'array di slot (occupati o vuoti) fino a MAX_SLOT
  const slots = Array.from({ length: MAX_SLOT }, (_, i) => personaggi[i] ?? null);

  return (
    <View style={s.mainContainer}>
      <Animated.View style={{ flex: 1, opacity: fadeSfondo }}>
        <ImageBackground
          source={require("../../attached_assets/Login.png")}
          style={s.backgroundImage}
          resizeMode="cover"
        >
          <View style={s.darkOverlay}>
            <Animated.View style={{ flex: 1, opacity: fadeContenuto }}>

              {/* Header con titolo gioco */}
              <View style={[s.header, { paddingTop: top }, orizzontale && { paddingBottom: 10 }]}>
                <Text style={[s.title, orizzontale && { fontSize: 24 }]}>ALYSIUM</Text>
                <Text style={s.sub}>Scegli il tuo Eroe</Text>
              </View>

              {/* Lista slot personaggi */}
              <ScrollView contentContainerStyle={[s.scroll, orizzontale && s.scrollOrizzontale, orizzontale && { paddingLeft: insets.left + 24, paddingRight: insets.right + 24 }]} showsVerticalScrollIndicator={false}>
                {slots.map((pg, idx) => {
                  const slotNum = idx + 1;

                  // Slot occupato: mostra i dati del personaggio
                  if (pg) {
                    const loading = caricando === pg.id;
                    const tot = calcolaStatTotali(pg);
                    return (
                      <View key={pg.id} style={[s.card, orizzontale && s.cardOrizzontale]}>
                        <View style={s.cardHeader}>
                          <View style={s.slotBadge}>
                            <Text style={s.slotNum}>{slotNum}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[s.pgNome, orizzontale && { fontSize: 15 }]} numberOfLines={orizzontale ? 1 : undefined}>{pg.nome.toUpperCase()}</Text>
                            <Text style={s.pgRazza}>{pg.nome_razza}</Text>
                          </View>
                          <View style={s.lvBadge}>
                            <Text style={s.lvTxt}>Lv.{pg.livello}</Text>
                          </View>
                        </View>
                        <View style={s.statRow}>
                          <Text style={s.statTxt}>❤️ {Math.round(pg.hp ?? tot.hp_max)} / {tot.hp_max}</Text>
                          <Text style={s.statTxt}>⚡ {Math.round(pg.vigore ?? tot.vigore_max)} / {tot.vigore_max}</Text>
                          <Text style={s.statTxt}>💧 {Math.round(pg.mana ?? tot.mana_max)} / {tot.mana_max}</Text>
                        </View>
                        <TouchableOpacity
                          style={[s.btnGioca, (loading || caricando !== null) && { opacity: 0.6 }]}
                          onPress={() => seleziona(pg.id)}
                          disabled={caricando !== null}
                        >
                          {loading
                            ? <ActivityIndicator color="#000" />
                            : <Text style={s.btnGiocaTxt}>ENTRA NEL MONDO</Text>
                          }
                        </TouchableOpacity>
                      </View>
                    );
                  }

                  // Slot vuoto: bottone per creare nuovo personaggio
                  return (
                    <TouchableOpacity
                      key={`vuoto-${slotNum}`}
                      style={[s.cardVuota, orizzontale && s.cardOrizzontale]}
                      onPress={() => router.push({ pathname: "/Auth/CreazionePersonaggio", params: { slot: slotNum } })}
                      disabled={caricando !== null}
                    >
                      <Text style={s.plusIcon}>+</Text>
                      <Text style={s.creaText}>SLOT {slotNum} LIBERO</Text>
                      <Text style={s.creaSub}>Tocca per creare un nuovo personaggio</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Pulsante logout in fondo */}
              <TouchableOpacity style={[s.btnEsci, { marginBottom: bot }, orizzontale && { paddingVertical: 12 }]} onPress={signOut}>
                <Text style={s.btnEsciTxt}>LOGOUT</Text>
              </TouchableOpacity>

            </Animated.View>
          </View>
        </ImageBackground>
      </Animated.View>
      {/* Installazione, in alto a destra */}
      <BottoneInstalla />
    </View>
  );
}

const s = StyleSheet.create({
  mainContainer:  { flex: 1, backgroundColor: "#000" },
  backgroundImage:{ flex: 1 },
  darkOverlay:    { flex: 1, backgroundColor: "rgba(0,0,0,0.7)" },
  header:         { alignItems: "center", paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: "rgba(212,175,55,0.2)" },
  title:          { color: GOLD, fontSize: 32, fontWeight: "300", letterSpacing: 8 },
  sub:            { color: DIM, fontSize: 12, letterSpacing: 3, marginTop: 4, textTransform: "uppercase" },
  scroll:         { padding: 24, gap: 16, paddingBottom: 100 },
  scrollOrizzontale: { flexDirection: "row", flexGrow: 1, alignItems: "stretch", paddingVertical: 14 },
  cardOrizzontale:   { flex: 1, justifyContent: "center", padding: 14 },
  card:           { backgroundColor: PANEL, borderRadius: 4, borderWidth: 1, borderColor: BORDER, padding: 20, gap: 15, boxShadow: "0px 4px 10px rgba(0,0,0,0.5)" },
  cardHeader:     { flexDirection: "row", alignItems: "center", gap: 12 },
  slotBadge:      { width: 30, height: 30, backgroundColor: "rgba(212,175,55,0.1)", borderWidth: 1, borderColor: GOLD, alignItems: "center", justifyContent: "center" },
  slotNum:        { color: GOLD, fontSize: 12, fontWeight: "bold" },
  pgNome:         { color: "#FFF", fontSize: 18, fontWeight: "bold", letterSpacing: 1 },
  pgRazza:        { color: GOLD, fontSize: 12, opacity: 0.8 },
  lvBadge:        { borderLeftWidth: 1, borderLeftColor: "rgba(255,255,255,0.1)", paddingLeft: 12 },
  lvTxt:          { color: "#FFF", fontSize: 14, fontWeight: "300" },
  statRow:        { flexDirection: "row", gap: 20, paddingVertical: 5 },
  statTxt:        { color: "#CCC", fontSize: 13 },
  btnGioca:       { backgroundColor: GOLD, paddingVertical: 14, alignItems: "center", marginTop: 5 },
  btnGiocaTxt:    { color: "#000", fontWeight: "900", fontSize: 13, letterSpacing: 1 },
  cardVuota:      { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 4, borderWidth: 1, borderColor: "rgba(212,175,55,0.2)", borderStyle: "dashed", padding: 30, alignItems: "center", gap: 10 },
  plusIcon:       { color: GOLD, fontSize: 30, fontWeight: "200" },
  creaText:       { color: GOLD, fontSize: 14, fontWeight: "bold", letterSpacing: 1 },
  creaSub:        { color: DIM, fontSize: 11, textAlign: "center" },
  btnEsci:        { alignItems: "center", paddingVertical: 20 },
  btnEsciTxt:     { color: "rgba(255,255,255,0.4)", fontSize: 11, letterSpacing: 2, textDecorationLine: "underline" },
});
