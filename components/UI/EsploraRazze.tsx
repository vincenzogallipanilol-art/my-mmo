import React, { useMemo, useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { useOrizzontale } from "@/src/schermo";
import { RitrattoPersonaggio } from "@/components/UI/RitrattoPersonaggio";
import { aspettoIniziale, type Specie } from "@/lib/data/aspetto";
import { ELEMENTO_POPOLO, POPOLI, type Popolo } from "@/lib/data/popoli";
import { ALYSEUM, MAPPA_IMG, STEMMI, regionePerNome } from "@/lib/data/alyseum";

const VOLTO = 46;      // altezza dei volti nella striscia
const MAPPA_L = 300;   // larghezza massima della mappa nella scheda

// Striscia con i volti delle 12 razze: toccandone uno si apre la scheda di quel popolo
export function StrisciaRazze() {
  const [aperta, setAperta] = useState<Specie | null>(null);
  return (
    <View style={s.blocco}>
      <Pressable style={s.titoloRiga} onPress={() => setAperta(POPOLI[0].specie)} accessibilityRole="button">
        <Text style={s.titolo}>Esplora le 12 razze</Text>
        <Ionicons name="chevron-forward" size={16} color={P.GOLD_LT} />
      </Pressable>
      <Volti scelta={null} scegli={setAperta} />
      {aperta && <SchedaRazze specie={aperta} scegli={setAperta} chiudi={() => setAperta(null)} />}
    </View>
  );
}

// Fila di volti da scorrere, con il segno sotto ognuno
function Volti({ scelta, scegli }: { scelta: Specie | null; scegli: (s: Specie) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.volti} contentContainerStyle={s.voltiIn}>
      {POPOLI.map((p) => (
        <Pressable key={p.specie} onPress={() => scegli(p.specie)} style={[s.volto, scelta === p.specie && s.voltoScelto]} accessibilityRole="button" accessibilityLabel={`${p.nome}, ${p.segno}`}>
          <View style={s.voltoTaglio}><Ritratto specie={p.specie} altezza={VOLTO} zoom={2.6} /></View>
          <Text style={s.voltoSegno}>{p.simbolo}</Text>
          <Text style={s.voltoNome} numberOfLines={1}>{p.nome}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

// Ritratto di una razza con l'aspetto di partenza
function Ritratto({ specie, altezza, zoom = 1, animato = false }: { specie: Specie; altezza: number; zoom?: number; animato?: boolean }) {
  const aspetto = useMemo(() => aspettoIniziale(specie), [specie]);
  return <RitrattoPersonaggio specie={specie} aspetto={aspetto} altezza={altezza} zoom={zoom} animato={animato} nome={specie} />;
}

// Finestra con ritratto, segno, elemento, descrizione e posto sulla mappa della razza scelta
function SchedaRazze({ specie, scegli, chiudi }: { specie: Specie; scegli: (s: Specie) => void; chiudi: () => void }) {
  const orizzontale = useOrizzontale();
  const { width, height } = useWindowDimensions();
  const p = POPOLI.find((x) => x.specie === specie)!, el = ELEMENTO_POPOLO[p.elemento];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={chiudi}>
      <View style={s.velo}>
        <View style={[s.finestra, { maxHeight: height - 24 }, orizzontale && { maxWidth: 760 }]}>
          <View style={s.testa}>
            <Text style={s.testaTxt}>Le razze di Alyseum</Text>
            <Pressable onPress={chiudi} style={s.chiudi} accessibilityLabel="Chiudi"><Ionicons name="close" size={22} color={P.TEXT} /></Pressable>
          </View>
          <Volti scelta={specie} scegli={scegli} />
          <ScrollView contentContainerStyle={[s.corpo, orizzontale && s.corpoOrizzontale]}>
            <Ritratto specie={specie} altezza={orizzontale ? Math.min(200, height * 0.5) : 170} animato />
            <View style={[s.dati, orizzontale && { flex: 1 }]}>
              <Text style={s.nome}>{p.nome}</Text>
              <View style={s.etichette}>
                <Text style={s.etichetta}>{p.simbolo} {p.segno}</Text>
                <Text style={[s.etichetta, { color: el.colore }]}>{el.emoji} {p.elemento}</Text>
              </View>
              <Text style={s.descr}>{p.descrizione}</Text>
              <Terra popolo={p} larghezza={Math.min(MAPPA_L, width - 80)} />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// Mappa del mondo con la terra d'origine evidenziata dal suo stemma
function Terra({ popolo, larghezza }: { popolo: Popolo; larghezza: number }) {
  const k = larghezza / ALYSEUM.larghezza;
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.terra}>Terra natale: <Text style={{ color: P.GOLD_LT }}>{popolo.regioni.join(" e ")}</Text></Text>
      <View style={[s.mappa, { width: larghezza, height: ALYSEUM.altezza * k }]}>
        <Image source={MAPPA_IMG} style={{ width: larghezza, height: ALYSEUM.altezza * k }} resizeMode="stretch" />
        {popolo.regioni.map((nome) => {
          const r = regionePerNome(nome)!;
          return <Image key={nome} source={STEMMI[nome]} style={[s.stemma, { left: r.x * k - 14, top: r.y * k - 14 }]} resizeMode="contain" />;
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  blocco:      { width: "100%", maxWidth: 420, gap: 4 },
  titoloRiga:  { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, minHeight: 32 },
  titolo:      { color: P.GOLD_LT, fontSize: 14, fontWeight: "700", letterSpacing: 0.5 },
  volti:       { flexGrow: 0, flexShrink: 0, width: "100%" },
  voltiIn:     { gap: 6, paddingHorizontal: 4, paddingVertical: 4 },
  volto:       { width: 66, alignItems: "center", paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: "rgba(201,168,76,0.3)", backgroundColor: "rgba(5,5,8,0.8)" },
  voltoScelto: { borderColor: P.GOLD_LT, backgroundColor: "rgba(201,168,76,0.18)" },
  voltoTaglio: { width: 58, height: VOLTO, alignItems: "center", overflow: "hidden" },
  voltoSegno:  { color: P.GOLD_LT, fontSize: 16, lineHeight: 20 },
  voltoNome:   { color: P.TEXT, fontSize: 11 },
  velo:        { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", alignItems: "center", justifyContent: "center", padding: 12 },
  finestra:    { width: "100%", maxWidth: 440, backgroundColor: P.PANEL, borderWidth: 1, borderColor: P.GOLD, borderRadius: 10, overflow: "hidden" },
  testa:       { flexDirection: "row", alignItems: "center", paddingLeft: 16 },
  testaTxt:    { flex: 1, color: P.TEXT, fontSize: 16, fontWeight: "700" },
  chiudi:      { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  corpo:       { padding: 16, gap: 12, alignItems: "center" },
  corpoOrizzontale: { flexDirection: "row", alignItems: "flex-start" },
  dati:        { width: "100%", gap: 8 },
  nome:        { color: P.GOLD_LT, fontSize: 24, fontWeight: "700" },
  etichette:   { flexDirection: "row", gap: 16 },
  etichetta:   { color: P.TEXT, fontSize: 15, fontWeight: "600" },
  descr:       { color: P.TEXT, fontSize: 14, lineHeight: 20 },
  terra:       { color: "#B8B0A2", fontSize: 13 },
  mappa:       { borderRadius: 6, overflow: "hidden" },
  stemma:      { position: "absolute", width: 28, height: 28 },
});
