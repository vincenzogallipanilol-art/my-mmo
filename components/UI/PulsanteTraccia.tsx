import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { useAuth } from "@/contexts/AuthContext";
import { useNuvole } from "@/components/UI/Nuvole";
import { router } from "expo-router";

// Pulsante delle mappe: accende la freccia verso un luogo e torna nel mondo; x e y in unità della mappa
export function PulsanteTraccia({ nome, x, y }: { nome: string; x: number; y: number }) {
  const { personaggio, aggiornaStat } = useAuth(), viaggia = useNuvole();
  const tracciato = personaggio?.traccia?.luogo?.nome === nome;

  // Salva il luogo da seguire, o smette se era già questo
  function premi() {
    aggiornaStat({ traccia: tracciato ? null : { luogo: { nome, x, y } } }).catch((e) => console.error("Traccia non salvata:", e));
    if (!tracciato) viaggia("giu", () => router.replace("/menu-principale/Home"));
  }

  return (
    <Pressable style={({ pressed }) => [s.pulsante, pressed && { opacity: 0.8 }]} onPress={premi} accessibilityRole="button">
      <Ionicons name="navigate" size={17} color={P.GOLD_LT} />
      <Text style={s.testo}>{tracciato ? "Smetti di tracciare" : `Traccia ${nome}`}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  pulsante: { minHeight: 46, borderRadius: 8, borderWidth: 1, borderColor: P.GOLD_LT, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  testo:    { color: P.GOLD_LT, fontSize: 15, fontWeight: "700" },
});
