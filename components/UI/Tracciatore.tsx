import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import type { Rotta } from "@/lib/game/rotta";
import type { Obiettivo } from "@/lib/logic/traccia";

const AGGIORNA = 500; // millisecondi tra un calcolo della distanza e l'altro
type Props = { obiettivo: Obiettivo; rotta: React.MutableRefObject<Rotta | null>; guida: boolean; cambiaGuida: () => void; salta: () => void; smetti?: () => void };

// Riquadro dell'obiettivo sopra il mondo: cosa fare, quanto manca e pulsante per accendere la freccia
export function Tracciatore({ obiettivo, rotta, guida, cambiaGuida, salta, smetti }: Props) {
  const [passi, setPassi] = useState<number | null>(null);
  const [chiuso, setChiuso] = useState(false); // toccando il titolo resta solo quello, così si vede il mondo dietro

  // Un obiettivo nuovo si mostra sempre per intero
  useEffect(() => setChiuso(false), [obiettivo.chiave]);

  // Misura ogni tanto la distanza dalla meta; un passo sono due caselle
  useEffect(() => {
    // Una misura, in linea d'aria
    const misura = () => { const r = rotta.current, m = r?.meta; setPassi(r && m ? Math.round(Math.hypot(m.x - r.x, m.y - r.y) / 2) : null); };
    misura();
    const timer = setInterval(misura, AGGIORNA);
    return () => clearInterval(timer);
  }, [obiettivo.chiave]);

  return (
    <View style={[s.riquadro, obiettivo.tutorial && { borderColor: P.GOLD_LT }]} accessibilityLiveRegion="polite">
      <Pressable onPress={() => setChiuso(!chiuso)} accessibilityRole="button" accessibilityState={{ expanded: !chiuso }} accessibilityLabel={`${obiettivo.sopra}: ${obiettivo.titolo}. ${chiuso ? "Mostra" : "Nascondi"} i dettagli`} hitSlop={6}>
        <View style={s.testa}><Text style={s.sopra}>{obiettivo.sopra}</Text><Ionicons name={chiuso ? "chevron-down" : "chevron-up"} size={13} color="#C9BE9F" /></View>
        <Text style={s.titolo} numberOfLines={chiuso ? 1 : 2}>{obiettivo.titolo}</Text>
        {!chiuso && <Text style={s.testo}>{obiettivo.testo}</Text>}
      </Pressable>
      {!chiuso && <View style={s.riga}>
        {passi !== null && (
          <Pressable style={[s.pulsante, guida && s.acceso]} onPress={cambiaGuida} accessibilityRole="switch" accessibilityState={{ checked: guida }} accessibilityLabel={guida ? "Nascondi la freccia guida" : "Traccia: mostra la freccia guida"}>
            <Ionicons name="navigate" size={13} color={guida ? "#1A1206" : P.GOLD_LT} />
            <Text style={[s.pulsanteTxt, guida && { color: "#1A1206" }]}>{guida ? (passi < 2 ? "Sei arrivato" : `${passi.toLocaleString("it-IT")} passi`) : "Traccia"}</Text>
          </Pressable>
        )}
        {obiettivo.tutorial && <Pressable style={s.pulsante} onPress={salta} accessibilityRole="button" accessibilityLabel="Salta i primi passi"><Text style={s.pulsanteTxt}>Salta</Text></Pressable>}
        {smetti && <Pressable style={s.pulsante} onPress={smetti} accessibilityRole="button" accessibilityLabel="Smetti di tracciare questo luogo"><Text style={s.pulsanteTxt}>Smetti</Text></Pressable>}
      </View>}
    </View>
  );
}

const s = StyleSheet.create({
  riquadro:    { width: norm(172), padding: 9, borderRadius: norm(8), backgroundColor: "rgba(5,5,8,0.66)", borderWidth: 1, borderColor: "rgba(201,168,76,0.4)" },
  testa:       { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sopra:       { color: "#C9BE9F", fontSize: norm(10.5) },
  titolo:      { color: P.GOLD_LT, fontSize: norm(13), fontWeight: "800" },
  testo:       { color: P.TEXT, fontSize: norm(11.5), lineHeight: norm(15.5), marginTop: 2 },
  riga:        { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 7 },
  pulsante:    { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 34, paddingHorizontal: 11, borderRadius: 17, borderWidth: 1, borderColor: "rgba(201,168,76,0.6)" },
  acceso:      { backgroundColor: P.GOLD, borderColor: P.GOLD },
  pulsanteTxt: { color: P.GOLD_LT, fontSize: norm(11.5), fontWeight: "700" },
});
