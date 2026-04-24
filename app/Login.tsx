import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Dimensions,
  PixelRatio,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";

WebBrowser.maybeCompleteAuthSession();

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD = "#D4AF37";
const BG = "#0A0A0A";

export default function Login() {
  const insets = useSafeAreaInsets();
  const [caricando, setCaricando] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: webClientId,
    scopes: ["profile", "email"],
  });

  useEffect(() => {
    if (response?.type === "success") {
      const { id_token } = response.params;
      const credential = GoogleAuthProvider.credential(id_token);
      setCaricando(true);
      signInWithCredential(auth, credential)
        .catch((e) => {
          setErrore("Errore autenticazione. Riprova.");
          console.error(e);
        })
        .finally(() => setCaricando(false));
    } else if (response?.type === "error") {
      setErrore("Accesso annullato o non riuscito.");
    }
  }, [response]);

  async function accediConGoogle() {
    setErrore(null);
    setCaricando(true);
    try {
      if (Platform.OS === "web") {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      } else {
        setCaricando(false);
        await promptAsync();
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Errore di accesso. Riprova.";
      setErrore(msg);
      setCaricando(false);
    }
  }

  return (
    <View
      style={[
        s.container,
        { paddingTop: topPad + norm(60), paddingBottom: botPad + norm(40) },
      ]}
    >
      <View style={s.logo}>
        <Ionicons name="shield" size={norm(64)} color={GOLD} />
        <Text style={s.sottotitolo}>IL GIOCO DI RUOLO</Text>
        <Text style={s.titolo}>CRONACHE{"\n"}DEL DESTINO</Text>
        <View style={s.sep} />
      </View>

      <View style={s.cardLogin}>
        <Text style={s.benvenuto}>BENVENUTO, AVVENTURIERO</Text>
        <Text style={s.istruzioni}>
          Accedi per salvare i tuoi progressi e unirti al mondo.
        </Text>

        {errore && (
          <View style={s.erroreBox}>
            <Text style={s.erroreTxt}>{errore}</Text>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [s.btnGoogle, pressed && { opacity: 0.8 }]}
          onPress={accediConGoogle}
          disabled={caricando || (!request && Platform.OS !== "web")}
        >
          {caricando ? (
            <ActivityIndicator color="#000" />
          ) : (
            <>
              <View style={s.googleIcon}>
                <Ionicons name="logo-google" size={norm(18)} color="#EA4335" />
              </View>
              <Text style={s.btnGoogleTxt}>ACCEDI CON GOOGLE</Text>
            </>
          )}
        </Pressable>

        <Text style={s.nota}>
          Al primo accesso ti verrà chiesto di creare il tuo personaggio.
        </Text>
      </View>

      <Text style={s.versione}>Cronache del Destino v1.0</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    paddingHorizontal: norm(24),
    alignItems: "center",
  },
  logo: { alignItems: "center", marginBottom: norm(48) },
  sottotitolo: {
    color: GOLD + "80",
    fontSize: norm(10),
    letterSpacing: 4,
    fontWeight: "600",
    marginTop: norm(16),
  },
  titolo: {
    color: GOLD,
    fontSize: norm(28),
    fontWeight: "bold",
    letterSpacing: 2,
    textAlign: "center",
    lineHeight: norm(34),
    marginTop: norm(8),
  },
  sep: {
    width: norm(50),
    height: 1,
    backgroundColor: GOLD + "50",
    marginTop: norm(16),
  },
  cardLogin: {
    width: "100%",
    backgroundColor: "#111",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#222",
    padding: norm(24),
    gap: norm(16),
    alignItems: "center",
  },
  benvenuto: {
    color: GOLD,
    fontSize: norm(13),
    fontWeight: "bold",
    letterSpacing: 2,
  },
  istruzioni: {
    color: "#666",
    fontSize: norm(12),
    textAlign: "center",
    lineHeight: norm(18),
  },
  erroreBox: {
    backgroundColor: "#1A0000",
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#EF4444" + "40",
    padding: norm(10),
    width: "100%",
  },
  erroreTxt: { color: "#EF4444", fontSize: norm(12), textAlign: "center" },
  btnGoogle: {
    width: "100%",
    height: norm(52),
    backgroundColor: "#FFFFFF",
    borderRadius: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: norm(10),
  },
  googleIcon: {
    width: norm(24),
    height: norm(24),
    alignItems: "center",
    justifyContent: "center",
  },
  btnGoogleTxt: {
    color: "#000",
    fontWeight: "bold",
    fontSize: norm(13),
    letterSpacing: 1,
  },
  nota: {
    color: "#444",
    fontSize: norm(10),
    textAlign: "center",
    lineHeight: norm(15),
  },
  versione: {
    color: "#222",
    fontSize: norm(10),
    marginTop: norm(40),
  },
});
