import React, { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import Borsa from "@/components/Banca/Borsa";
import type { PropsScheda } from "@/components/Banca/Comuni";
import Fondi from "@/components/Banca/Fondi";
import { IconaMerce } from "@/components/Banca/IconaMerce";
import Riepilogo from "@/components/Banca/Riepilogo";
import Sportello from "@/components/Banca/Sportello";
import { IconaValuta } from "@/components/UI/IconaValuta";
import { M, Schede } from "@/components/UI/Pannelli";
import { MERCI } from "@/lib/data/merci";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

type Scheda = "riepilogo" | "sportello" | "fondi" | "borsa";
const DURATA_AVVISO = 3500; // millisecondi

const LATO = norm(20);
const VOCI: { id: Scheda; nome: string; icona: React.ReactNode }[] = [
  { id: "riepilogo", nome: "Riepilogo", icona: <IconaValuta valuta="argento" lato={LATO} /> },
  { id: "sportello", nome: "Conto", icona: <IconaValuta valuta="oro" lato={LATO} /> },
  { id: "fondi", nome: "Fondi", icona: <IconaValuta valuta="diamanti" lato={LATO} /> },
  { id: "borsa", nome: "Borsa", icona: <IconaMerce merce={MERCI.find((m) => m.id === "spezie")!} lato={LATO} /> },
];

// Banca delle città: riepilogo dei soldi, conto e cambio, fondi, borsa delle merci
export default function Finanza() {
  const { personaggio, aggiornaStat } = useAuth();
  const { citta } = useLocalSearchParams<{ citta?: string }>();
  const [scheda, setScheda] = useState<Scheda>("riepilogo");
  const [avviso, setAvviso] = useState<{ testo: string; errore: boolean } | null>(null);
  const [occupato, setOccupato] = useState(false);
  const inCorso = useRef(false); // blocca subito il doppio tocco, senza aspettare che lo schermo si aggiorni

  // L'avviso sparisce da solo dopo qualche secondo
  useEffect(() => {
    if (!avviso) return;
    const t = setTimeout(() => setAvviso(null), DURATA_AVVISO);
    return () => clearTimeout(t);
  }, [avviso]);

  // Esegue un'operazione una alla volta: calcola le modifiche, le salva e mostra com'è andata
  const esegui: PropsScheda["esegui"] = async (operazione, fatto) => {
    if (!personaggio || inCorso.current) return false;
    const modifiche = operazione(personaggio);
    if (!modifiche) { setAvviso({ testo: "Operazione non possibile", errore: true }); return false; }
    inCorso.current = true;
    setOccupato(true);
    try {
      await aggiornaStat(modifiche);
      setAvviso({ testo: fatto, errore: false });
      return true;
    } catch {
      setAvviso({ testo: "Salvataggio non riuscito, riprova", errore: true });
      return false;
    } finally {
      inCorso.current = false;
      setOccupato(false);
    }
  };

  if (!personaggio) return null;
  const props: PropsScheda = { p: personaggio, occupato, esegui };
  const striscia = avviso && (
    <View style={s.avviso} pointerEvents="none" accessibilityLiveRegion="polite">
      <Text style={[s.avvisoTxt, { borderColor: avviso.errore ? M.ROSSO : M.VERDE }]}>{avviso.testo}</Text>
    </View>
  );

  return (
    <View style={s.pagina}>
      <Text style={s.titolo} accessibilityRole="header" numberOfLines={1}>{citta ? `Banca di ${citta}` : "Banca"}</Text>
      <Schede voci={VOCI} attiva={scheda} cambia={setScheda} />
      <ScrollView key={scheda} style={s.scorre} contentContainerStyle={s.contenuto} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {scheda === "riepilogo" && <Riepilogo {...props} />}
        {scheda === "sportello" && <Sportello {...props} />}
        {scheda === "fondi" && <Fondi {...props} />}
        {scheda === "borsa" && <Borsa {...props} avviso={striscia} />}
      </ScrollView>
      {striscia}
    </View>
  );
}

const s = StyleSheet.create({
  pagina:    { flex: 1, backgroundColor: M.FONDO },
  titolo:    { flexShrink: 0, paddingHorizontal: norm(14), paddingTop: norm(4), color: P.GOLD_LT, fontSize: norm(17), fontWeight: "800" },
  scorre:    { flex: 1 },
  contenuto: { padding: norm(10), paddingBottom: norm(40) },
  avviso:    { position: "absolute", left: norm(14), right: norm(14), bottom: norm(12), alignItems: "center" },
  avvisoTxt: { paddingVertical: norm(9), paddingHorizontal: norm(16), borderWidth: 2, borderRadius: norm(8), backgroundColor: M.RIQUADRO, color: P.TEXT, fontSize: norm(13.5), fontWeight: "800", textAlign: "center" },
});
