import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { DueColonne } from "@/components/UI/Adattivi";
import { Bottone, M, Pannello, Scelta } from "@/components/UI/Pannelli";
import { formatFull } from "@/components/Condivisi/Formulario";
import { calcolaRitiro, isScaduto, PERIODI, TASSI_FISSI, TASSI_VAR_RANGE, tempoRimasto, type Periodo } from "@/lib/data/finanza";
import { apriFondo, disponibile, NOMI_VALUTE, ritiraFondo, VALUTE } from "@/lib/logic/banca";
import type { Investimento } from "@/lib/personaggi";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { CampoQuantita, Importo, Riga, type PropsScheda } from "./Comuni";

const TIPI = [["fisso", "Fisso"], ["variabile", "Variabile"]] as const;

// Scrive un tasso con il segno e la virgola italiana
function percento(t: number): string {
  return `${t > 0 ? "+" : ""}${String(t).replace(".", ",")}%`;
}

// Monete che tornano a una certa percentuale, una accanto all'altra
function Ritorno({ valuta, importo, tasso }: { valuta: Investimento["valuta"]; importo: number; tasso: number }) {
  const r = calcolaRitiro(valuta, importo, tasso), voci = VALUTE.filter((v) => r[v] > 0).reverse();
  return <View style={s.ritorno}>{(voci.length ? voci : [valuta]).map((v) => <Importo key={v} valuta={v} n={r[v]} />)}</View>;
}

// Un fondo aperto: quanto vale, quanto manca e il pulsante per ritirarlo
function Aperto({ f, occupato, ritira }: { f: Investimento; occupato: boolean; ritira: () => void }) {
  const pronto = isScaduto(f.started_at, f.periodo_giorni), nascosto = !!f.tasso_nascosto && !pronto;
  return (
    <Pannello titolo={f.tipo === "fisso" ? "Fondo fisso" : "Fondo variabile"} destra={`${f.periodo_giorni} giorni`} colore={pronto ? M.VERDE : M.SPENTO}>
      <Riga nome="Investiti"><Importo valuta={f.valuta} n={f.importo} /></Riga>
      <Riga nome="Tasso">{nascosto ? "Si scopre alla scadenza" : percento(f.tasso_perc)}</Riga>
      {!nascosto && <Riga nome="Al ritiro"><Ritorno valuta={f.valuta} importo={f.importo} tasso={f.tasso_perc} /></Riga>}
      <Bottone testo={pronto ? "Ritira" : `Pronto tra ${tempoRimasto(f.started_at, f.periodo_giorni)}`} colore={pronto ? M.VERDE : M.SPENTO} spento={!pronto || occupato} onPress={ritira} />
    </Pannello>
  );
}

// Scheda dei fondi: aprirne uno nuovo, seguire quelli aperti e rivedere quelli ritirati
export default function Fondi({ p, occupato, esegui }: PropsScheda) {
  const [tipo, setTipo] = useState<Investimento["tipo"]>("fisso");
  const [valuta, setValuta] = useState<Investimento["valuta"]>("oro");
  const [periodo, setPeriodo] = useState<Periodo>(15);
  const [testo, setTesto] = useState("");

  const tutti = p.investimenti ?? [], aperti = tutti.filter((i) => !i.ritirato), chiusi = tutti.filter((i) => i.ritirato).slice(-10).reverse();
  const massimo = disponibile(p, valuta), n = Number(testo), [min, max] = TASSI_VAR_RANGE[periodo];

  // Apre il fondo scelto e svuota il campo
  async function apri() {
    if (await esegui((x) => apriFondo(x, tipo, valuta, n, periodo), `Fondo aperto per ${periodo} giorni`)) setTesto("");
  }

  return (
    <DueColonne gap={norm(10)} separa={norm(10)}>
      <Pannello titolo="Apri un fondo" stile={s.alto}>
        <View style={s.scelte}>{TIPI.map(([id, nome]) => <View key={id} style={s.cresce}><Scelta testo={nome} attivo={tipo === id} onPress={() => setTipo(id)} /></View>)}</View>
        <Text style={s.nota}>{tipo === "fisso" ? "Il guadagno è garantito e lo sai subito." : "In media rende più del fisso, ma puoi anche perdere. Il tasso si scopre alla scadenza."}</Text>
        <View style={s.scelte}>{(["oro", "diamanti"] as const).map((v) => <View key={v} style={s.cresce}><Scelta testo={NOMI_VALUTE[v]} attivo={valuta === v} onPress={() => { setValuta(v); setTesto(""); }} /></View>)}</View>
        <View style={s.durate}>
          {PERIODI.map((g) => (
            <View key={g} style={s.durata}>
              <Scelta testo={`${g} giorni`} attivo={periodo === g} onPress={() => setPeriodo(g)} />
              <Text style={[s.tasso, { color: tipo === "fisso" ? M.VERDE : M.VIOLA }]}>{tipo === "fisso" ? percento(TASSI_FISSI[g]) : `da ${percento(TASSI_VAR_RANGE[g][0])} a ${percento(TASSI_VAR_RANGE[g][1])}`}</Text>
            </View>
          ))}
        </View>
        <Riga nome="Tra tasca e banca"><Importo valuta={valuta} n={massimo} /></Riga>
        <CampoQuantita valore={testo} cambia={setTesto} massimo={massimo} nome="Quanto investi" />
        {tipo === "fisso" ? (
          <Riga nome="Al ritiro"><Ritorno valuta={valuta} importo={n} tasso={TASSI_FISSI[periodo]} /></Riga>
        ) : (
          <>
            <Riga nome="Se va male"><Ritorno valuta={valuta} importo={n} tasso={min} /></Riga>
            <Riga nome="Se va bene"><Ritorno valuta={valuta} importo={n} tasso={max} /></Riga>
          </>
        )}
        <Bottone testo={n > massimo ? "Non ne hai abbastanza" : "Apri il fondo"} spento={occupato || n <= 0 || n > massimo} onPress={apri} />
      </Pannello>

      <View style={s.colonna}>
        {aperti.length === 0 && <Pannello titolo="Fondi aperti" colore={M.SPENTO}><Text style={s.nota}>Nessun fondo aperto.</Text></Pannello>}
        {aperti.map((f) => <Aperto key={f.id} f={f} occupato={occupato} ritira={() => esegui((x) => ritiraFondo(x, f.id), "Fondo ritirato")} />)}
        {chiusi.length > 0 && (
          <Pannello titolo="Ritirati" colore={M.SPENTO}>
            {chiusi.map((f) => <Riga key={f.id} nome={`${formatFull(f.importo)} ${f.valuta}, ${f.periodo_giorni} giorni`}><Text style={[s.esito, { color: f.tasso_perc < 0 ? M.ROSSO : M.VERDE }]}>{percento(f.tasso_perc)}</Text></Riga>)}
          </Pannello>
        )}
      </View>
    </DueColonne>
  );
}

const s = StyleSheet.create({
  alto:    { flexGrow: 1 },
  cresce:  { flex: 1 },
  colonna: { flexGrow: 1, gap: norm(10) },
  scelte:  { flexDirection: "row", gap: norm(6) },
  durate:  { flexDirection: "row", flexWrap: "wrap", gap: norm(6) },
  durata:  { flexBasis: "47%", flexGrow: 1, gap: norm(3) },
  tasso:   { fontSize: norm(12), fontWeight: "700", textAlign: "center" },
  ritorno: { flexDirection: "row", gap: norm(8) },
  nota:    { color: M.NOTA, fontSize: norm(12), lineHeight: norm(17) },
  esito:   { color: P.TEXT, fontSize: norm(13), fontWeight: "800" },
});
