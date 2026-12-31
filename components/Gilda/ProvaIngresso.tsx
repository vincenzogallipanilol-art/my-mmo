import React, { useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import type { Gilda } from "@/lib/data/gilde";
import { tira, type Tiro } from "@/lib/logic/gilde";
import { calcolaStatTotali, lanciaD20 } from "@/components/Condivisi/Formulario";
import type { Personaggio } from "@/lib/personaggi";
import { FinestraScorrevole } from "@/components/UI/Adattivi";
import { Bottone, M } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { leggiTiro, tinta } from "./Comuni";

const GIRI = 7, ATTESA = 70; // facce mostrate mentre il dado gira e millisecondi per ognuna
const SERVONO = 2;           // turni da vincere su tre

// Prova d'ingresso: tre tiri di dado, ne bastano due. Se va male si può ricominciare subito
export function ProvaIngresso({ gilda, personaggio, superata, chiudi }: { gilda: Gilda; personaggio: Personaggio; superata: () => void; chiudi: () => void }) {
  const [tiri, setTiri] = useState<Tiro[]>([]);
  const [faccia, setFaccia] = useState<number | null>(null); // numero che si vede mentre il dado gira
  const gira = useRef(false);
  const { turni, titolo } = gilda.prova, colore = tinta(gilda), stat = calcolaStatTotali(personaggio);
  const vinti = tiri.filter((t) => t.riesce).length, persi = tiri.length - vinti;
  const vinta = vinti >= SERVONO, persa = persi > turni.length - SERVONO, turno = turni[tiri.length], ultimo = tiri[tiri.length - 1];

  // Fa girare il dado e poi scopre il risultato
  async function lancia() {
    if (gira.current || !turno) return;
    gira.current = true;
    for (let i = 0; i < GIRI; i++) { setFaccia(lanciaD20()); await new Promise((fatto) => setTimeout(fatto, ATTESA)); }
    setTiri((prima) => [...prima, tira(personaggio, turno.stat, turno.difficolta)]);
    setFaccia(null);
    gira.current = false;
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={chiudi}>
      <View style={s.velo}>
        <FinestraScorrevole>
          <View style={[s.finestra, { borderColor: colore }]}>
            <Text style={s.titolo}>{titolo}</Text>
            <View style={s.segni} accessibilityLabel={`${vinti} turni vinti, ${persi} persi`}>
              {turni.map((_, i) => <View key={i} style={[s.segno, tiri[i] && { backgroundColor: tiri[i].riesce ? M.VERDE : M.ROSSO, borderColor: tiri[i].riesce ? M.VERDE : M.ROSSO }]} />)}
            </View>
            <View style={[s.dado, { borderColor: colore }]}><Text style={s.numero}>{faccia ?? ultimo?.dado ?? "20"}</Text></View>
            {ultimo && faccia === null && <Text style={[s.esito, { color: ultimo.riesce ? M.VERDE : M.ROSSO }]}>{leggiTiro(ultimo, turni[tiri.length - 1].difficolta)}</Text>}
            {vinta ? (
              <>
                <Text style={s.testo}>Prova superata! {gilda.maestroNome} ti fa un cenno: le porte sono aperte.</Text>
                <Bottone testo="Entra nella gilda" colore={colore} stile={s.intero} onPress={superata} />
              </>
            ) : persa ? (
              <>
                <Text style={s.testo}>Non è andata. {gilda.maestroNome} non sembra sorpreso, ma la porta resta aperta.</Text>
                <Bottone testo="Riprova" colore={colore} stile={s.intero} onPress={() => setTiri([])} />
              </>
            ) : (
              <>
                <Text style={s.testo}>{turno.testo}</Text>
                <Text style={s.nota}>Tiri con {turno.stat.toUpperCase()} ({stat[turno.stat]}): serve almeno {turno.difficolta}</Text>
                <Bottone testo="Lancia il dado" colore={colore} spento={faccia !== null} stile={s.intero} onPress={lancia} />
              </>
            )}
            <Bottone testo={vinta ? "Non adesso" : "Lascia perdere"} colore={M.SPENTO} stile={s.intero} onPress={chiudi} />
          </View>
        </FinestraScorrevole>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  velo:     { flex: 1, justifyContent: "center", alignItems: "center", padding: norm(16), backgroundColor: "rgba(8,7,14,0.85)" },
  finestra: { width: "100%", maxWidth: norm(360), alignItems: "center", gap: norm(10), padding: norm(16), borderWidth: 2, borderRadius: norm(10), backgroundColor: M.RIQUADRO },
  titolo:   { color: P.GOLD_LT, fontSize: norm(17), fontWeight: "900", textAlign: "center" },
  segni:    { flexDirection: "row", gap: norm(8) },
  segno:    { width: norm(16), height: norm(16), borderWidth: 2, borderColor: M.SPENTO, borderRadius: norm(4) },
  dado:     { width: norm(72), height: norm(72), alignItems: "center", justifyContent: "center", borderWidth: 3, borderRadius: norm(14), backgroundColor: M.FONDO },
  numero:   { color: P.TEXT, fontSize: norm(32), fontWeight: "900" },
  esito:    { fontSize: norm(13), fontWeight: "700", textAlign: "center" },
  testo:    { color: P.TEXT, fontSize: norm(14), lineHeight: norm(20), textAlign: "center" },
  nota:     { color: M.NOTA, fontSize: norm(12.5), textAlign: "center" },
  intero:   { flexGrow: 0, width: "100%" },
});
