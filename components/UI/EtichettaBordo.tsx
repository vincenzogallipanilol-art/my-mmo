import React from "react";
import { StyleSheet, Text } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { P } from "@/src/theme";

const LETTERA = 5.8;     // metà larghezza di una lettera del nome disegnato, in unità della mappa
const SOTTO = 36;        // distanza del nome disegnato dal centro della regione, in unità
const ALTEZZA = 24;      // altezza dell'etichetta
const MARGINE = 4;

type Props = { nome: string; x: number; y: number; k: number; area: { w: number; h: number }; zoom: SharedValue<number>; tx: SharedValue<number>; ty: SharedValue<number> };

// Nome di una regione riscritto per intero quando quello disegnato sulla mappa è tagliato da un bordo laterale
export function EtichettaBordo({ nome, x, y, k, area, zoom, tx, ty }: Props) {
  const larga = nome.length * 8.4 + 14; // larghezza dell'etichetta a schermo
  const stile = useAnimatedStyle(() => {
    const cx = tx.value + x * k * zoom.value, cy = ty.value + (y + SOTTO) * k * zoom.value;
    const mezza = nome.length * LETTERA * k * zoom.value;
    const tagliata = (cx - mezza < 0 && cx + mezza > 0) || (cx + mezza > area.w && cx - mezza < area.w);
    const visibile = tagliata && cy > 0 && cy < area.h;
    return {
      opacity: visibile ? 1 : 0,
      transform: [
        { translateX: Math.max(MARGINE, Math.min(cx - larga / 2, area.w - larga - MARGINE)) },
        { translateY: cy - ALTEZZA / 2 },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[s.etichetta, { width: larga }, stile]}>
      <Text style={s.testo} numberOfLines={1}>{nome}</Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  etichetta: { position: "absolute", left: 0, top: 0, height: ALTEZZA, borderRadius: 5, backgroundColor: "rgba(26,18,5,0.92)", alignItems: "center", justifyContent: "center" },
  testo:     { color: P.GOLD_LT, fontSize: 13, fontWeight: "700" },
});
