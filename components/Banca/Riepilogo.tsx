import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { DueColonne } from "@/components/UI/Adattivi";
import { IconaValuta } from "@/components/UI/IconaValuta";
import { Bottone, M, Pannello } from "@/components/UI/Pannelli";
import { formatNum } from "@/components/Condivisi/Formulario";
import { isScaduto } from "@/lib/data/finanza";
import { giornoDiOggi, MERCI, prezzoMerce } from "@/lib/data/merci";
import { inBanca, inTasca, NOMI_VALUTE, ritiraFondo, VALUTE, type Valuta } from "@/lib/logic/banca";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { COLORI_VALUTE, Importo, Riga, type PropsScheda } from "./Comuni";

// Scrive giorno e ora di un movimento
function quando(t: number): string {
  return new Date(t).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

// Prima scheda della Banca: dove sono i soldi, i fondi da ritirare e gli ultimi movimenti
export default function Riepilogo({ p, occupato, esegui }: PropsScheda) {
  const aperti = (p.investimenti ?? []).filter((i) => !i.ritirato), pronti = aperti.filter((i) => isScaduto(i.started_at, i.periodo_giorni));
  const oggi = giornoDiOggi(), inMerci = MERCI.reduce((s, m) => s + (p.merci?.[m.id]?.quantita ?? 0) * prezzoMerce(m, oggi), 0);
  const movimenti = p.movimenti_banca ?? [];

  // Somma dei capitali fermi nei fondi di una valuta
  function neiFondi(v: Valuta): number {
    return aperti.filter((i) => i.valuta === v).reduce((s, i) => s + i.importo, 0);
  }

  return (
    <View style={s.pagina}>
      {pronti.length > 0 && (
        <Pannello titolo={pronti.length === 1 ? "Un fondo è pronto" : `${pronti.length} fondi sono pronti`} colore={M.VERDE}>
          {pronti.map((f) => (
            <View key={f.id} style={s.pronto}>
              <View style={s.cresce}><Importo valuta={f.valuta} n={f.importo} /><Text style={s.nota}>{f.tipo === "fisso" ? "Fisso" : "Variabile"}, {f.periodo_giorni} giorni</Text></View>
              <Bottone testo="Ritira" colore={M.VERDE} spento={occupato} stile={s.ritira} onPress={() => esegui((x) => ritiraFondo(x, f.id), "Fondo ritirato")} />
            </View>
          ))}
        </Pannello>
      )}

      <DueColonne gap={norm(10)} separa={norm(10)}>
        <Pannello titolo="I tuoi soldi" stile={s.alto}>
          <View style={s.tabella}>
            <Text style={[s.cella, s.capo, s.prima]}> </Text>
            {["Addosso", "In banca", "Nei fondi"].map((t) => <Text key={t} style={[s.cella, s.capo]}>{t}</Text>)}
          </View>
          {VALUTE.map((v) => (
            <View key={v} style={s.tabella} accessible accessibilityLabel={`${NOMI_VALUTE[v]}: addosso ${inTasca(p, v)}, in banca ${inBanca(p, v)}, nei fondi ${neiFondi(v)}`}>
              <View style={[s.cella, s.prima]}><IconaValuta valuta={v} lato={norm(20)} /></View>
              {[inTasca(p, v), inBanca(p, v), neiFondi(v)].map((n, i) => <Text key={i} style={[s.cella, s.numero, { color: n ? COLORI_VALUTE[v] : M.SPENTO }]}>{formatNum(n)}</Text>)}
            </View>
          ))}
          <Riga nome="Merci in Borsa, ai prezzi di oggi"><Importo valuta="argento" n={inMerci} /></Riga>
        </Pannello>

        <Pannello titolo="Ultimi movimenti" colore={M.SPENTO} stile={s.alto}>
          {movimenti.length === 0 && <Text style={s.nota}>Qui trovi le operazioni fatte in banca.</Text>}
          {movimenti.map((x, i) => (
            <View key={`${x.quando}-${i}`} style={s.movimento}>
              <View style={s.cresce}><Text style={s.testo}>{x.testo}</Text><Text style={s.nota}>{quando(x.quando)}</Text></View>
              <View style={s.fine}>{x.voci.map((v) => <Importo key={v.valuta} valuta={v.valuta} n={v.importo} segno misura={13} colore={v.importo < 0 ? M.ROSSO : M.VERDE} />)}</View>
            </View>
          ))}
        </Pannello>
      </DueColonne>
    </View>
  );
}

const s = StyleSheet.create({
  pagina:    { gap: norm(10) },
  alto:      { flexGrow: 1 },
  cresce:    { flex: 1, gap: norm(2) },
  pronto:    { flexDirection: "row", alignItems: "center", gap: norm(10) },
  ritira:    { flexGrow: 0, minWidth: norm(100) },
  tabella:   { flexDirection: "row", alignItems: "center", minHeight: norm(28) },
  cella:     { flex: 1, textAlign: "right" },
  prima:     { flex: 0.45, alignItems: "flex-start" },
  capo:      { color: M.NOTA, fontSize: norm(12), fontWeight: "700" },
  numero:    { fontSize: norm(14.5), fontWeight: "800" },
  movimento: { flexDirection: "row", alignItems: "center", gap: norm(10), paddingTop: norm(8), borderTopWidth: 1, borderTopColor: "#2A2620" },
  testo:     { color: P.TEXT, fontSize: norm(13), fontWeight: "700" },
  nota:      { color: M.NOTA, fontSize: norm(12) },
  fine:      { alignItems: "flex-end", gap: norm(2) },
});
