import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { DueColonne } from "@/components/UI/Adattivi";
import { Bottone, M, Pannello, Scelta } from "@/components/UI/Pannelli";
import { formatFull } from "@/components/Condivisi/Formulario";
import { ARGENTO_PER_ORO } from "@/lib/personaggi";
import { calcolaCambio, cambia, deposita, inBanca, inTasca, NOMI_VALUTE, preleva, VALUTE, type Valuta } from "@/lib/logic/banca";
import { norm } from "@/src/schermo";
import { CampoQuantita, Importo, Riga, type PropsScheda } from "./Comuni";

// Scheda dello sportello: deposito, prelievo e cambio tra argento e oro
export default function Sportello({ p, occupato, esegui }: PropsScheda) {
  const [verso, setVerso] = useState<"deposita" | "preleva">("deposita");
  const [valuta, setValuta] = useState<Valuta>("argento");
  const [testo, setTesto] = useState("");
  const [da, setDa] = useState<"argento" | "oro">("argento");
  const [testoCambio, setTestoCambio] = useState("");

  const massimo = verso === "deposita" ? inTasca(p, valuta) : inBanca(p, valuta), n = Number(testo);
  const a = da === "oro" ? "argento" : "oro", nCambio = Number(testoCambio), { dai, ricevi } = calcolaCambio(da, nCambio);

  // Esegue il deposito o il prelievo scelto e svuota il campo
  async function conferma() {
    const quanto = `${formatFull(n)} ${NOMI_VALUTE[valuta].toLowerCase()}`;
    if (await esegui((x) => (verso === "deposita" ? deposita : preleva)(x, valuta, n), verso === "deposita" ? `Depositati: ${quanto}` : `Prelevati: ${quanto}`)) setTesto("");
  }

  // Esegue il cambio e svuota il campo
  async function confermaCambio() {
    if (await esegui((x) => cambia(x, da, nCambio), `Cambio fatto: hai ricevuto ${formatFull(ricevi)} ${a}`)) setTestoCambio("");
  }

  return (
    <DueColonne gap={norm(10)} separa={norm(10)}>
      <Pannello titolo="Conto" stile={s.alto}>
        <View style={s.scelte}>
          <View style={s.cresce}><Scelta testo="Deposita" attivo={verso === "deposita"} onPress={() => { setVerso("deposita"); setTesto(""); }} /></View>
          <View style={s.cresce}><Scelta testo="Preleva" attivo={verso === "preleva"} onPress={() => { setVerso("preleva"); setTesto(""); }} /></View>
        </View>
        <View style={s.scelte}>
          {VALUTE.map((v) => <View key={v} style={s.cresce}><Scelta testo={NOMI_VALUTE[v]} attivo={valuta === v} onPress={() => { setValuta(v); setTesto(""); }} /></View>)}
        </View>
        <Riga nome="Addosso"><Importo valuta={valuta} n={inTasca(p, valuta)} /></Riga>
        <Riga nome="In banca"><Importo valuta={valuta} n={inBanca(p, valuta)} /></Riga>
        <CampoQuantita valore={testo} cambia={setTesto} massimo={massimo} nome={verso === "deposita" ? "Quanto depositi" : "Quanto prelevi"} />
        <Bottone testo={n > massimo ? "Non ne hai abbastanza" : verso === "deposita" ? "Deposita" : "Preleva"} spento={occupato || n <= 0 || n > massimo} onPress={conferma} />
        <Text style={s.nota}>I soldi in banca si spendono anche nella Bottega e nel Mercato dello Store. Per i mercanti servono addosso.</Text>
      </Pannello>

      <Pannello titolo="Cambio" destra={`${ARGENTO_PER_ORO} argento = 1 oro`} stile={s.alto}>
        <View style={s.scelte}>
          <View style={s.cresce}><Scelta testo="Argento in oro" attivo={da === "argento"} onPress={() => { setDa("argento"); setTestoCambio(""); }} /></View>
          <View style={s.cresce}><Scelta testo="Oro in argento" attivo={da === "oro"} onPress={() => { setDa("oro"); setTestoCambio(""); }} /></View>
        </View>
        <Riga nome="Addosso"><Importo valuta={da} n={inTasca(p, da)} /></Riga>
        <CampoQuantita valore={testoCambio} cambia={setTestoCambio} massimo={inTasca(p, da)} nome={da === "argento" ? "Quanto argento cambi" : "Quanto oro cambi"} />
        <Riga nome="Dai"><Importo valuta={da} n={dai} /></Riga>
        <Riga nome="Ricevi"><Importo valuta={a} n={ricevi} /></Riga>
        <Bottone testo={nCambio > inTasca(p, da) ? "Non ne hai abbastanza" : nCambio > 0 && ricevi === 0 ? `Servono almeno ${ARGENTO_PER_ORO} argento` : "Cambia"} spento={occupato || ricevi <= 0 || nCambio > inTasca(p, da)} onPress={confermaCambio} />
      </Pannello>
    </DueColonne>
  );
}

const s = StyleSheet.create({
  alto:   { flexGrow: 1 },
  cresce: { flex: 1 },
  scelte: { flexDirection: "row", gap: norm(6) },
  nota:   { color: M.NOTA, fontSize: norm(12), lineHeight: norm(17) },
});
