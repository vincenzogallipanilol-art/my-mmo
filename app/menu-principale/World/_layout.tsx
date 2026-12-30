import { Stack, router, usePathname } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

const ELENCO = "/menu-principale/World";

// Schermate delle attività, con in alto il pulsante per tornare indietro
export default function WorldLayout() {
  const nellElenco = usePathname() === ELENCO;
  return (
    <View style={s.pagina}>
      <TouchableOpacity
        style={s.indietro}
        onPress={() => router.replace(nellElenco ? "/menu-principale/Quest" : ELENCO)}
        accessibilityRole="button"
      >
        <Ionicons name="chevron-back" size={norm(16)} color={P.GOLD_LT} />
        <Text style={s.testo}>{nellElenco ? "Missioni" : "Attività"}</Text>
      </TouchableOpacity>
      <Stack screenOptions={{ headerShown: false }} />
    </View>
  );
}

const s = StyleSheet.create({
  pagina:   { flex: 1, backgroundColor: "#0A0A0A" },
  indietro: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: norm(4), height: norm(34), paddingHorizontal: norm(12) },
  testo:    { color: P.GOLD_LT, fontSize: norm(12), fontWeight: "700" },
});
