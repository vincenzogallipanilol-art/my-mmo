import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, Pressable, ActivityIndicator,
  Platform, TextInput, KeyboardAvoidingView, ScrollView,
  ImageBackground, Animated
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LogoGioco } from "@/components/UI/LogoGioco";
import { BottoneInstalla } from "@/components/UI/BottoneInstalla";
import { LogoGoogle } from "@/components/UI/IconeMarchio";
import { supabase, googleAttivo } from "@/lib/supabase";
import { useOrizzontale } from "@/src/schermo";
import { Ionicons } from "@expo/vector-icons";
import { StrisciaRazze } from "@/components/UI/EsploraRazze";
import { recuperaPassword } from "@/lib/sociale";

const BG    = "#0A0A0A";
const GOLD  = "#D4AF37";

// Dominio fittizio usato per costruire le email di accesso
const EMAIL_DOMAIN = "@mythica.game";

type Modalita = "home" | "accedi" | "registrati" | "recupero";

// Regole di username e password: le stesse controllate dal server
const REGOLE_USERNAME: [string, (v: string) => boolean][] = [
  ["Da 6 a 30 caratteri", (v) => v.length >= 6 && v.length <= 30],
  ["Solo lettere, numeri, punto, - e _", (v) => /^[A-Za-z0-9._-]+$/.test(v)],
];
const REGOLE_PASSWORD: [string, (v: string) => boolean][] = [["Da 6 a 72 caratteri", (v) => v.length >= 6 && v.length <= 72]];

// Elenco dei requisiti: ognuno diventa verde quando è rispettato
function Requisiti({ regole, valore }: { regole: [string, (v: string) => boolean][]; valore: string }) {
  return (
    <View style={s.requisiti}>
      {regole.map(([testo, vale]) => {
        const ok = vale(valore);
        return (
          <View key={testo} style={s.requisito}>
            <Ionicons name={ok ? "checkmark-circle" : "ellipse-outline"} size={14} color={ok ? "#6FD48F" : "#B8B0A2"} />
            <Text style={[s.requisitoTxt, ok && { color: "#6FD48F" }]}>{testo}</Text>
          </View>
        );
      })}
    </View>
  );
}

// Campo password con l'occhio per mostrarla o nasconderla
function CampoPassword({ valore, cambia, testo, basso, invia }: { valore: string; cambia: (v: string) => void; testo: string; basso: object | false; invia?: () => void }) {
  const [visibile, setVisibile] = useState(false);
  return (
    <View>
      <TextInput style={[s.input, basso, { paddingRight: 52 }]} placeholder={testo} accessibilityLabel={testo} placeholderTextColor="#B8B0A2" value={valore} onChangeText={cambia} secureTextEntry={!visibile} autoCapitalize="none" onSubmitEditing={invia} />
      <Pressable style={s.occhio} onPress={() => setVisibile(!visibile)} accessibilityRole="button" accessibilityLabel={visibile ? "Nascondi la password" : "Mostra la password"}>
        <Ionicons name={visibile ? "eye-off-outline" : "eye-outline"} size={20} color="#D8D2C6" />
      </Pressable>
    </View>
  );
}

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

  // Campi form recupero password
  const [recUsername, setRecUsername] = useState("");
  const [recCodice, setRecCodice]     = useState("");
  const [recPassword, setRecPassword] = useState("");
  const [recConferma, setRecConferma] = useState("");

  // Passa a un altro modulo e toglie l'errore di quello precedente
  function vai(m: Modalita) { setErrore(null); setModalita(m); }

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
    if (!REGOLE_PASSWORD.every(([, vale]) => vale(regPassword))) { setErrore("La password deve avere da 6 a 72 caratteri."); return; }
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

  // Recupero: cambia la password con il codice, poi entra
  async function recupera() {
    const u = recUsername.trim();
    if (!u || !recCodice.trim()) { setErrore("Scrivi username e codice di recupero."); return; }
    if (!REGOLE_PASSWORD.every(([, vale]) => vale(recPassword))) { setErrore("La password deve avere da 6 a 72 caratteri."); return; }
    if (recPassword !== recConferma) { setErrore("Le password non coincidono."); return; }
    setErrore(null);
    setCaricando(true);
    try {
      const motivo = await recuperaPassword(u, recCodice, recPassword);
      if (motivo) { setErrore(motivo); return; }
      const accesso = await supabase.auth.signInWithPassword({ email: buildEmail(u), password: recPassword });
      if (accesso.error) setErrore(accesso.error.message);
    } catch {
      setErrore("Connessione non riuscita, riprova.");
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
                  <LogoGioco lato={orizzontale ? 150 : 210} />
                  <Text style={[s.title, orizzontale && s.titleOrizzontale]}>ALYSEUM</Text>
                  <Text style={s.sub}>Le tue scelte, il tuo MMO.</Text>
                  <Text style={s.tags}>Esplora  •  Combatti  •  Commercia</Text>
                </View>

                <View style={[s.btnArea, orizzontale && { flex: 1, gap: 10, padding: 14 }]}>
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
                      <Pressable style={[s.btnSecondary, basso]} onPress={() => vai("accedi")}>
                        <Text style={s.btnSecondaryTxt}>Accedi</Text>
                      </Pressable>
                      <Pressable style={[s.btnPrimary, basso]} onPress={() => vai("registrati")}>
                        <Text style={s.btnPrimaryTxt}>Registrati</Text>
                      </Pressable>
                      <StrisciaRazze />
                    </>
                  )}

                  {/* Form di accesso */}
                  {modalita === "accedi" && (
                    <>
                      <Text style={s.formTitle}>ACCEDI</Text>
                      <TextInput
                        style={[s.input, basso]}
                        placeholder="Username"
                        accessibilityLabel="Username" placeholderTextColor="#B8B0A2"
                        value={username}
                        onChangeText={setUsername}
                        autoCapitalize="none"
                      />
                      <CampoPassword valore={password} cambia={setPassword} testo="Password" basso={basso} invia={accediConUsername} />
                      <Pressable style={[s.btnPrimary, basso]} onPress={accediConUsername} disabled={caricando}>
                        {caricando ? <ActivityIndicator color={GOLD} /> : <Text style={s.btnPrimaryTxt}>Entra</Text>}
                      </Pressable>
                      <Pressable style={s.backBtn} onPress={() => { setRecUsername(username); vai("recupero"); }}>
                        <Text style={[s.backBtnTxt, { color: GOLD }]}>Password dimenticata?</Text>
                      </Pressable>
                      <Pressable style={s.backBtn} onPress={() => vai("home")}>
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
                        accessibilityLabel="Username" placeholderTextColor="#B8B0A2"
                        value={regUsername}
                        onChangeText={setRegUsername}
                        autoCapitalize="none"
                      />
                      <Requisiti regole={REGOLE_USERNAME} valore={regUsername.trim()} />
                      <CampoPassword valore={regPassword} cambia={setRegPassword} testo="Password" basso={basso} />
                      <Requisiti regole={REGOLE_PASSWORD} valore={regPassword} />
                      <CampoPassword valore={regConferma} cambia={setRegConferma} testo="Conferma password" basso={basso} invia={registrati} />
                      <Requisiti regole={[["Le due password sono uguali", (v) => v.length > 0 && v === regPassword]]} valore={regConferma} />
                      <Pressable style={[s.btnPrimary, basso]} onPress={registrati} disabled={caricando}>
                        {caricando ? <ActivityIndicator color={GOLD} /> : <Text style={s.btnPrimaryTxt}>Crea Account</Text>}
                      </Pressable>
                      <Pressable style={s.backBtn} onPress={() => vai("home")}>
                        <Text style={s.backBtnTxt}>← Indietro</Text>
                      </Pressable>
                    </>
                  )}

                  {/* Recupero della password con il codice */}
                  {modalita === "recupero" && (
                    <>
                      <Text style={s.formTitle}>NUOVA PASSWORD</Text>
                      <Text style={s.aiuto}>Serve il codice di recupero creato nella schermata degli eroi. Se entri con Google la password non serve: usa "Continua con Google".</Text>
                      <TextInput style={[s.input, basso]} placeholder="Username" accessibilityLabel="Username" placeholderTextColor="#B8B0A2" value={recUsername} onChangeText={setRecUsername} autoCapitalize="none" />
                      <TextInput style={[s.input, basso]} placeholder="Codice di recupero" accessibilityLabel="Codice di recupero" placeholderTextColor="#B8B0A2" value={recCodice} onChangeText={setRecCodice} autoCapitalize="characters" />
                      <CampoPassword valore={recPassword} cambia={setRecPassword} testo="Nuova password" basso={basso} />
                      <Requisiti regole={REGOLE_PASSWORD} valore={recPassword} />
                      <CampoPassword valore={recConferma} cambia={setRecConferma} testo="Conferma password" basso={basso} invia={recupera} />
                      <Pressable style={[s.btnPrimary, basso]} onPress={recupera} disabled={caricando}>
                        {caricando ? <ActivityIndicator color={GOLD} /> : <Text style={s.btnPrimaryTxt}>Cambia password</Text>}
                      </Pressable>
                      <Pressable style={s.backBtn} onPress={() => vai("accedi")}>
                        <Text style={s.backBtnTxt}>← Indietro</Text>
                      </Pressable>
                    </>
                  )}
                </View>

                {/* Versione app */}
                <Text style={[s.ver, orizzontale && s.verOrizzontale]}>Alyseum  v1.0</Text>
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
  scrollContent: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, gap: 24 },
  scrollOrizzontale: { flexDirection: "row", gap: 24 },
  titleOrizzontale:  { fontSize: 38, letterSpacing: 6 },
  verOrizzontale:    { position: "absolute", left: 24, bottom: 12 },
  basso:         { height: 46 },
  logoArea:      { alignItems: "center", gap: 10 },
  title:         { color: GOLD, fontSize: 52, fontWeight: "300", letterSpacing: 10, textShadowColor: "black", textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 10 },
  sub:           { color: "rgba(255,255,255,0.75)", fontSize: 13, letterSpacing: 2 },
  tags:          { color: "rgba(255,255,255,0.8)", fontSize: 12, letterSpacing: 1, marginTop: 4 },
  btnArea:       { width: "100%", maxWidth: 420, gap: 12, padding: 18, borderRadius: 10, borderWidth: 1, borderColor: "rgba(212,175,55,0.35)", backgroundColor: "rgba(5,5,8,0.82)" },
  formTitle:     { color: GOLD, fontSize: 20, fontWeight: "300", letterSpacing: 6, textAlign: "center", marginBottom: 4 },
  input:         { width: "100%", height: 56, borderWidth: 1, borderColor: GOLD + "80", backgroundColor: "rgba(0,0,0,0.8)", color: "#fff", paddingHorizontal: 16 },
  occhio:        { position: "absolute", right: 0, top: 0, bottom: 0, width: 48, alignItems: "center", justifyContent: "center" },
  requisiti:     { gap: 3, marginTop: -6 },
  requisito:     { flexDirection: "row", alignItems: "center", gap: 6 },
  requisitoTxt:  { color: "#D8D2C6", fontSize: 12 },
  aiuto:         { color: "#D8D2C6", fontSize: 13, lineHeight: 18, textAlign: "center" },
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
  backBtnTxt:    { color: "rgba(255,255,255,0.8)", fontSize: 13 },
  ver:           { color: "rgba(255,255,255,0.3)", fontSize: 10, letterSpacing: 1 },
});