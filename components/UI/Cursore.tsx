import React, { useRef } from "react";
import { GestureResponderEvent, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { P } from "@/src/theme";

type Props = { nome: string; valore: number; estremi: [string, string]; onCambia: (valore: number) => void };

const PASSO = 5; // scatto dei pulsanti − e +

// Cursore da 0 a 100: si trascina, si tocca in un punto o si regola con − e +
export function Cursore({ nome, valore, estremi, onCambia }: Props) {
  const larghezza = useRef(1);

  // Trasforma la posizione del dito in un valore da 0 a 100
  const muovi = (e: GestureResponderEvent) => imposta(((e.nativeEvent.locationX - RAGGIO) / Math.max(1, larghezza.current - RAGGIO * 2)) * 100);

  // Comunica il nuovo valore, restando nei limiti
  const imposta = (v: number) => {
    const nuovo = Math.max(0, Math.min(100, Math.round(v)));
    if (nuovo !== valore) onCambia(nuovo);
  };

  return (
    <View>
      <View style={s.riga}>
        <TouchableOpacity style={s.pulsante} onPress={() => imposta(valore - PASSO)} accessibilityLabel={`${nome}: meno`}>
          <Text style={s.segno}>−</Text>
        </TouchableOpacity>
        <View
          style={[s.zona, Platform.OS === "web" ? ({ touchAction: "pan-y", cursor: "pointer" } as object) : null]}
          onLayout={(e) => { larghezza.current = e.nativeEvent.layout.width; }}
          onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
          onResponderGrant={muovi} onResponderMove={muovi}
          accessible accessibilityRole="adjustable" accessibilityLabel={nome} aria-valuemin={0} aria-valuemax={100} aria-valuenow={valore}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) => imposta(valore + (e.nativeEvent.actionName === "increment" ? PASSO : -PASSO))}
        >
          <View style={s.interno} pointerEvents="none">
            <View style={s.binario} />
            <View style={[s.pieno, { width: `${valore}%` }]} />
            <View style={[s.pomello, { left: `${valore}%` }]} />
          </View>
        </View>
        <TouchableOpacity style={s.pulsante} onPress={() => imposta(valore + PASSO)} accessibilityLabel={`${nome}: più`}>
          <Text style={s.segno}>+</Text>
        </TouchableOpacity>
      </View>
      <View style={s.estremi}>
        <Text style={s.estremo}>{estremi[0]}</Text>
        <Text style={s.estremo}>{estremi[1]}</Text>
      </View>
    </View>
  );
}

const RAGGIO = 11;

const s = StyleSheet.create({
  riga:     { flexDirection: "row", alignItems: "center" },
  pulsante: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  segno:    { color: P.GOLD, fontSize: 24, lineHeight: 28 },
  zona:     { flex: 1, height: 44, justifyContent: "center", paddingHorizontal: RAGGIO },
  interno:  { height: 22, justifyContent: "center" },
  binario:  { height: 4, borderRadius: 2, backgroundColor: "#3A332A" },
  pieno:    { position: "absolute", left: 0, height: 4, borderRadius: 2, backgroundColor: P.GOLD },
  pomello:  { position: "absolute", width: RAGGIO * 2, height: RAGGIO * 2, marginLeft: -RAGGIO, borderRadius: RAGGIO, backgroundColor: P.GOLD_LT, borderWidth: 2, borderColor: P.BG },
  estremi:  { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 44, marginTop: -6 },
  estremo:  { color: "#9A9183", fontSize: 12 },
});
