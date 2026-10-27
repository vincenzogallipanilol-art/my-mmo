import React from "react";
import { reloadAppAsync } from "expo";
import {
  StyleSheet, View, Pressable, Text, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

const GOLD = "#D4AF37";
const BG   = "#0A0A0A";

export type ErrorFallbackProps = {
  error: Error;
  resetError: () => void;
};

export function ErrorFallback({ error }: ErrorFallbackProps) {
  const insets = useSafeAreaInsets();
  const top    = Platform.OS === "web" ? 67 : insets.top;
  const bot    = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleRestart() {
    try { await reloadAppAsync(); } catch { /* ignore */ }
  }

  return (
    <View style={[s.container, { paddingTop: top + 20, paddingBottom: bot + 20 }]}>
      <Ionicons name="warning" size={48} color={GOLD + "60"} />
      <Text style={s.title}>ERRORE DI SISTEMA</Text>
      <Text style={s.msg}>{error.message || "Si è verificato un errore imprevisto."}</Text>
      <Pressable style={({ pressed }) => [s.btn, pressed && { opacity: 0.7 }]} onPress={handleRestart}>
        <Text style={s.btnTxt}>RIPROVA</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: BG,
    alignItems: "center", justifyContent: "center",
    paddingHorizontal: 32, gap: 16,
  },
  title: { color: GOLD, fontSize: 18, fontWeight: "bold", letterSpacing: 3, marginTop: 8 },
  msg:   { color: "#555", fontSize: 12, textAlign: "center", lineHeight: 18 },
  btn: {
    marginTop: 8, borderWidth: 1, borderColor: GOLD,
    paddingHorizontal: 32, paddingVertical: 12,
  },
  btnTxt: { color: GOLD, fontSize: 12, fontWeight: "bold", letterSpacing: 2 },
});
