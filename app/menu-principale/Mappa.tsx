import React from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { C } from "@/src/theme";

// Schermata mappa — placeholder in attesa della mappa interattiva
export default function Mappa() {
  const insets = useSafeAreaInsets();
  // Calcolo padding top/bottom compatibile web e mobile
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View
      style={[
        styles.container,
        { paddingTop: topPad + 20, paddingBottom: botPad + 80 },
      ]}
    >
      {/* Icona mappa decorativa semitrasparente */}
      <Ionicons name="map" size={56} color={C.GOLD + "30"} />
      <Text style={styles.titolo}>MAPPA</Text>
      <Text style={styles.desc}>Esplora il mondo — Prossimamente</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Contenitore centrale con sfondo scuro
  container: {
    flex:            1,
    backgroundColor: C.BG,
    alignItems:      "center",
    justifyContent:  "center",
    gap:             12,
  },
  // Titolo schermata in oro con spaziatura
  titolo: {
    color:         C.GOLD,
    fontSize:      22,
    fontWeight:    "bold",
    letterSpacing: 3,
  },
  // Descrizione placeholder in grigio
  desc: {
    color:    C.DIM,
    fontSize: 14,
  },
});