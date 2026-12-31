import { Stack, router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

// Interni degli edifici e punti di raccolta: in alto il pulsante che riporta nel mondo, dove si era
export default function WorldLayout() {
  return (
    <View style={s.pagina}>
      <TouchableOpacity style={s.indietro} onPress={() => router.replace("/menu-principale/Home")} accessibilityRole="button" accessibilityLabel="Esci e torna nel mondo">
        <Ionicons name="exit-outline" size={norm(17)} color={P.GOLD_LT} />
        <Text style={s.testo}>Esci</Text>
      </TouchableOpacity>
      <Stack screenOptions={{ headerShown: false }} />
    </View>
  );
}

const s = StyleSheet.create({
  pagina:   { flex: 1, backgroundColor: P.BG },
  indietro: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: norm(6), minHeight: norm(38), paddingHorizontal: norm(14) },
  testo:    { color: P.GOLD_LT, fontSize: norm(14), fontWeight: "800" },
});
