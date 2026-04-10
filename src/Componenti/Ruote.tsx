import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  Animated,
  Easing,
  PixelRatio,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const norm = (size: number) =>
  Math.round(PixelRatio.roundToNearestPixel((size * SCREEN_WIDTH) / 375));

const GOLD = "#D4AF37";
const RED = "#EF4444";
const BG = "#0A0A0A";
const BG2 = "#0F0F0F";
const CARD_WIDTH = norm(100);

export type RuotaDestinoProps = {
  idFase: string;
  opzioni: any[];
  titoloRuota: string;
  giriRimasti: number;
  onSpin: () => void;
  onRisultato: (item: any) => void;
  onConferma: (item: any) => void;
};

export function RuotaDestino({
  opzioni,
  titoloRuota,
  giriRimasti,
  onSpin,
  onRisultato,
  onConferma,
}: RuotaDestinoProps) {
  const [estratto, setEstratto] = useState<any>(null);
  const [spinning, setSpinning] = useState(false);
  const scrollX = useRef(new Animated.Value(0)).current;
  const totalGiri = 3;
  const [initialGiri] = useState(giriRimasti);

  const giriUsati = initialGiri - giriRimasti;

  function estraiRandom() {
    if (opzioni.length === 0 || spinning || giriRimasti <= 0) return;

    setSpinning(true);
    onSpin();

    const targetIdx = Math.floor(Math.random() * opzioni.length);
    const totalCards = opzioni.length;
    const spinsExtra = 3;
    const targetOffset = (spinsExtra * totalCards + targetIdx) * CARD_WIDTH;

    Animated.timing(scrollX, {
      toValue: -targetOffset,
      duration: 1200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start(() => {
      const scelta = opzioni[targetIdx];
      setEstratto(scelta);
      onRisultato(scelta);
      setSpinning(false);
    });
  }

  const infiniteOpzioni = [...opzioni, ...opzioni, ...opzioni, ...opzioni, ...opzioni];

  return (
    <View style={styles.container}>
      <Text style={styles.titoloRuota}>{titoloRuota.toUpperCase()}</Text>

      <View style={styles.stripWrapper}>
        <Animated.View
          style={[
            styles.strip,
            { transform: [{ translateX: scrollX }] },
          ]}
        >
          {infiniteOpzioni.map((item, i) => (
            <View key={i} style={styles.card}>
              <Text style={[styles.cardText, estratto?.nome === item.nome && styles.cardTextActive]}>
                {(item.nome || "?").toUpperCase()}
              </Text>
            </View>
          ))}
        </Animated.View>
        <View style={styles.indicatorLine} />
      </View>

      {estratto ? (
        <View style={styles.risultatoBox}>
          <Text style={styles.risultatoLabel}>DESTINO ESTRATTO</Text>
          <Text style={styles.risultatoNome}>{estratto.nome?.toUpperCase()}</Text>
          <View style={styles.statRow}>
            {["for", "int", "vel", "res", "luk"].map((stat) =>
              estratto[stat] != null ? (
                <View key={stat} style={styles.statItem}>
                  <Text style={styles.statLabel}>{stat.toUpperCase()}</Text>
                  <Text style={styles.statValore}>{estratto[stat]}</Text>
                </View>
              ) : null
            )}
          </View>
        </View>
      ) : (
        <View style={styles.risultatoBoxVuoto}>
          <Ionicons name="dice-outline" size={norm(36)} color="#333" />
          <Text style={styles.risultatoVuotoTxt}>Lancia la ruota del destino</Text>
        </View>
      )}

      <View style={styles.footer}>
        {estratto && (
          <Pressable style={styles.btnConferma} onPress={() => onConferma(estratto)}>
            <Text style={styles.btnConfermaTxt}>CONFERMA DESTINO</Text>
          </Pressable>
        )}

        <Pressable
          style={[
            styles.btnLancia,
            (giriRimasti <= 0 || spinning || (estratto && giriRimasti < totalGiri)) && styles.btnDisabilitato,
          ]}
          onPress={estraiRandom}
          disabled={giriRimasti <= 0 || spinning}
        >
          <Ionicons name="refresh" size={norm(18)} color={giriRimasti > 0 && !spinning ? "#000" : "#555"} />
          <Text style={[styles.btnLanciaTxt, giriRimasti <= 0 && { color: "#555" }]}>
            {spinning ? "LANCIO..." : `RILANCIA (${giriRimasti})`}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", alignItems: "center", paddingTop: norm(20) },
  titoloRuota: {
    color: GOLD,
    fontSize: norm(13),
    fontWeight: "bold",
    letterSpacing: 3,
    marginBottom: norm(20),
  },
  stripWrapper: {
    width: "100%",
    height: norm(70),
    backgroundColor: BG2,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#2A2A2A",
    overflow: "hidden",
    justifyContent: "center",
  },
  strip: { flexDirection: "row", alignItems: "center", height: "100%" },
  card: {
    width: CARD_WIDTH,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    borderRightWidth: 1,
    borderColor: "#1A1A1A",
  },
  cardText: { color: "#444", fontWeight: "bold", fontSize: norm(13) },
  cardTextActive: { color: GOLD },
  indicatorLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: "50%",
    width: 2,
    backgroundColor: GOLD + "66",
  },
  risultatoBox: {
    width: "90%",
    backgroundColor: BG2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GOLD + "40",
    padding: norm(20),
    marginTop: norm(20),
    alignItems: "center",
    gap: norm(12),
  },
  risultatoBoxVuoto: {
    width: "90%",
    height: norm(110),
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#1A1A1A",
    marginTop: norm(20),
    alignItems: "center",
    justifyContent: "center",
    gap: norm(8),
  },
  risultatoLabel: { color: "#666", fontSize: norm(11), letterSpacing: 2 },
  risultatoNome: { color: GOLD, fontSize: norm(26), fontWeight: "bold", letterSpacing: 2 },
  risultatoVuotoTxt: { color: "#333", fontSize: norm(13) },
  statRow: { flexDirection: "row", gap: norm(16) },
  statItem: { alignItems: "center" },
  statLabel: { color: "#555", fontSize: norm(10) },
  statValore: { color: GOLD, fontWeight: "bold", fontSize: norm(16) },
  footer: { width: "90%", marginTop: norm(30), gap: norm(12) },
  btnConferma: {
    backgroundColor: GOLD,
    height: norm(55),
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  btnConfermaTxt: { color: "#000", fontWeight: "bold", fontSize: norm(15), letterSpacing: 1 },
  btnLancia: {
    height: norm(50),
    borderRadius: 4,
    borderWidth: 1,
    borderColor: GOLD + "60",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: norm(8),
  },
  btnLanciaTxt: { color: GOLD, fontWeight: "bold", fontSize: norm(14) },
  btnDisabilitato: { borderColor: "#2A2A2A", opacity: 0.5 },
});

export default RuotaDestino;
