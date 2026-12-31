import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, Modal, Platform, StyleSheet, Text, View } from "react-native";
import { FinestraScorrevole } from "@/components/UI/Adattivi";
import { IconaValuta } from "@/components/UI/IconaValuta";
import { Bottone, M } from "@/components/UI/Pannelli";
import { dadoPng } from "@/lib/game/icone";
import { SOGLIA_PROVA, descriviOggetto, type Compenso, type Prova, type Riepilogo } from "@/lib/logic/lavori";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

const NITIDA = Platform.OS === "web" ? ({ imageRendering: "pixelated" } as object) : null;
const DURATA_LANCIO = 900; // millisecondi in cui il dado gira
const ESITI: Record<Prova["esito"], { titolo: string; colore: string }> = {
  venti:    { titolo: "Venti! Paga doppia", colore: M.GIALLO },
  riuscita: { titolo: "Ottimo lavoro, paga extra", colore: M.VERDE },
  fallita:  { titolo: "È andata male, paga ridotta", colore: M.ROSSO },
};

// Monete e oggetti di un compenso, uno accanto all'altro
export function RigaCompenso({ paga, exp, grande = false }: { paga: Compenso; exp: number; grande?: boolean }) {
  const testo = [s.valore, grande && s.valoreGrande], lato = norm(grande ? 20 : 15), oggetto = paga.oggetto ? descriviOggetto(paga.oggetto) : null;
  return (
    <View style={[s.compenso, grande && s.compensoGrande]}>
      {paga.oro > 0 && <View style={s.voce}><IconaValuta valuta="oro" lato={lato} /><Text style={testo}>{paga.oro} oro</Text></View>}
      {paga.argento > 0 && <View style={s.voce}><IconaValuta valuta="argento" lato={lato} /><Text style={testo}>{paga.argento} argento</Text></View>}
      {oggetto && <View style={s.voce}><Text style={testo}>{oggetto.emoji} {paga.quantita} {oggetto.nome}</Text></View>}
      <View style={s.voce}><Text style={[testo, { color: M.VIOLA }]}>+{exp} exp</Text></View>
    </View>
  );
}

// Dado che gira e si ferma sul numero uscito; avvisa quando è fermo
function DadoProva({ prova, fermo, onFermo }: { prova: Prova; fermo: boolean; onFermo: () => void }) {
  const giro = useRef(new Animated.Value(0)).current;
  const [faccia, setFaccia] = useState(1);
  useEffect(() => {
    const cambia = setInterval(() => setFaccia(1 + Math.floor(Math.random() * 20)), 80);
    Animated.timing(giro, { toValue: 1, duration: DURATA_LANCIO, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== "web" }).start();
    const fine = setTimeout(() => { clearInterval(cambia); onFermo(); }, DURATA_LANCIO);
    return () => { clearInterval(cambia); clearTimeout(fine); giro.stopAnimation(); };
  }, []);
  return (
    <Animated.View style={[s.dado, { transform: [{ rotate: giro.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "720deg"] }) }] }]} accessible accessibilityLabel={fermo ? `Dado: ${prova.dado}` : "Il dado sta girando"}>
      <Image source={{ uri: dadoPng(fermo ? ESITI[prova.esito].colore : "#D8CFB8") }} style={[s.dadoDisegno, NITIDA]} fadeDuration={0} />
      <Text style={s.numero}>{fermo ? prova.dado : faccia}</Text>
    </Animated.View>
  );
}

// Finestra di fine turno: prova del dado, paga, esperienza, livello e grado raggiunti
export function EsitoLavoro({ esito, onClose }: { esito: Riepilogo; onClose: () => void }) {
  const { lavoro, prova, paga, exp, livello, grado } = esito;
  const [fermo, setFermo] = useState(!prova);
  const colore = fermo && prova ? ESITI[prova.esito].colore : P.GOLD;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.velo}>
        <FinestraScorrevole>
          <View style={[s.finestra, { borderColor: colore }]}>
            <Text style={s.titolo} accessibilityRole="header">{lavoro.emoji} {lavoro.nome}</Text>
            {prova ? <DadoProva prova={prova} fermo={fermo} onFermo={() => setFermo(true)} /> : <Text style={s.testo}>Turno finito</Text>}
            {prova && (
              <>
                <Text style={[s.esito, { color: fermo ? colore : M.NOTA }]}>{fermo ? ESITI[prova.esito].titolo : "Com'è andata?"}</Text>
                <Text style={s.testo}>{!fermo ? `Serve ${SOGLIA_PROVA} o più` : prova.dado === 20 || prova.dado === 1 ? `Dado ${prova.dado}: ${prova.dado === 20 ? "riesce" : "fallisce"} sempre` : `Dado ${prova.dado} + ${lavoro.stat!.toUpperCase()} ${prova.bonus} = ${prova.totale}, serviva ${SOGLIA_PROVA}`}</Text>
              </>
            )}
            <View style={[s.premi, !fermo && s.nascosto]}>
              <RigaCompenso paga={paga} exp={exp} grande />
              {grado && <Text style={[s.esito, { color: P.GOLD_LT }]}>Nuovo grado: {grado}</Text>}
              {livello && <Text style={[s.esito, { color: M.VIOLA }]}>Sei salito al livello {livello}!</Text>}
            </View>
            <Bottone testo="Continua" spento={!fermo} stile={s.intero} onPress={onClose} />
          </View>
        </FinestraScorrevole>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  compenso:    { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: norm(12), rowGap: norm(4) },
  compensoGrande: { justifyContent: "center", columnGap: norm(16), rowGap: norm(8) },
  voce:        { flexDirection: "row", alignItems: "center", gap: norm(4) },
  valore:      { color: P.TEXT, fontSize: norm(12.5), fontWeight: "700" },
  valoreGrande: { fontSize: norm(16), fontWeight: "800" },
  velo:        { flex: 1, justifyContent: "center", padding: norm(16), backgroundColor: "rgba(5,4,10,0.86)" },
  finestra:    { width: "100%", alignItems: "center", gap: norm(10), padding: norm(16), borderWidth: 2, borderRadius: norm(8), backgroundColor: M.RIQUADRO },
  titolo:      { color: P.GOLD_LT, fontSize: norm(17), fontWeight: "800", textAlign: "center" },
  testo:       { color: M.NOTA, fontSize: norm(13), textAlign: "center" },
  esito:       { fontSize: norm(15), fontWeight: "800", textAlign: "center" },
  dado:        { width: norm(88), height: norm(88), alignItems: "center", justifyContent: "center" },
  dadoDisegno: { position: "absolute", width: "100%", height: "100%" },
  numero:      { color: "#1A1206", fontSize: norm(24), fontWeight: "900" },
  premi:       { alignSelf: "stretch", alignItems: "center", gap: norm(8), paddingVertical: norm(6) },
  nascosto:    { opacity: 0 },
  intero:      { alignSelf: "stretch" },
});
