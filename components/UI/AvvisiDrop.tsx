import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { norm, useOrizzontale } from "@/src/schermo";

// Una riga di avviso; "volta" aumenta quando la stessa cosa viene trovata di nuovo
export type Avviso = { chiave: string; emoji: string; nome: string; quanti?: number; colore: string; volta: number };

export const MAX_AVVISI = 6;
export const SOPRA_AVVISI = norm(6); // distanza dalla barra in alto
const RIGA = norm(17);
const SPAZIO = norm(2);
const RESTA = 2500;                  // millisecondi in cui una riga resta a schermo

// Altezza riservata agli avvisi sopra i cerchi: tre righe in verticale, due in orizzontale
export function altezzaAvvisi(orizzontale: boolean): number {
  return (orizzontale ? 2 : 3) * (RIGA + SPAZIO);
}

// Elenco di ciò che si trova camminando; le righe in più vanno in una seconda colonna, senza coprire i cerchi
export function AvvisiDrop({ avvisi, togli }: { avvisi: Avviso[]; togli: (chiave: string, volta: number) => void }) {
  const orizzontale = useOrizzontale();
  return (
    <View style={[s.elenco, { height: altezzaAvvisi(orizzontale) }]} pointerEvents="none">
      {avvisi.map((a) => <Riga key={a.chiave} avviso={a} togli={togli} />)}
    </View>
  );
}

// Una riga: compare, resta un po' e svanisce; se la quantità aumenta ricomincia ad aspettare
function Riga({ avviso, togli }: { avviso: Avviso; togli: (chiave: string, volta: number) => void }) {
  const opacita = useRef(new Animated.Value(0)).current;
  const { chiave, volta, emoji, nome, quanti, colore } = avviso;

  // Avvia comparsa e scomparsa a ogni aggiornamento della riga
  useEffect(() => {
    const animazione = Animated.sequence([
      Animated.timing(opacita, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.delay(RESTA),
      Animated.timing(opacita, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]);
    animazione.start(({ finished }) => { if (finished) togli(chiave, volta); });
    return () => animazione.stop();
  }, [volta]);

  return (
    <Animated.View style={[s.riga, { opacity: opacita }]}>
      <Text style={s.emoji}>{emoji}</Text>
      <Text style={[s.testo, { color: colore }]} numberOfLines={1}>{quanti ? `+${quanti} ` : ""}{nome}</Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  elenco: { position: "absolute", top: SOPRA_AVVISI, left: norm(10), zIndex: 11, flexWrap: "wrap", alignContent: "flex-start", alignItems: "flex-start", columnGap: norm(4) },
  riga:   { height: RIGA, marginBottom: SPAZIO, maxWidth: norm(130), flexDirection: "row", alignItems: "center", gap: norm(3), paddingHorizontal: norm(5), borderRadius: norm(5), backgroundColor: "rgba(5,5,8,0.55)" },
  emoji:  { fontSize: norm(10), lineHeight: norm(14) },
  testo:  { flexShrink: 1, fontSize: norm(11), lineHeight: norm(14), fontWeight: "700" },
});
