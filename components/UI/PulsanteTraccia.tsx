import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { useAuth } from "@/contexts/AuthContext";
import { useNuvole } from "@/components/UI/Nuvole";
import { router } from "expo-router";

// Pulsante delle mappe: imposta un punto come meta e torna nel mondo, dove bussola e freccia ne indicano la direzione; x e y in unità della mappa.
// "scrivi" aggiunge il nome, quando non è già il titolo della scheda
export function PulsanteTraccia({ nome, x, y, scrivi }: { nome: string; x: number; y: number; scrivi?: boolean }) {
  const { personaggio, aggiornaStat } = useAuth(), viaggia = useNuvole();
  const meta = personaggio?.traccia?.luogo, tracciato = !!meta && meta.nome === nome && Math.hypot(meta.x - x, meta.y - y) < 0.1;

  // Salva la meta, o la toglie se era già questa
  function premi() {
    aggiornaStat({ traccia: tracciato ? null : { luogo: { nome, x, y } } }).catch((e) => console.error("Meta non salvata:", e));
    if (!tracciato) viaggia("giu", () => router.replace("/menu-principale/Home"));
  }

  return (
    <Pressable style={({ pressed }) => [s.pulsante, pressed && { opacity: 0.8 }]} onPress={premi} accessibilityRole="button">
      <Ionicons name="flag" size={17} color={P.GOLD_LT} />
      <Text style={s.testo}>{tracciato ? "Togli la meta" : `Imposta come meta${scrivi ? `: ${nome}` : ""}`}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  pulsante: { minHeight: 46, borderRadius: 8, borderWidth: 1, borderColor: P.GOLD_LT, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  testo:    { color: P.GOLD_LT, fontSize: 15, fontWeight: "700" },
});
