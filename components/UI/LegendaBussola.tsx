import React from "react";
import { Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { useOrizzontale } from "@/src/schermo";
import { FinestraScorrevole } from "@/components/UI/Adattivi";
import { STEMMI } from "@/lib/data/alyseum";
import { ICONE_LUOGHI, type TipoLuogo } from "@/lib/data/iconeMappa";

const NOMI_LUOGHI: [TipoLuogo, string][] = [["citta", "Città"], ["villaggio", "Villaggio"], ["speciale", "Luogo speciale o dungeon"], ["ignoto", "Luogo in cui non sei ancora entrato"], ["scoperta", "Qualcosa da scoprire"], ["carovana", "Carovana: ti porta in un'altra città"], ["passo", "Passo di montagna: la via tra le vette"], ["galleria", "Galleria: un dungeon breve che accorcia la strada"], ["rifugio", "Rifugio: ci si riposa una volta al giorno"], ["fucina", "Fucina: si forgia e si potenzia l'equipaggiamento"], ["banca", "Banca: investimenti e gestione del denaro"], ["arena", "Arena: sfide e tornei, nelle capitali"], ["gilda", "Sede delle gilde, nelle capitali"], ["bacheca", "Bacheca dei lavori, nella piazza"], ["raccolta", "Punto di raccolta: legna, erbe, minerali, cristalli"], ["quest", "Dove porta la tua missione"]];

// Colori del terreno sul radar
const QUOTE_LEGENDA: [string, string][] = [["#CDB280", "Strada: si cammina più in fretta"], ["#264E70", "Acqua profonda"], ["#5C98AC", "Acqua bassa: si attraversa piano"], ["#94845C", "Pendio: si sale con fatica"], ["#967658", "Alta montagna"], ["#F0F6FA", "Neve"]];

// Finestra che spiega ogni segno della bussola
export function LegendaBussola({ chiudi }: { chiudi: () => void }) {
  const orizzontale = useOrizzontale();
  return (
    <Modal visible transparent animationType="fade" onRequestClose={chiudi}>
      <Pressable style={s.velo} onPress={chiudi} accessibilityLabel="Chiudi la legenda">
        <FinestraScorrevole larga>
          <View style={[s.finestra, orizzontale && { maxWidth: 620 }]}>
            <Text style={s.titolo}>Legenda della bussola</Text>
            <View style={[s.righe, orizzontale && s.righeOrizzontale]}>
              <Riga largo={orizzontale} testo="Tu: la punta indica dove stai andando">
                <Svg width={18} height={18} viewBox="0 0 12 12"><Path d="M6 0.8 L10.4 11 L6 8.6 L1.6 11 Z" fill="#FFFFFF" stroke="#120E05" strokeWidth={1.2} /></Svg>
              </Riga>
              <Riga largo={orizzontale} testo="La tua meta: la freccia sul bordo indica da che parte andare">
                <Svg width={18} height={18} viewBox="0 0 12 12"><Path d="M6 0.6 L11.3 11.2 L6 9 L0.7 11.2 Z" fill={P.GOLD_LT} stroke="#120E05" strokeWidth={0.9} /></Svg>
              </Riga>
              <Riga largo={orizzontale} testo="La tua meta, quando è vicina"><Ionicons name="flag" size={16} color={P.GOLD_LT} /></Riga>
              <Riga largo={orizzontale} testo="Nemico: se lo tocchi inizia lo scontro"><View style={s.nemico} /></Riga>
              <Riga largo={orizzontale} testo="Capitale, con lo stemma della regione"><Image source={STEMMI.Mythalia} style={s.stemma} resizeMode="contain" /></Riga>
              {NOMI_LUOGHI.map(([tipo, nome]) => (
                <Riga key={tipo} largo={orizzontale} testo={nome}>
                  {ICONE_LUOGHI[tipo].immagine
                    ? <Image source={ICONE_LUOGHI[tipo].immagine} style={s.stemma} resizeMode="contain" />
                    : ICONE_LUOGHI[tipo].tracciato ? <Svg width={17} height={17} viewBox="0 0 12 12"><Path d={ICONE_LUOGHI[tipo].tracciato} fill={ICONE_LUOGHI[tipo].colore} stroke="#120E05" strokeWidth={0.8} /></Svg>
                    : <Ionicons name={ICONE_LUOGHI[tipo].simbolo as any} size={17} color={ICONE_LUOGHI[tipo].colore} />}
                </Riga>
              ))}
              {QUOTE_LEGENDA.map(([colore, testo]) => <Riga key={testo} largo={orizzontale} testo={testo}><View style={[s.campione, { backgroundColor: colore }]} /></Riga>)}
              <Riga largo={orizzontale} testo="Icona piccola sul bordo: luogo più lontano, in quella direzione"><Ionicons name="home" size={9} color="#EDE8DC" style={{ opacity: 0.75 }} /></Riga>
              <Riga largo={orizzontale} testo="Nord: è sempre in alto"><Text style={s.nord}>▲ N</Text></Riga>
              <Riga largo={orizzontale} testo="Accanto al nome del luogo: zona sicura"><View style={[s.nemico, { backgroundColor: "#2ECC71" }]} /></Riga>
              <Riga largo={orizzontale} testo="Accanto al nome del luogo: zona pericolosa"><View style={s.nemico} /></Riga>
            </View>
            <Text style={s.chiudi}>Tocca per chiudere</Text>
          </View>
        </FinestraScorrevole>
      </Pressable>
    </Modal>
  );
}

// Una riga: il segno a sinistra e il significato a destra
function Riga({ children, testo, largo }: { children: React.ReactNode; testo: string; largo: boolean }) {
  return (
    <View style={[s.riga, largo && { width: "48%" }]}>
      <View style={s.segno}>{children}</View>
      <Text style={s.testo}>{testo}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  velo:     { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "center", padding: 16 },
  finestra: { width: "100%", maxWidth: 400, backgroundColor: P.PANEL, borderWidth: 1, borderColor: P.GOLD, borderRadius: 10, padding: 18, gap: 12 },
  titolo:   { color: P.GOLD_LT, fontSize: 19, fontWeight: "700" },
  righe:    { gap: 8 },
  righeOrizzontale: { flexDirection: "row", flexWrap: "wrap", columnGap: "4%" },
  riga:     { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 26 },
  segno:    { width: 34, alignItems: "center" },
  testo:    { flex: 1, color: P.TEXT, fontSize: 14, lineHeight: 19 },
  nemico:   { width: 9, height: 9, borderRadius: 5, backgroundColor: "#FF4D4D" },
  campione: { width: 20, height: 14, borderRadius: 3, borderWidth: 1, borderColor: "rgba(0,0,0,0.6)" },
  stemma:   { width: 26, height: 26 },
  nord:     { color: P.GOLD_LT, fontSize: 13, fontWeight: "900" },
  chiudi:   { color: "#A79E90", fontSize: 12, textAlign: "center" },
});
