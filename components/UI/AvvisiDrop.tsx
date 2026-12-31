import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { norm } from "@/src/schermo";
import { IconaValuta, type Valuta } from "@/components/UI/IconaValuta";

// Una riga di avviso; "volta" aumenta quando la stessa cosa viene trovata di nuovo; "valuta" mostra la sua icona al posto dell'emoji
export type Avviso = { chiave: string; emoji?: string; valuta?: Valuta; nome: string; quanti?: number; colore: string; volta: number };

export const MAX_AVVISI = 6;
const RIGA = norm(17);
const SPAZIO = norm(2);
const RESTA = 2500;                  // millisecondi in cui una riga resta a schermo

// Elenco di ciò che si trova camminando, accanto alle barre vitali
export function AvvisiDrop({ avvisi, togli }: { avvisi: Avviso[]; togli: (chiave: string, volta: number) => void }) {
  return (
    <View style={s.elenco} pointerEvents="none">
      {avvisi.map((a) => <Riga key={a.chiave} avviso={a} togli={togli} />)}
    </View>
  );
}

// Una riga: compare, resta un po' e svanisce; se la quantità aumenta ricomincia ad aspettare
function Riga({ avviso, togli }: { avviso: Avviso; togli: (chiave: string, volta: number) => void }) {
  const opacita = useRef(new Animated.Value(0)).current;
  const { chiave, volta, emoji, valuta, nome, quanti, colore } = avviso;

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
      {valuta ? <IconaValuta valuta={valuta} lato={norm(12)} /> : <Text style={s.emoji}>{emoji}</Text>}
      <Text style={[s.testo, { color: colore }]} numberOfLines={1}>{quanti ? `+${quanti} ` : ""}{nome}</Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  elenco: { height: MAX_AVVISI * (RIGA + SPAZIO), alignItems: "flex-start" },
  riga:   { height: RIGA, marginBottom: SPAZIO, maxWidth: norm(124), flexDirection: "row", alignItems: "center", gap: norm(3), paddingHorizontal: norm(5), borderRadius: norm(5), backgroundColor: "rgba(5,5,8,0.55)" },
  emoji:  { fontSize: norm(10), lineHeight: norm(14) },
  testo:  { flexShrink: 1, fontSize: norm(11), lineHeight: norm(14), fontWeight: "700" },
});
