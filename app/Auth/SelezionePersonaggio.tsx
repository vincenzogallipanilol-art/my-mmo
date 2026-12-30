import React, { useState, useEffect, useMemo, useRef } from "react";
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
import { RitrattoPersonaggio } from "@/components/UI/RitrattoPersonaggio";
import { CodiceRecupero } from "@/components/UI/CodiceRecupero";
import { SPECIE, aspettoIniziale } from "@/lib/data/aspetto";
import { ELEMENTO_POPOLO, popoloDi } from "@/lib/data/popoli";
import { CLASSI } from "@/lib/data/classi";
import { fetchMappaFromSupabase, getLuogoById } from "@/lib/data/Mappa";
import { TERRE_SELVAGGE } from "@/lib/data/alyseum";
import type { Personaggio } from "@/lib/personaggi";

const BG     = "#000000";
const GOLD   = "#D4AF37";
const PANEL  = "rgba(17, 17, 17, 0.85)";
const BORDER = "rgba(212,175,55,0.3)";
const DIM    = "#A8A39A";

// Numero massimo di slot personaggio disponibili
const MAX_SLOT = 3;

// Dice quando il personaggio ha giocato l'ultima volta, per esempio "oggi alle 18:20"
function ultimoAccesso(p: Personaggio): string {
  const ms = Math.max(p.ultima_regen_update ?? 0, p.ultima_fame_update ?? 0, p.creato_il ?? 0);
  if (!ms) return "Mai";
  const d = new Date(ms), oggi = new Date();
  const giorni = Math.round((new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  const ora = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  if (giorni <= 0) return `oggi alle ${ora}`;
  if (giorni === 1) return `ieri alle ${ora}`;
  return giorni < 7 ? `${giorni} giorni fa` : d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
}

// Ritratto dell'eroe; chi è stato creato prima del menu dell'aspetto ha quello di partenza della sua razza
function RitrattoEroe({ pg, altezza }: { pg: Personaggio; altezza: number }) {
  const specie = SPECIE[pg.id_razza];
  const aspetto = useMemo(() => pg.aspetto ?? (specie ? aspettoIniziale(specie) : {}), [pg.aspetto, specie]);
  if (!specie) return <View style={[s.senzaRitratto, { height: altezza }]}><Text style={{ fontSize: 34 }}>⚔️</Text></View>;
  return <RitrattoPersonaggio specie={specie} aspetto={aspetto} altezza={altezza} zoom={1.5} nome={pg.nome} />;
}

// Una riga "nome: valore" della card
function Dato({ nome, valore, colore = "#FFFFFF" }: { nome: string; valore: string; colore?: string }) {
  return <Text style={s.dato} numberOfLines={1}><Text style={s.datoNome}>{nome}  </Text><Text style={{ color: colore }}>{valore}</Text></Text>;
}

// Scelta dell'eroe: posti uno sotto l'altro in verticale, affiancati in orizzontale
export default function SelezionePersonaggio() {
  const insets = useSafeAreaInsets();
  const orizzontale = useOrizzontale();
  const top    = orizzontale ? insets.top + 12 : Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;
  const bot    = orizzontale ? insets.bottom : Platform.OS === "web" ? 34 : insets.bottom;

  const { personaggi, setSlotAttivo, signOut } = useAuth();
  const [caricando, setCaricando] = useState<string | null>(null);

  // Carica i luoghi, per scrivere il nome di quello in cui si trova ogni eroe
  const [, setLuoghiPronti] = useState(false);
  useEffect(() => { fetchMappaFromSupabase().then(() => setLuoghiPronti(true)); }, []);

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
                <Text style={[s.title, orizzontale && { fontSize: 24 }]}>ALYSEUM</Text>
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
                    const popolo = popoloDi(SPECIE[pg.id_razza]);
                    const luogo = getLuogoById(pg.loc_attuale)?.nome ?? (pg.loc_attuale === TERRE_SELVAGGE ? "Terre Selvagge" : "Sconosciuta");
                    return (
                      <View key={pg.id} style={[s.card, orizzontale && s.cardOrizzontale]}>
                        <View style={s.cardHeader}>
                          <View style={s.slotBadge}>
                            <Text style={s.slotNum}>{slotNum}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[s.pgNome, orizzontale && { fontSize: 15 }]} numberOfLines={1}>{pg.nome.toUpperCase()}</Text>
                            <Text style={s.pgRazza}>{pg.nome_razza}</Text>
                          </View>
                          <View style={s.lvBadge}>
                            <Text style={s.lvTxt}>Lv.{pg.livello}</Text>
                          </View>
                        </View>
                        <View style={s.identita}>
                          <View style={s.ritratto}><RitrattoEroe pg={pg} altezza={orizzontale ? 80 : 112} /></View>
                          <View style={s.dati}>
                            <Dato nome="Classe" valore={CLASSI.find((c) => c.id === pg.archetipo)?.nome ?? "Da scegliere"} />
                            {popolo && <Dato nome="Segno" valore={`${popolo.simbolo} ${popolo.segno}`} colore={GOLD} />}
                            {popolo && <Dato nome="Elemento" valore={`${ELEMENTO_POPOLO[popolo.elemento].emoji} ${popolo.elemento}`} colore={ELEMENTO_POPOLO[popolo.elemento].colore} />}
                            <Dato nome="Regione" valore={luogo} />
                          </View>
                        </View>
                        <Dato nome="Ultimo accesso" valore={ultimoAccesso(pg)} />
                        <View style={[s.statRow, orizzontale && { gap: 10 }]}>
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

              <View style={orizzontale && s.fondoOrizzontale}>
              <CodiceRecupero />

              {/* Pulsante logout in fondo */}
              <TouchableOpacity style={[s.btnEsci, { marginBottom: bot }, orizzontale && { paddingVertical: 12 }]} onPress={signOut}>
                <Text style={s.btnEsciTxt}>LOGOUT</Text>
              </TouchableOpacity>
              </View>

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
  scrollOrizzontale: { flexDirection: "row", flexGrow: 1, alignItems: "stretch", paddingVertical: 8 },
  cardOrizzontale:   { flex: 1, minWidth: 0, justifyContent: "center", padding: 10, gap: 7 },
  card:           { backgroundColor: PANEL, borderRadius: 4, borderWidth: 1, borderColor: BORDER, padding: 20, gap: 15, boxShadow: "0px 4px 10px rgba(0,0,0,0.5)" },
  cardHeader:     { flexDirection: "row", alignItems: "center", gap: 12 },
  slotBadge:      { width: 30, height: 30, backgroundColor: "rgba(212,175,55,0.1)", borderWidth: 1, borderColor: GOLD, alignItems: "center", justifyContent: "center" },
  slotNum:        { color: GOLD, fontSize: 12, fontWeight: "bold" },
  pgNome:         { color: "#FFF", fontSize: 18, fontWeight: "bold", letterSpacing: 1 },
  pgRazza:        { color: GOLD, fontSize: 12, opacity: 0.8 },
  lvBadge:        { borderLeftWidth: 1, borderLeftColor: "rgba(255,255,255,0.1)", paddingLeft: 12 },
  lvTxt:          { color: "#FFF", fontSize: 14, fontWeight: "300" },
  identita:       { flexDirection: "row", gap: 14, alignItems: "center" },
  ritratto:       { borderWidth: 1, borderColor: BORDER, backgroundColor: "rgba(0,0,0,0.45)", width: 92, alignItems: "center", overflow: "hidden" },
  senzaRitratto:  { width: 80, alignItems: "center", justifyContent: "center" },
  dati:           { flex: 1, minWidth: 0, gap: 5 },
  dato:           { fontSize: 13, lineHeight: 18 },
  datoNome:       { color: "#A8A39A", fontSize: 12 },
  statRow:        { flexDirection: "row", flexWrap: "wrap", gap: 20, paddingVertical: 5 },
  statTxt:        { color: "#CCC", fontSize: 13 },
  btnGioca:       { backgroundColor: GOLD, paddingVertical: 14, alignItems: "center", marginTop: 5 },
  btnGiocaTxt:    { color: "#000", fontWeight: "900", fontSize: 13, letterSpacing: 1 },
  cardVuota:      { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 4, borderWidth: 1, borderColor: "rgba(212,175,55,0.2)", borderStyle: "dashed", padding: 30, alignItems: "center", gap: 10 },
  plusIcon:       { color: GOLD, fontSize: 30, fontWeight: "200" },
  creaText:       { color: GOLD, fontSize: 14, fontWeight: "bold", letterSpacing: 1 },
  creaSub:        { color: DIM, fontSize: 11, textAlign: "center" },
  fondoOrizzontale: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 24, paddingBottom: 6 },
  btnEsci:        { alignItems: "center", paddingVertical: 20 },
  btnEsciTxt:     { color: "rgba(255,255,255,0.7)", fontSize: 11, letterSpacing: 2, textDecorationLine: "underline" },
});
