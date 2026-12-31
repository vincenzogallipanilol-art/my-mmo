import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";
import type { Rotta } from "@/lib/game/rotta";
import { metaScelta, type Obiettivo } from "@/lib/logic/traccia";

const AGGIORNA = 500; // millisecondi tra un calcolo della distanza e l'altro
type Props = { obiettivo: Obiettivo; rotta: React.MutableRefObject<Rotta | null>; guida: boolean; cambiaGuida: () => void; salta: () => void; smetti?: () => void };

// Riquadro della missione o della meta, sopra le barre vitali: titolo a sinistra, passi che mancano a destra; toccandolo si aprono dettagli e pulsanti
export function Tracciatore({ obiettivo, rotta, guida, cambiaGuida, salta, smetti }: Props) {
  const [passi, setPassi] = useState<number | null>(null);
  const orizzontale = useOrizzontale();
  const [aperto, setAperto] = useState(false);
  const esteso = aperto || !!obiettivo.tutorial; // nel tutorial le istruzioni si leggono sempre per intero

  // Un obiettivo nuovo parte chiuso
  useEffect(() => setAperto(false), [obiettivo.chiave]);

  // Misura ogni tanto la distanza dalla meta; un passo sono due caselle
  useEffect(() => {
    // Una misura, in linea d'aria
    const misura = () => { const r = rotta.current, m = r?.meta; setPassi(r && m ? Math.round(Math.hypot(m.x - r.x, m.y - r.y) / 2) : null); };
    misura();
    const timer = setInterval(misura, AGGIORNA);
    return () => clearInterval(timer);
  }, [obiettivo.chiave]);

  const distanza = passi === null ? "" : passi < 2 ? "Arrivato" : `${passi.toLocaleString("it-IT")} passi`;
  return (
    <View style={[s.riquadro, esteso && orizzontale && s.disteso, obiettivo.tutorial && { borderColor: P.GOLD_LT }]}>
      <Pressable style={esteso && orizzontale && { flex: 1 }} onPress={() => setAperto(!aperto)} accessibilityRole="button" accessibilityState={{ expanded: esteso }} accessibilityLabel={`${obiettivo.sopra}: ${obiettivo.titolo}. ${distanza}. ${aperto ? "Nascondi" : "Mostra"} i dettagli`} hitSlop={6}>
        {esteso && !orizzontale && <Text style={s.sopra}>{obiettivo.sopra}</Text>}
        <View style={s.testa}>
          <Ionicons name={metaScelta(obiettivo) ? "flag" : "book"} size={norm(12)} color={P.GOLD_LT} style={s.icona} />
          <Text style={s.titolo} numberOfLines={2}>{obiettivo.titolo}</Text>
          {!!distanza && <Text style={s.passi}>{distanza}</Text>}
        </View>
        {(esteso || !metaScelta(obiettivo)) && <Text style={s.testo} numberOfLines={esteso ? undefined : 1}>{obiettivo.testo}</Text>}
      </Pressable>
      {esteso && <View style={[s.riga, orizzontale && { marginTop: 0, marginBottom: 0 }]}>
        {passi !== null && (
          <Pressable style={[s.pulsante, guida && s.acceso]} onPress={cambiaGuida} accessibilityRole="switch" accessibilityState={{ checked: guida }} accessibilityLabel={guida ? "Nascondi la freccia guida" : "Mostra la freccia guida"}>
            <Ionicons name="navigate" size={13} color={guida ? "#1A1206" : P.GOLD_LT} />
            <Text style={[s.pulsanteTxt, guida && { color: "#1A1206" }]}>Freccia</Text>
          </Pressable>
        )}
        {obiettivo.tutorial && <Pressable style={s.pulsante} onPress={salta} accessibilityRole="button" accessibilityLabel="Salta i primi passi"><Text style={s.pulsanteTxt}>Salta</Text></Pressable>}
        {smetti && <Pressable style={s.pulsante} onPress={smetti} accessibilityRole="button" accessibilityLabel="Togli la meta"><Text style={s.pulsanteTxt}>Togli</Text></Pressable>}
      </View>}
    </View>
  );
}

const s = StyleSheet.create({
  riquadro:    { width: norm(212), paddingHorizontal: norm(8), paddingVertical: norm(5), borderRadius: norm(8), backgroundColor: "rgba(5,5,8,0.66)", borderWidth: 1, borderColor: "rgba(201,168,76,0.4)" },
  disteso:     { width: norm(350), flexDirection: "row", alignItems: "center", gap: norm(8) }, // in orizzontale i pulsanti stanno di lato, così sotto c'è posto per le barre
  sopra:       { color: "#C9BE9F", fontSize: norm(10) },
  testa:       { flexDirection: "row", alignItems: "flex-start", gap: norm(5) },
  icona:       { marginTop: norm(2) },
  titolo:      { flex: 1, color: P.GOLD_LT, fontSize: norm(12.5), lineHeight: norm(16), fontWeight: "800" },
  passi:       { color: P.TEXT, fontSize: norm(11.5), lineHeight: norm(16), fontWeight: "800" },
  testo:       { color: "#E2DBCD", fontSize: norm(11), lineHeight: norm(14.5) },
  riga:        { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 6, marginBottom: 2 },
  pulsante:    { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 34, paddingHorizontal: 11, borderRadius: 17, borderWidth: 1, borderColor: "rgba(201,168,76,0.6)" },
  acceso:      { backgroundColor: P.GOLD, borderColor: P.GOLD },
  pulsanteTxt: { color: P.GOLD_LT, fontSize: norm(11.5), fontWeight: "700" },
});
