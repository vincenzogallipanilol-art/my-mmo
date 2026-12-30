import React, { useEffect, useRef } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useFonts } from "expo-font";
import { norm, useOrizzontale } from "@/src/schermo";
import { P } from "@/src/theme";
import { COLORE_REGIONE, STEMMI } from "@/lib/data/alyseum";
import type { Insegna } from "@/lib/game/luoghi";
import { ALTEZZA_BUSSOLA } from "./Bussola";

const RESTA = 2600;         // millisecondi in cui lo stendardo resta aperto
const RESTA_PICCOLO = 1500; // lo stesso per case, templi, castelli e mercati

// Stendardo appeso a un'asta: scende con il nome del luogo in cui si entra, del colore della regione
export function Stendardo({ insegna, fine }: { insegna: Insegna; fine: () => void }) {
  const orizzontale = useOrizzontale();
  const [fontPronto] = useFonts({ AlmendraSC: require("../../attached_assets/almendra-sc.ttf") });
  const apre = useRef(new Animated.Value(0)).current;   // 0 arrotolato, 1 aperto
  const visibile = useRef(new Animated.Value(0)).current;
  const fineRef = useRef(fine);
  fineRef.current = fine;

  // Srotola lo stendardo, aspetta e lo fa svanire
  useEffect(() => {
    const animazione = Animated.sequence([
      Animated.parallel([
        Animated.timing(visibile, { toValue: 1, duration: 160, useNativeDriver: true }),
        Animated.timing(apre, { toValue: 1, duration: 520, easing: Easing.out(Easing.back(1.3)), useNativeDriver: true }),
      ]),
      Animated.delay(insegna.piccolo ? RESTA_PICCOLO : RESTA),
      Animated.timing(visibile, { toValue: 0, duration: 380, useNativeDriver: true }),
    ]);
    animazione.start(({ finished }) => { if (finished) fineRef.current(); });
    return () => animazione.stop();
  }, []);

  const { nome, sotto, regione, piccolo } = insegna;
  const colore = COLORE_REGIONE[regione] ?? "#3A3530";
  const largo = norm(piccolo ? 132 : 212), alto = norm(piccolo ? 62 : 118);

  return (
    <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" accessibilityLabel={`${nome}, ${sotto}`}
      style={[s.posto, { top: orizzontale ? norm(10) : ALTEZZA_BUSSOLA + norm(18), opacity: visibile }]}>
      <View style={[s.asta, { width: largo + norm(22) }]}>
        <View style={s.pomo} /><View style={s.pomo} />
      </View>
      <Animated.View style={{ width: largo, height: alto, transformOrigin: "top", transform: [{ scaleY: apre }] } as any}>
        {/* Telo con la coda a due punte e il bordo dorato */}
        <Svg style={StyleSheet.absoluteFill} width={largo} height={alto} viewBox="0 0 100 100" preserveAspectRatio="none">
          <Path d="M0 0 H100 V100 L50 84 L0 100 Z" fill={colore} />
          <Path d="M0 0 H100 V9 H0 Z" fill="rgba(0,0,0,0.28)" />
          <Path d="M18 0 L24 0 L22 92 L16 95 Z M78 0 L84 0 L86 95 L80 92 Z" fill="rgba(255,255,255,0.07)" />
          <Path d="M3 0 V93 L50 78 L97 93 V0" fill="none" stroke={P.GOLD_LT} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
        </Svg>
        <View style={[s.scritte, { height: alto * 0.8 }]}>
          {!piccolo && STEMMI[regione] && <Image source={STEMMI[regione]} style={s.stemma} resizeMode="contain" />}
          <Text style={[s.nome, fontPronto && s.gotico, piccolo && s.nomePiccolo]} numberOfLines={1} adjustsFontSizeToFit>{nome}</Text>
          <Text style={[s.sotto, piccolo && s.sottoPiccolo]} numberOfLines={1}>{sotto}</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  posto:        { position: "absolute", left: 0, right: 0, zIndex: 12, alignItems: "center" },
  asta:         { height: norm(5), borderRadius: norm(3), backgroundColor: P.GOLD, flexDirection: "row", justifyContent: "space-between", alignItems: "center", zIndex: 1 },
  pomo:         { width: norm(10), height: norm(10), borderRadius: norm(5), backgroundColor: P.GOLD_LT, marginHorizontal: -norm(3) },
  scritte:      { alignItems: "center", justifyContent: "center", paddingHorizontal: norm(12) },
  stemma:       { width: norm(36), height: norm(36), marginBottom: norm(1) },
  nome:         { maxWidth: "100%", color: "#FFF6DC", fontSize: norm(21), lineHeight: norm(26), fontWeight: "700", textAlign: "center", textShadowColor: "rgba(0,0,0,0.75)", textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  gotico:       { fontFamily: "AlmendraSC", fontWeight: "400" },
  nomePiccolo:  { fontSize: norm(17), lineHeight: norm(21) },
  sotto:        { maxWidth: "100%", color: "#FFF6DC", fontSize: norm(11), lineHeight: norm(15), fontWeight: "600", textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
  sottoPiccolo: { fontSize: norm(10), lineHeight: norm(13) },
});
