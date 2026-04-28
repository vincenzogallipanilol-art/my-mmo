// ============================================================
// FILE: app/Login.tsx
// SOSTITUISCE completamente il file esistente
// ============================================================

import React, { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, ActivityIndicator,
  Platform, TextInput, KeyboardAvoidingView, ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  GoogleAuthProvider, signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { auth, firebaseConfigured } from "@/lib/firebase";
import * as WebBrowser from "expo-web-browser";

WebBrowser.maybeCompleteAuthSession();

const GOLD = "#D4AF37";
const BG   = "#000000";

type Modalita = "home" | "accedi" | "registrati";

export default function Login() {
  const insets = useSafeAreaInsets();
  const top    = Platform.OS === "web" ? 67 : insets.top;
  const bot    = Platform.OS === "web" ? 34 : insets.bottom;

  const [modalita, setModalita]             = useState<Modalita>("home");
  const [caricando, setCaricando]           = useState(false);
  const [errore, setErrore]                 = useState<string | null>(null);

  // Campi accedi
  const [username, setUsername]             = useState("");
  const [password, setPassword]             = useState("");

  // Campi registrati
  const [regUsername, setRegUsername]       = useState("");
  const [regPassword, setRegPassword]       = useState("");
  const [regConferma, setRegConferma]       = useState("");

  // ── Google ──────────────────────────────────────────────
  async function accediGoogle() {
    if (!firebaseConfigured) {
      setErrore("Firebase non configurato. Imposta i segreti EXPO_PUBLIC_FIREBASE_*.");
      return;
    }
    setErrore(null);
    setCaricando(true);
    try {
      if (Platform.OS === "web") {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      } else {
        setErrore("Google Sign-In nativo: scansiona il QR con Expo Go.");
        setCaricando(false);
      }
    } catch (e: unknown) {
      setErrore(e instanceof Error ? e.message : "Errore Google. Riprova.");
    } finally {
      setCaricando(false);
    }
  }

  // ── Accedi con username ──────────────────────────────────
  async function accediConUsername() {
    if (!firebaseConfigured) { setErrore("Firebase non configurato."); return; }
    const u = username.trim().toLowerCase();
    if (!u || !password) { setErrore("Inserisci username e password."); return; }
    setErrore(null);
    setCaricando(true);
    try {
      const email = u + "@mythica.game";
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setErrore("Username o password errati.");
    } finally {
      setCaricando(false);
    }
  }

  // ── Registrati ───────────────────────────────────────────
  async function registrati() {
    if (!firebaseConfigured) { setErrore("Firebase non configurato."); return; }
    const u = regUsername.trim();

    if (u.length < 6)            { setErrore("Username: minimo 6 caratteri."); return; }
    if (/\s/.test(u))            { setErrore("Username: niente spazi."); return; }
    if (regPassword.length < 8)  { setErrore("Password: minimo 8 caratteri."); return; }
    if (!/[A-Z]/.test(regPassword)) { setErrore("Password: almeno 1 lettera maiuscola."); return; }
    if (!/[!@#$%^&*()\-_=+\[\]{};':"\\|,.<>/?]/.test(regPassword)) {
      setErrore("Password: almeno 1 carattere speciale."); return;
    }
    if (regPassword !== regConferma) { setErrore("Le password non corrispondono."); return; }

    setErrore(null);
    setCaricando(true);
    try {
      const email = u.toLowerCase() + "@mythica.game";
      const cred  = await createUserWithEmailAndPassword(auth, email, regPassword);
      await updateProfile(cred.user, { displayName: u });
      // onAuthStateChanged in AuthContext gestisce il redirect
    } catch (e: unknown) {
      if (e instanceof Error && (e as any).code === "auth/email-already-in-use") {
        setErrore("Username già in uso. Scegline un altro.");
      } else {
        setErrore(e instanceof Error ? e.message : "Errore registrazione.");
      }
    } finally {
      setCaricando(false);
    }
  }

  function tornaHome() {
    setModalita("home");
    setErrore(null);
    setUsername(""); setPassword("");
    setRegUsername(""); setRegPassword(""); setRegConferma("");
  }

  // ── RENDER ───────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: BG }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[s.scrollContent, { paddingTop: top, paddingBottom: bot }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo — sempre visibile */}
        <View style={s.logoArea}>
          <Text style={s.title}>MYTHICA</Text>
          <Text style={s.sub}>A Fantasy MMO Experience</Text>
          <View style={s.hardcoreBadge}>
            <Text style={s.hardcoreTxt}>⚠ HARDCORE MODE</Text>
          </View>
          <Text style={s.tags}>Full Loot  •  Survival  •  Real-Time Economy</Text>
        </View>

        <View style={s.btnArea}>

          {/* Avviso Firebase non configurato */}
          {!firebaseConfigured && (
            <View style={s.configBox}>
              <Text style={s.configTxt}>⚙  Firebase non configurato</Text>
              <Text style={s.configSub}>
                Imposta i segreti EXPO_PUBLIC_FIREBASE_* nel pannello Secrets di Replit e riavvia.
              </Text>
            </View>
          )}

          {/* Messaggio errore */}
          {errore && (
            <View style={s.errBox}>
              <Text style={s.errTxt}>{errore}</Text>
            </View>
          )}

          {/* ── MODALITÀ HOME ── */}
          {modalita === "home" && (
            <>
              <Pressable
                style={({ pressed }) => [s.btnGoogle, pressed && { opacity: 0.75 }]}
                onPress={accediGoogle}
                disabled={caricando}
              >
                {caricando
                  ? <ActivityIndicator color={GOLD} />
                  : <>
                      <Text style={s.googleG}>G</Text>
                      <Text style={s.btnGoogleTxt}>Continua con Google</Text>
                    </>
                }
              </Pressable>

              <View style={s.orRow}>
                <View style={s.orLine} />
                <Text style={s.orTxt}>OPPURE</Text>
                <View style={s.orLine} />
              </View>

              <Pressable
                style={({ pressed }) => [s.btnSecondary, pressed && { opacity: 0.75 }]}
                onPress={() => { setErrore(null); setModalita("accedi"); }}
              >
                <Text style={s.btnSecondaryTxt}>Accedi</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [s.btnPrimary, pressed && { opacity: 0.75 }]}
                onPress={() => { setErrore(null); setModalita("registrati"); }}
              >
                <Text style={s.btnPrimaryTxt}>Registrati</Text>
              </Pressable>
            </>
          )}

          {/* ── MODALITÀ ACCEDI ── */}
          {modalita === "accedi" && (
            <>
              <Text style={s.formTitle}>ACCEDI</Text>

              <TextInput
                style={s.input}
                placeholder="Username"
                placeholderTextColor="#555"
                autoCapitalize="none"
                autoCorrect={false}
                value={username}
                onChangeText={setUsername}
              />
              <TextInput
                style={s.input}
                placeholder="Password"
                placeholderTextColor="#555"
                secureTextEntry
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
              />

              <Pressable
                style={({ pressed }) => [s.btnPrimary, pressed && { opacity: 0.75 }]}
                onPress={accediConUsername}
                disabled={caricando}
              >
                {caricando
                  ? <ActivityIndicator color={GOLD} />
                  : <Text style={s.btnPrimaryTxt}>Accedi</Text>
                }
              </Pressable>

              <Pressable style={s.backBtn} onPress={tornaHome}>
                <Text style={s.backBtnTxt}>← Indietro</Text>
              </Pressable>
            </>
          )}

          {/* ── MODALITÀ REGISTRATI ── */}
          {modalita === "registrati" && (
            <>
              <Text style={s.formTitle}>CREA ACCOUNT</Text>

              <TextInput
                style={s.input}
                placeholder="Username (min. 6 caratteri)"
                placeholderTextColor="#555"
                autoCapitalize="none"
                autoCorrect={false}
                value={regUsername}
                onChangeText={setRegUsername}
              />
              <TextInput
                style={s.input}
                placeholder="Password (min. 8 car., 1 maiusc., 1 speciale)"
                placeholderTextColor="#555"
                secureTextEntry
                autoCapitalize="none"
                value={regPassword}
                onChangeText={setRegPassword}
              />
              <TextInput
                style={s.input}
                placeholder="Conferma Password"
                placeholderTextColor="#555"
                secureTextEntry
                autoCapitalize="none"
                value={regConferma}
                onChangeText={setRegConferma}
              />

              <Pressable
                style={({ pressed }) => [s.btnPrimary, pressed && { opacity: 0.75 }]}
                onPress={registrati}
                disabled={caricando}
              >
                {caricando
                  ? <ActivityIndicator color={GOLD} />
                  : <Text style={s.btnPrimaryTxt}>Crea Account</Text>
                }
              </Pressable>

              <Pressable style={s.backBtn} onPress={tornaHome}>
                <Text style={s.backBtnTxt}>← Indietro</Text>
              </Pressable>
            </>
          )}

        </View>

        <Text style={s.ver}>Cronache del Destino  v1.0</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scrollContent: {
    flexGrow: 1, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 24, gap: 40,
  },
  logoArea:   { alignItems: "center", gap: 10 },
  title:      { color: GOLD, fontSize: 52, fontWeight: "300", letterSpacing: 10 },
  sub:        { color: "rgba(255,255,255,0.55)", fontSize: 13, letterSpacing: 2 },
  hardcoreBadge: {
    borderWidth: 1, borderColor: "rgba(239,68,68,0.4)",
    backgroundColor: "rgba(127,29,29,0.25)",
    paddingHorizontal: 12, paddingVertical: 4, marginTop: 4,
  },
  hardcoreTxt:  { color: "#F87171", fontSize: 11, letterSpacing: 2 },
  tags:         { color: "rgba(255,255,255,0.35)", fontSize: 11, letterSpacing: 1, marginTop: 4 },

  btnArea:    { width: "100%", maxWidth: 420, gap: 14 },

  formTitle:  { color: GOLD, fontSize: 20, fontWeight: "300", letterSpacing: 6, textAlign: "center", marginBottom: 4 },

  input: {
    width: "100%", height: 56,
    borderWidth: 1, borderColor: GOLD + "80",
    backgroundColor: "rgba(255,255,255,0.04)",
    color: "#fff", fontSize: 15,
    paddingHorizontal: 16,
  },

  configBox: {
    borderWidth: 1, borderColor: "rgba(212,175,55,0.35)",
    backgroundColor: "rgba(212,175,55,0.07)",
    padding: 12, gap: 4,
  },
  configTxt:  { color: GOLD, fontSize: 12, fontWeight: "600", letterSpacing: 1 },
  configSub:  { color: "rgba(212,175,55,0.6)", fontSize: 11, lineHeight: 16 },

  errBox: {
    borderWidth: 1, borderColor: "rgba(239,68,68,0.4)",
    backgroundColor: "rgba(127,29,29,0.2)", padding: 10,
  },
  errTxt:     { color: "#F87171", fontSize: 12, textAlign: "center" },

  btnGoogle: {
    width: "100%", height: 56,
    borderWidth: 1, borderColor: GOLD + "80",
    backgroundColor: "transparent",
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12,
  },
  googleG:        { color: GOLD, fontSize: 18, fontWeight: "bold" },
  btnGoogleTxt:   { color: "#fff", fontSize: 15, letterSpacing: 1 },

  orRow:      { flexDirection: "row", alignItems: "center", gap: 12 },
  orLine:     { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.1)" },
  orTxt:      { color: "rgba(255,255,255,0.3)", fontSize: 11, letterSpacing: 2 },

  btnSecondary: {
    width: "100%", height: 56,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "transparent",
    alignItems: "center", justifyContent: "center",
  },
  btnSecondaryTxt: { color: "#fff", fontSize: 16, letterSpacing: 2 },

  btnPrimary: {
    width: "100%", height: 56,
    borderWidth: 2, borderColor: GOLD,
    backgroundColor: "transparent",
    alignItems: "center", justifyContent: "center",
  },
  btnPrimaryTxt: { color: GOLD, fontSize: 16, letterSpacing: 2 },

  backBtn:    { alignItems: "center", paddingVertical: 10 },
  backBtnTxt: { color: "rgba(255,255,255,0.3)", fontSize: 13, letterSpacing: 1 },

  ver:        { color: "rgba(255,255,255,0.15)", fontSize: 10, letterSpacing: 1 },
});
