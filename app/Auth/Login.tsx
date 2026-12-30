import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, Pressable, ActivityIndicator,
  Platform, TextInput, KeyboardAvoidingView, ScrollView,
  ImageBackground, Animated
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottoneInstalla } from "@/components/UI/BottoneInstalla";
import { LogoGoogle } from "@/components/UI/IconeMarchio";
import { supabase, googleAttivo } from "@/lib/supabase";
import { useOrizzontale } from "@/src/schermo";

const BG    = "#0A0A0A";
const GOLD  = "#D4AF37";

// Dominio fittizio usato per costruire le email di accesso
const EMAIL_DOMAIN = "@mythica.game";

type Modalita = "home" | "accedi" | "registrati";

// Schermata di accesso e registrazione
export default function Login() {
  const insets = useSafeAreaInsets();
  const orizzontale = useOrizzontale();
  const top    = orizzontale ? insets.top + 12 : Platform.OS === "web" ? 67 : insets.top;
  const bot    = orizzontale ? insets.bottom + 12 : Platform.OS === "web" ? 34 : insets.bottom;

  const basso  = orizzontale && s.basso; // campi e pulsanti più bassi in orizzontale

  const [modalita, setModalita]   = useState<Modalita>("home");
  const [caricando, setCaricando] = useState(false);
  const [errore, setErrore]       = useState<string | null>(null);

  // Riferimento all'animazione sequenziale per poterla interrompere al dismount
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  // Valori di opacità per l'animazione fade-in sfondo e contenuto
  const fadeSfondo    = useRef(new Animated.Value(1)).current;
  const fadeContenuto = useRef(new Animated.Value(1)).current;

  // Campi form login
  const [username, setUsername]   = useState("");
  const [password, setPassword]   = useState("");

  // Campi form registrazione
  const [regUsername, setRegUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConferma, setRegConferma] = useState("");

  // Avvia l'animazione sequenziale sfondo → UI al mount; la ferma al dismount
  useEffect(() => {
    animRef.current = Animated.sequence([
      Animated.timing(fadeSfondo, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: false,
      }),
      Animated.timing(fadeContenuto, {
        toValue: 1,
        duration: 800,
        useNativeDriver: false,
      }),
    ]);
    animRef.current.start();

    // Cleanup: ferma l'animazione se il componente viene smontato prima del completamento
    return () => {
      animRef.current?.stop();
    };
  }, []);

  // Mostra il motivo se Google o Supabase rimandano indietro con un errore
  useEffect(() => {
    supabase.auth.initialize().then(({ error }) => {
      if (error) setErrore("Accesso con Google non riuscito: " + error.message);
    });
  }, []);

  // Costruisce l'email di accesso dal nome utente usando il dominio condiviso
  function buildEmail(username: string): string {
    return username.trim().toLowerCase() + EMAIL_DOMAIN;
  }

  // Accesso con Google (solo web, richiede il provider attivo su Supabase)
  async function accediGoogle() {
    setErrore(null);
    if (Platform.OS !== "web") { setErrore("Accesso con Google disponibile solo sul web."); return; }
    setCaricando(true);
    try {
      if (!(await googleAttivo())) { setErrore("Accesso con Google non ancora attivo: usa Accedi o Registrati."); return; }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + "/my-mmo/" },
      });
      if (error) setErrore(error.message);
    } catch {
      setErrore("Connessione non riuscita, riprova.");
    } finally {
      setCaricando(false);
    }
  }

  // Accesso tramite username e password con email sintetica
  async function accediConUsername() {
    const u = username.trim();
    if (!u || !password) { setErrore("Dati mancanti."); return; }
    setErrore(null);
    setCaricando(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: buildEmail(u), password });
      if (error) setErrore(error.code === "invalid_credentials" ? "Credenziali errate." : error.message);
    } finally {
      setCaricando(false);
    }
  }

  // Registrazione: la funzione mmo-registra crea l'account già confermato, poi si accede
  async function registrati() {
    const u = regUsername.trim();
    if (!/^[A-Za-z0-9._-]{6,30}$/.test(u)) { setErrore("Username: da 6 a 30 lettere, numeri, punto, - o _."); return; }
    if (regPassword.length < 6) { setErrore("La password deve avere almeno 6 caratteri."); return; }
    if (regPassword !== regConferma) { setErrore("Le password non coincidono."); return; }
    setErrore(null);
    setCaricando(true);
    try {
      const { data, error } = await supabase.functions.invoke("mmo-registra", {
        body: { username: u, password: regPassword },
      });
      if (error || !data?.ok) {
        const dettaglio = await (error as any)?.context?.json?.().catch(() => null);
        setErrore(dettaglio?.errore ?? data?.errore ?? "Registrazione non riuscita, riprova.");
        return;
      }
      const accesso = await supabase.auth.signInWithPassword({ email: buildEmail(u), password: regPassword });
      if (accesso.error) setErrore(accesso.error.message);
    } finally {
      setCaricando(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {/* Sfondo animato con fade-in */}
      <Animated.View style={{ flex: 1, backgroundColor: BG, opacity: fadeSfondo }}>
        <ImageBackground
          source={require("../../attached_assets/Login.png")}
          style={s.background}
          resizeMode="cover"
        >
          <View style={s.darkOverlay}>

            {/* Contenuto UI con fade-in ritardato */}
            <Animated.View style={{ flex: 1, opacity: fadeContenuto }}>
              <ScrollView
                contentContainerStyle={[s.scrollContent, { paddingTop: top, paddingBottom: bot }, orizzontale && s.scrollOrizzontale]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Logo e titolo */}
                <View style={[s.logoArea, orizzontale && { flex: 1 }]}>
                  <Text style={[s.title, orizzontale && s.titleOrizzontale]}>ALYSIUM</Text>
                  <Text style={s.sub}>Le tue scelte, il tuo MMO.</Text>
                  <Text style={s.tags}>Esplora  •  Combatti  •  Commercia</Text>
                </View>

                <View style={[s.btnArea, orizzontale && { flex: 1, gap: 10 }]}>
                  {/* Messaggio di errore */}
                  {errore && (
                    <View style={s.errBox}><Text style={s.errTxt}>{errore}</Text></View>
                  )}

                  {/* Schermata principale: Google + accedi + registrati */}
                  {modalita === "home" && (
                    <>
                      <Pressable style={[s.btnGoogle, basso]} onPress={accediGoogle} disabled={caricando}>
                        {caricando ? <ActivityIndicator color={GOLD} /> : (
                          <View style={s.btnGoogleRiga}>
                            <LogoGoogle />
                            <Text style={s.btnGoogleTxt}>Continua con Google</Text>
                          </View>
                        )}
                      </Pressable>
                      <View style={s.orRow}>
                        <View style={s.orLine} />
                        <Text style={s.orTxt}>OPPURE</Text>
                        <View style={s.orLine} />
                      </View>
                      <Pressable style={[s.btnSecondary, basso]} onPress={() => setModalita("accedi")}>
                        <Text style={s.btnSecondaryTxt}>Accedi</Text>
                      </Pressable>
                      <Pressable style={[s.btnPrimary, basso]} onPress={() => setModalita("registrati")}>
                        <Text style={s.btnPrimaryTxt}>Registrati</Text>
                      </Pressable>
                    </>
                  )}

                  {/* Form di accesso */}
                  {modalita === "accedi" && (
                    <>
                      <Text style={s.formTitle}>ACCEDI</Text>
                      <TextInput
                        style={[s.input, basso]}
                        placeholder="Username"
                        placeholderTextColor="#888"
                        value={username}
                        onChangeText={setUsername}
                        autoCapitalize="none"
                      />
                      <TextInput
                        style={[s.input, basso]}
                        placeholder="Password"
                        placeholderTextColor="#888"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                      />
                      <Pressable style={[s.btnPrimary, basso]} onPress={accediConUsername} disabled={caricando}>
                        {caricando ? <ActivityIndicator color={GOLD} /> : <Text style={s.btnPrimaryTxt}>Entra</Text>}
                      </Pressable>
                      <Pressable style={s.backBtn} onPress={() => setModalita("home")}>
                        <Text style={s.backBtnTxt}>← Indietro</Text>
                      </Pressable>
                    </>
                  )}

                  {/* Form di registrazione */}
                  {modalita === "registrati" && (
                    <>
                      <Text style={s.formTitle}>CREA ACCOUNT</Text>
                      <TextInput
                        style={[s.input, basso]}
                        placeholder="Username"
                        placeholderTextColor="#888"
                        value={regUsername}
                        onChangeText={setRegUsername}
                        autoCapitalize="none"
                      />
                      <TextInput
                        style={[s.input, basso]}
                        placeholder="Password"
                        placeholderTextColor="#888"
                        value={regPassword}
                        onChangeText={setRegPassword}
                        secureTextEntry
                      />
                      <TextInput
                        style={[s.input, basso]}
                        placeholder="Conferma Password"
                        placeholderTextColor="#888"
                        value={regConferma}
                        onChangeText={setRegConferma}
                        secureTextEntry
                      />
                      <Pressable style={[s.btnPrimary, basso]} onPress={registrati} disabled={caricando}>
                        {caricando ? <ActivityIndicator color={GOLD} /> : <Text style={s.btnPrimaryTxt}>Crea Account</Text>}
                      </Pressable>
                      <Pressable style={s.backBtn} onPress={() => setModalita("home")}>
                        <Text style={s.backBtnTxt}>← Indietro</Text>
                      </Pressable>
                    </>
                  )}
                </View>


                {/* Versione app */}
                <Text style={[s.ver, orizzontale && s.verOrizzontale]}>Alysium  v1.0</Text>
              </ScrollView>
            </Animated.View>

          </View>
        </ImageBackground>
      </Animated.View>
      {/* Installazione, in alto a destra */}
      <BottoneInstalla />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  background:    { flex: 1, backgroundColor: BG },
  darkOverlay:   { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  scrollContent: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, gap: 40 },
  scrollOrizzontale: { flexDirection: "row", gap: 24 },
  titleOrizzontale:  { fontSize: 38, letterSpacing: 6 },
  verOrizzontale:    { position: "absolute", left: 24, bottom: 12 },
  basso:         { height: 46 },
  logoArea:      { alignItems: "center", gap: 10 },
  title:         { color: GOLD, fontSize: 52, fontWeight: "300", letterSpacing: 10, textShadowColor: "black", textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 10 },
  sub:           { color: "rgba(255,255,255,0.75)", fontSize: 13, letterSpacing: 2 },
  tags:          { color: "rgba(255,255,255,0.45)", fontSize: 11, letterSpacing: 1, marginTop: 4 },
  btnArea:       { width: "100%", maxWidth: 420, gap: 14 },
  formTitle:     { color: GOLD, fontSize: 20, fontWeight: "300", letterSpacing: 6, textAlign: "center", marginBottom: 4 },
  input:         { width: "100%", height: 56, borderWidth: 1, borderColor: GOLD + "80", backgroundColor: "rgba(0,0,0,0.8)", color: "#fff", paddingHorizontal: 16 },
  errBox:        { borderWidth: 1, borderColor: "rgba(239,68,68,0.4)", backgroundColor: "rgba(0,0,0,0.85)", padding: 10 },
  errTxt:        { color: "#F87171", fontSize: 12, textAlign: "center" },
  btnGoogle:     { width: "100%", height: 56, borderWidth: 1, borderColor: GOLD + "80", backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  btnGoogleRiga: { flexDirection: "row", alignItems: "center", gap: 12 },
  btnGoogleTxt:  { color: "#fff", fontSize: 15, letterSpacing: 1 },
  orRow:         { flexDirection: "row", alignItems: "center", gap: 12 },
  orLine:        { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.2)" },
  orTxt:         { color: "rgba(255,255,255,0.5)", fontSize: 11, letterSpacing: 2 },
  btnSecondary:  { width: "100%", height: 56, borderWidth: 1, borderColor: "rgba(255,255,255,0.4)", alignItems: "center", justifyContent: "center" },
  btnSecondaryTxt: { color: "#fff", fontSize: 16, letterSpacing: 2 },
  btnPrimary:    { width: "100%", height: 56, borderWidth: 2, borderColor: GOLD, backgroundColor: "rgba(212,175,55,0.1)", alignItems: "center", justifyContent: "center" },
  btnPrimaryTxt: { color: GOLD, fontSize: 16, letterSpacing: 2, fontWeight: "bold" },
  backBtn:       { alignItems: "center", paddingVertical: 10 },
  backBtnTxt:    { color: "rgba(255,255,255,0.6)", fontSize: 13 },
  ver:           { color: "rgba(255,255,255,0.3)", fontSize: 10, letterSpacing: 1 },
});