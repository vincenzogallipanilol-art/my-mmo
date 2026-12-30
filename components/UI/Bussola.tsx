import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { gradiDi, luogoDaMostrare, scarto, segniVicini, territorioDavanti, type Rotta, type Segno } from "@/lib/game/rotta";

export const LARGHEZZA_BUSSOLA = norm(150);
const GRADO = norm(100) / 100;     // larghezza di un grado sulla striscia
const AGGIORNA = 400;              // millisecondi tra un controllo dei dintorni e l'altro
const GIRI = [-360, 0, 360];       // la striscia si ripete, così passando da Nord non si vede il salto

const CARDINALI = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
const NOMI = ["Nord", "Nord-Est", "Est", "Sud-Est", "Sud", "Sud-Ovest", "Ovest", "Nord-Ovest"];

type Dintorni = { verso: string | null; punto: string; segni: Segno[]; luogo: Segno | null };

// Bussola in stile Skyrim: striscia che scorre con la direzione di marcia, territorio verso cui si va e luogo vicino
export function Bussola({ rotta }: { rotta: React.MutableRefObject<Rotta | null> }) {
  const scorri = useRef(new Animated.Value(0)).current;
  const [dintorni, setDintorni] = useState<Dintorni | null>(null);

  // Segue l'eroe: gira la striscia con dolcezza e ogni tanto ricontrolla cosa c'è attorno
  useEffect(() => {
    let fotogramma = 0, gradi: number | null = null, controllato = 0, precedente = "";
    const segui = (ora: number) => {
      fotogramma = requestAnimationFrame(segui);
      const r = rotta.current;
      if (!r) return;
      const meta = gradiDi(r.dirX, r.dirY);
      const manca: number = gradi === null ? 0 : scarto(gradi, meta);
      if (gradi === null || Math.abs(manca) > 0.1) {
        gradi = gradi === null || Math.abs(manca) < 0.5 ? meta : (gradi + manca * 0.14 + 360) % 360;
        scorri.setValue(-gradi * GRADO);
      }
      if (ora - controllato < AGGIORNA) return;
      controllato = ora;
      const segni = segniVicini(r);
      const nuovi = { verso: territorioDavanti(r.x, r.y, meta), punto: NOMI[Math.round(meta / 45) % 8], segni, luogo: luogoDaMostrare(segni, meta) };
      // Ridisegna solo se è cambiato qualcosa di visibile
      const impronta = JSON.stringify(nuovi, (_k, v) => (typeof v === "number" ? Math.round(v) : v));
      if (impronta === precedente) return;
      precedente = impronta;
      setDintorni(nuovi);
    };
    fotogramma = requestAnimationFrame(segui);
    return () => cancelAnimationFrame(fotogramma);
  }, []);

  if (!dintorni) return null;
  const { verso, punto, segni, luogo } = dintorni;
  const meta = verso ? `Verso ${verso}` : "Verso il mare aperto";
  const vicino = luogo && (luogo.passi === 0 ? `Sei a ${luogo.nome}` : `${luogo.nome}, ${luogo.passi} ${luogo.passi === 1 ? "passo" : "passi"}`);

  return (
    <View style={s.bussola} pointerEvents="none" accessible accessibilityLabel={[punto, meta, vicino].filter(Boolean).join(". ")}>
      <View style={s.finestra}>
        <Animated.View style={[s.striscia, { transform: [{ translateX: scorri }] }]}>
          {GIRI.map((giro) => (
            <React.Fragment key={giro}>
              {CARDINALI.map((c, i) => (
                <Text key={c} style={[s.cardinale, i % 2 === 1 && s.minore, c === "N" && s.nord, { left: (giro + i * 45) * GRADO - norm(12) }]}>{c}</Text>
              ))}
              {segni.map((q) => (
                <View key={q.chiave} style={[s.segno, s[q.tipo], { left: (giro + q.gradi) * GRADO - norm(3) }]} />
              ))}
            </React.Fragment>
          ))}
        </Animated.View>
        <View style={s.tacca} />
      </View>
      <Text style={s.verso} numberOfLines={1}>{meta}</Text>
      {vicino && (
        <View style={s.riga}>
          <View style={[s.icona, luogo.tipo === "speciale" ? s.speciale : s.insediamento]} />
          <Text style={s.vicino} numberOfLines={1}>{vicino}</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  bussola:      { position: "absolute", top: norm(6), right: norm(10), width: LARGHEZZA_BUSSOLA, zIndex: 11, alignItems: "center", paddingBottom: norm(4), borderRadius: norm(6), backgroundColor: "rgba(5,5,8,0.55)", overflow: "hidden" },
  finestra:     { width: "100%", height: norm(27), overflow: "hidden", borderBottomWidth: 1, borderBottomColor: "rgba(201,168,76,0.45)" },
  striscia:     { position: "absolute", left: LARGHEZZA_BUSSOLA / 2, top: 0, bottom: 0, width: 0 },
  cardinale:    { position: "absolute", top: norm(3), width: norm(24), textAlign: "center", color: P.TEXT, fontSize: norm(12), lineHeight: norm(14), fontWeight: "800" },
  minore:       { color: "#A89F8B", fontSize: norm(9) },
  nord:         { color: P.GOLD_LT },
  segno:        { position: "absolute", top: norm(19), width: norm(6), height: norm(6) },
  insediamento: { backgroundColor: P.GOLD_LT, borderRadius: 1 },
  speciale:     { backgroundColor: P.ROSSO_LT, borderRadius: 1, transform: [{ rotate: "45deg" }] },
  nemico:       { backgroundColor: "#FF4D4D", borderRadius: norm(3) },
  tacca:        { position: "absolute", left: LARGHEZZA_BUSSOLA / 2 - 1, top: 0, width: 2, height: norm(4), backgroundColor: P.GOLD_LT },
  verso:        { maxWidth: "94%", marginTop: norm(3), color: P.GOLD_LT, fontSize: norm(11), lineHeight: norm(14), fontWeight: "700" },
  riga:         { maxWidth: "94%", flexDirection: "row", alignItems: "center", gap: norm(5) },
  icona:        { width: norm(5), height: norm(5) },
  vicino:       { flexShrink: 1, color: P.TEXT, fontSize: norm(10), lineHeight: norm(13), fontWeight: "600" },
});
