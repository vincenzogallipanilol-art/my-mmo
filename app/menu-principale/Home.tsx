import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  PixelRatio,
  ScrollView,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD = "#D4AF37";
const BG = "#0A0A0A";
const ROSSO = "#EF4444";

type AzioneCardProps = {
  icona: keyof typeof Ionicons.glyphMap;
  titolo: string;
  descrizione: string;
  colore?: string;
  onPress: () => void;
  disabilitato?: boolean;
};

function AzioneCard({
  icona,
  titolo,
  descrizione,
  colore = GOLD,
  onPress,
  disabilitato,
}: AzioneCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        s.card,
        pressed && { opacity: 0.7 },
        disabilitato && { opacity: 0.4 },
      ]}
      onPress={onPress}
      disabled={disabilitato}
    >
      <View style={[s.cardIcona, { backgroundColor: colore + "15" }]}>
        <Ionicons name={icona} size={norm(22)} color={colore} />
      </View>
      <View style={s.cardTesto}>
        <Text style={s.cardTitolo}>{titolo}</Text>
        <Text style={s.cardDesc}>{descrizione}</Text>
      </View>
      <Ionicons name="chevron-forward" size={norm(16)} color="#333" />
    </Pressable>
  );
}

export default function Home() {
  const { personaggio, aggiornaStat, signOut } = useAuth();
  useSistemaGioco();

  const morto = personaggio && personaggio.hp <= 0;

  const handleMangia = async () => {
    if (!personaggio) return;
    await aggiornaStat({
      ultimo_pasto: Date.now(),
      hp: Math.min(personaggio.hp + Math.floor(personaggio.hp_max * 0.1), personaggio.hp_max),
    });
    Alert.alert("Pasto", "Hai mangiato! HP +10% e fame azzerata.");
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {morto && (
        <View style={s.morteBanner}>
          <Ionicons name="skull" size={norm(24)} color="#fff" />
          <Text style={s.morteTxt}>
            IL TUO PERSONAGGIO È MORTO DI FAME
          </Text>
          <Text style={s.morteSubTxt}>Mangia per recuperare HP e tornare in vita.</Text>
        </View>
      )}

      <View style={s.luogo}>
        <Text style={s.luogoLabel}>POSIZIONE CORRENTE</Text>
        <Text style={s.luogoNome}>
          {personaggio?.posizione === "Loc_001"
            ? "Piazza Centrale"
            : personaggio?.posizione || "Sconosciuta"}
        </Text>
        <Text style={s.luogoDesc}>
          La piazza centrale della città. Commercianti, avventurieri e
          cittadini si incontrano qui ogni giorno.
        </Text>
      </View>

      <Text style={s.sezioneLabel}>AZIONI DISPONIBILI</Text>

      <View style={s.azioni}>
        <AzioneCard
          icona="restaurant"
          titolo="MANGIA"
          descrizione="Sazia la fame, recupera un po' di HP"
          colore="#22C55E"
          onPress={handleMangia}
        />
        <AzioneCard
          icona="map"
          titolo="ESPLORA"
          descrizione="Spostati in un luogo adiacente"
          colore="#3B82F6"
          onPress={() => Alert.alert("Mappa", "Sistema di esplorazione — Prossimamente")}
        />
        <AzioneCard
          icona="flash"
          titolo="COMBATTI"
          descrizione="Affronta un nemico casuale"
          colore={ROSSO}
          onPress={() => Alert.alert("Battaglia", "Sistema di combattimento — Prossimamente")}
          disabilitato={morto ?? false}
        />
        <AzioneCard
          icona="bag"
          titolo="NEGOZIO"
          descrizione="Compra oggetti con il tuo oro"
          onPress={() => Alert.alert("Negozio", "Negozio — Prossimamente")}
        />
      </View>

      <Pressable style={s.btnEsci} onPress={signOut}>
        <Ionicons name="log-out-outline" size={norm(16)} color="#555" />
        <Text style={s.btnEsciTxt}>ESCI DAL GIOCO</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  content: { padding: norm(16), paddingBottom: norm(100) },
  morteBanner: {
    backgroundColor: "#1A0000",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: ROSSO + "60",
    padding: norm(16),
    alignItems: "center",
    gap: norm(6),
    marginBottom: norm(16),
  },
  morteTxt: {
    color: ROSSO,
    fontWeight: "bold",
    fontSize: norm(13),
    textAlign: "center",
    letterSpacing: 1,
  },
  morteSubTxt: { color: "#666", fontSize: norm(11), textAlign: "center" },
  luogo: {
    backgroundColor: "#111",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GOLD + "30",
    padding: norm(16),
    marginBottom: norm(20),
  },
  luogoLabel: {
    color: GOLD + "80",
    fontSize: norm(9),
    letterSpacing: 3,
    fontWeight: "600",
    marginBottom: norm(4),
  },
  luogoNome: {
    color: GOLD,
    fontSize: norm(20),
    fontWeight: "bold",
    marginBottom: norm(8),
  },
  luogoDesc: { color: "#666", fontSize: norm(12), lineHeight: norm(18) },
  sezioneLabel: {
    color: "#444",
    fontSize: norm(10),
    letterSpacing: 3,
    fontWeight: "600",
    marginBottom: norm(10),
  },
  azioni: { gap: norm(6), marginBottom: norm(24) },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#1E1E1E",
    padding: norm(14),
    gap: norm(12),
  },
  cardIcona: {
    width: norm(40),
    height: norm(40),
    borderRadius: norm(20),
    alignItems: "center",
    justifyContent: "center",
  },
  cardTesto: { flex: 1 },
  cardTitolo: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: norm(12),
    letterSpacing: 1,
  },
  cardDesc: { color: "#555", fontSize: norm(10), marginTop: 2 },
  btnEsci: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: norm(8),
    paddingVertical: norm(16),
  },
  btnEsciTxt: { color: "#555", fontSize: norm(12), letterSpacing: 1 },
});
