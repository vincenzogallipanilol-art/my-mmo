import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, Pressable, ActivityIndicator, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, firebaseConfigured } from "@/lib/firebase";
import * as WebBrowser from "expo-web-browser";

WebBrowser.maybeCompleteAuthSession();

const GOLD = "#D4AF37";
const BG   = "#000000";

export default function Login() {
  const insets = useSafeAreaInsets();
  const top    = Platform.OS === "web" ? 67 : insets.top;
  const bot    = Platform.OS === "web" ? 34 : insets.bottom;

  const [caricando, setCaricando] = useState(false);
  const [errore, setErrore]       = useState<string | null>(null);

  async function accedi() {
    if (!firebaseConfigured) {
      setErrore("Firebase non configurato. Imposta i segreti EXPO_PUBLIC_FIREBASE_* in Replit.");
      return;
    }
    setErrore(null);
    setCaricando(true);
    try {
      if (Platform.OS === "web") {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      } else {
        await accediNativo();
      }
    } catch (e: unknown) {
      setErrore(e instanceof Error ? e.message : "Errore. Riprova.");
    } finally {
      setCaricando(false);
    }
  }

  async function accediNativo() {
    setErrore("Scansiona il QR Code con Expo Go e accedi dall'app sul tuo dispositivo.");
    setCaricando(false);
  }

  return (
    <View style={[s.container, { paddingTop: top, paddingBottom: bot }]}>
      <View style={s.inner}>

        {/* ── Logo ── */}
        <View style={s.logoArea}>
          <Text style={s.title}>MYTHICA</Text>
          <Text style={s.sub}>A Fantasy MMO Experience</Text>
          <View style={s.hardcoreBadge}>
            <Text style={s.hardcoreTxt}>⚠ HARDCORE MODE</Text>
          </View>
          <Text style={s.tags}>Full Loot  •  Survival  •  Real-Time Economy</Text>
        </View>

        {/* ── Azioni ── */}
        <View style={s.btnArea}>

          {!firebaseConfigured && (
            <View style={s.configBox}>
              <Text style={s.configTxt}>⚙  Firebase non configurato</Text>
              <Text style={s.configSub}>
                Imposta i segreti EXPO_PUBLIC_FIREBASE_* nel pannello Secrets di Replit e riavvia il workflow.
              </Text>
            </View>
          )}

          {errore && (
            <View style={s.errBox}>
              <Text style={s.errTxt}>{errore}</Text>
            </View>
          )}

          {/* Google */}
          <Pressable
            style={({ pressed }) => [s.btnGoogle, pressed && { opacity: 0.75 }]}
            onPress={accedi}
            disabled={caricando}
          >
            {caricando ? (
              <ActivityIndicator color={GOLD} />
            ) : (
              <>
                <Text style={s.googleG}>G</Text>
                <Text style={s.btnGoogleTxt}>Continua con Google</Text>
              </>
            )}
          </Pressable>

          {/* Divisore */}
          <View style={s.orRow}>
            <View style={s.orLine} />
            <Text style={s.orTxt}>OPPURE</Text>
            <View style={s.orLine} />
          </View>

          {/* Accedi */}
          <Pressable
            style={({ pressed }) => [s.btnSecondary, pressed && { opacity: 0.75 }]}
            onPress={accedi}
            disabled={caricando}
          >
            <Text style={s.btnSecondaryTxt}>Accedi</Text>
          </Pressable>

          {/* Registrati */}
          <Pressable
            style={({ pressed }) => [s.btnPrimary, pressed && { opacity: 0.75 }]}
            onPress={accedi}
            disabled={caricando}
          >
            <Text style={s.btnPrimaryTxt}>Registrati</Text>
          </Pressable>

        </View>

        <Text style={s.ver}>Cronache del Destino  v1.0</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: BG,
    alignItems: "center", justifyContent: "center",
  },
  inner: {
    width: "100%", maxWidth: 420,
    paddingHorizontal: 24, gap: 48,
    alignItems: "center",
  },

  logoArea: { alignItems: "center", gap: 10 },
  title: {
    color: GOLD, fontSize: 52, fontWeight: "300", letterSpacing: 10,
  },
  sub: { color: "rgba(255,255,255,0.55)", fontSize: 13, letterSpacing: 2 },
  hardcoreBadge: {
    borderWidth: 1, borderColor: "rgba(239,68,68,0.4)",
    backgroundColor: "rgba(127,29,29,0.25)",
    paddingHorizontal: 12, paddingVertical: 4, marginTop: 4,
  },
  hardcoreTxt: { color: "#F87171", fontSize: 11, letterSpacing: 2 },
  tags: { color: "rgba(255,255,255,0.35)", fontSize: 11, letterSpacing: 1, marginTop: 4 },

  btnArea: { width: "100%", gap: 14 },

  configBox: {
    borderWidth: 1, borderColor: "rgba(212,175,55,0.35)",
    backgroundColor: "rgba(212,175,55,0.07)",
    padding: 12, gap: 4,
  },
  configTxt: { color: GOLD, fontSize: 12, fontWeight: "600", letterSpacing: 1 },
  configSub: { color: "rgba(212,175,55,0.6)", fontSize: 11, lineHeight: 16 },

  errBox: {
    borderWidth: 1, borderColor: "rgba(239,68,68,0.4)",
    backgroundColor: "rgba(127,29,29,0.2)",
    padding: 10,
  },
  errTxt: { color: "#F87171", fontSize: 12, textAlign: "center" },

  btnGoogle: {
    width: "100%", height: 56,
    borderWidth: 1, borderColor: GOLD + "80",
    backgroundColor: "transparent",
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12,
  },
  googleG: { color: GOLD, fontSize: 18, fontWeight: "bold" },
  btnGoogleTxt: { color: "#fff", fontSize: 15, letterSpacing: 1 },

  orRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  orLine: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.1)" },
  orTxt: { color: "rgba(255,255,255,0.3)", fontSize: 11, letterSpacing: 2 },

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

  ver: { color: "rgba(255,255,255,0.15)", fontSize: 10, letterSpacing: 1 },
});
