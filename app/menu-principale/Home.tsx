import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  PixelRatio,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD = "#D4AF37";
const BG = "#0A0A0A";

type VoceMenuProps = {
  icona: keyof typeof Ionicons.glyphMap;
  titolo: string;
  descrizione: string;
  onPress: () => void;
};

function VoceMenu({ icona, titolo, descrizione, onPress }: VoceMenuProps) {
  return (
    <Pressable style={({ pressed }) => [styles.voce, pressed && { opacity: 0.7 }]} onPress={onPress}>
      <View style={styles.voceIcona}>
        <Ionicons name={icona} size={norm(22)} color={GOLD} />
      </View>
      <View style={styles.voceTesto}>
        <Text style={styles.voceTitolo}>{titolo}</Text>
        <Text style={styles.voceDesc}>{descrizione}</Text>
      </View>
      <Ionicons name="chevron-forward" size={norm(18)} color="#444" />
    </Pressable>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { paddingTop: topPad + norm(20), paddingBottom: botPad + norm(80) }]}>
      <View style={styles.intestazione}>
        <Text style={styles.sottotitolo}>IL GIOCO DI RUOLO</Text>
        <Text style={styles.titolo}>CRONACHE{"\n"}DEL DESTINO</Text>
        <View style={styles.separatore} />
      </View>

      <View style={styles.menu}>
        <VoceMenu
          icona="person-add"
          titolo="NUOVA AVVENTURA"
          descrizione="Crea il tuo personaggio"
          onPress={() => router.push("/CreazionePersonaggio")}
        />
        <VoceMenu
          icona="map"
          titolo="ESPLORA IL MONDO"
          descrizione="Scopri terre sconosciute"
          onPress={() => router.push("/menu-principale/Mappa")}
        />
        <VoceMenu
          icona="flash"
          titolo="CAMPO DI BATTAGLIA"
          descrizione="Combatti i tuoi nemici"
          onPress={() => router.push("/menu-principale/Battaglia")}
        />
        <VoceMenu
          icona="person"
          titolo="IL TUO EROE"
          descrizione="Statistiche e inventario"
          onPress={() => router.push("/menu-principale/Eroe")}
        />
        <VoceMenu
          icona="bag"
          titolo="NEGOZIO"
          descrizione="Acquista equipaggiamento"
          onPress={() => router.push("/menu-principale/Store")}
        />
      </View>

      <Text style={styles.versione}>v1.0.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    paddingHorizontal: norm(20),
  },
  intestazione: {
    alignItems: "center",
    marginBottom: norm(40),
  },
  sottotitolo: {
    color: GOLD + "80",
    fontSize: norm(11),
    letterSpacing: 4,
    fontWeight: "600",
    marginBottom: norm(8),
  },
  titolo: {
    color: GOLD,
    fontSize: norm(32),
    fontWeight: "bold",
    letterSpacing: 2,
    textAlign: "center",
    lineHeight: norm(38),
  },
  separatore: {
    width: norm(60),
    height: 1,
    backgroundColor: GOLD + "50",
    marginTop: norm(20),
  },
  menu: {
    gap: norm(4),
  },
  voce: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: norm(16),
    paddingHorizontal: norm(16),
    backgroundColor: "#111111",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#1E1E1E",
    marginBottom: norm(6),
  },
  voceIcona: {
    width: norm(40),
    height: norm(40),
    borderRadius: norm(20),
    backgroundColor: GOLD + "15",
    alignItems: "center",
    justifyContent: "center",
    marginRight: norm(14),
  },
  voceTesto: { flex: 1 },
  voceTitolo: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: norm(13),
    letterSpacing: 1,
  },
  voceDesc: {
    color: "#555",
    fontSize: norm(11),
    marginTop: 2,
  },
  versione: {
    color: "#2A2A2A",
    fontSize: norm(10),
    textAlign: "center",
    marginTop: norm(30),
  },
});
