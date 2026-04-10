import React from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

const GOLD = "#D4AF37";
const BG = "#0A0A0A";

export default function Battaglia() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { paddingTop: topPad + 20, paddingBottom: botPad + 80 }]}>
      <Ionicons name="flash" size={56} color={GOLD + "30"} />
      <Text style={styles.titolo}>BATTAGLIA</Text>
      <Text style={styles.desc}>Sistema di combattimento — Prossimamente</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG, alignItems: "center", justifyContent: "center", gap: 12 },
  titolo: { color: GOLD, fontSize: 22, fontWeight: "bold", letterSpacing: 3 },
  desc: { color: "#444", fontSize: 13 },
});
