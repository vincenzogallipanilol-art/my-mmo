import React, { useEffect, useRef, useState } from "react";
import { Animated, ImageBackground, Modal, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SpadaLogo } from "@/components/UI/IconeMarchio";
import { useOrizzontale } from "@/src/schermo";
import { P } from "@/src/theme";

const RIEMPIMENTO = 260;    // millisecondi per far avanzare la barra
const SVANISCE = 380;       // millisecondi per scoprire il mondo
const ATTESA_MASSIMA = 15000; // oltre questo tempo la schermata si toglie comunque, per non bloccare il gioco

// Copre tutto lo schermo mentre il mondo si prepara: logo, barra con l'avanzamento vero (0-1) e cosa si sta caricando
export function SchermataCaricamento({ progresso, testo }: { progresso: number; testo: string }) {
  const insets = useSafeAreaInsets();
  const orizzontale = useOrizzontale();
  const [visibile, setVisibile] = useState(true);
  const barra = useRef(new Animated.Value(0)).current;
  const velo = useRef(new Animated.Value(1)).current;

  // Porta la barra al punto raggiunto e, quando è piena, scopre il mondo
  useEffect(() => {
    const riempi = Animated.timing(barra, { toValue: progresso, duration: RIEMPIMENTO, useNativeDriver: false });
    if (progresso < 1) { riempi.start(); return () => riempi.stop(); }
    const fine = Animated.sequence([riempi, Animated.timing(velo, { toValue: 0, duration: SVANISCE, useNativeDriver: false })]);
    fine.start(({ finished }) => { if (finished) setVisibile(false); });
    return () => fine.stop();
  }, [progresso]);

  // Sicurezza: se qualcosa non risponde, il giocatore entra lo stesso
  useEffect(() => {
    const timer = setTimeout(() => setVisibile(false), ATTESA_MASSIMA);
    return () => clearTimeout(timer);
  }, []);

  if (!visibile) return null;
  return (
    <Modal visible transparent animationType="none">
      <Animated.View style={[s.tutto, { opacity: velo }]}>
        <ImageBackground source={require("../../attached_assets/Login.png")} style={s.sfondo} resizeMode="cover">
          <View style={[s.ombra, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <SpadaLogo altezza={orizzontale ? 84 : 140} />
            <Text style={[s.titolo, orizzontale && { fontSize: 34 }]}>ALYSIUM</Text>
            <View style={s.binario} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progresso * 100) }}>
              <Animated.View style={[s.pieno, { width: barra.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
            </View>
            <Text style={s.testo}>{testo}</Text>
          </View>
        </ImageBackground>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  tutto:   { flex: 1, backgroundColor: "#050508" },
  sfondo:  { flex: 1, width: "100%", height: "100%" },
  ombra:   { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, backgroundColor: "rgba(5,5,8,0.72)" },
  titolo:  { color: P.GOLD, fontSize: 42, fontWeight: "900", letterSpacing: 8, marginRight: -8 },
  binario: { width: 240, height: 6, marginTop: 10, borderRadius: 3, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.12)" },
  pieno:   { height: "100%", borderRadius: 3, backgroundColor: P.GOLD_LT },
  testo:   { color: "#CFC6B0", fontSize: 14 },
});
