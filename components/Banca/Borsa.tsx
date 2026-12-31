import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { DueColonne, FinestraScorrevole, Griglia } from "@/components/UI/Adattivi";
import { Bottone, M, Pannello, Scelta } from "@/components/UI/Pannelli";
import { formatFull } from "@/components/Condivisi/Formulario";
import { COMMISSIONE, GIORNI_GRAFICO, giornoDiOggi, MERCI, PEZZI_PER_LIVELLO, prezzoMerce, ricavoMerce, storicoMerce, type Merce } from "@/lib/data/merci";
import { compraMerce, pezziComprabili, spesaPer, vendiMerce } from "@/lib/logic/banca";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { CampoQuantita, Importo, Riga, type PropsScheda } from "./Comuni";
import { IconaMerce } from "./IconaMerce";

// Colore di una variazione: verde se sale, rosso se scende
function tinta(n: number): string {
  return n > 0 ? M.VERDE : n < 0 ? M.ROSSO : M.NOTA;
}

// Variazione rispetto a ieri, con la freccia così si capisce anche senza i colori
function Variazione({ m, oggi }: { m: Merce; oggi: number }) {
  const ieri = prezzoMerce(m, oggi - 1), v = Math.round(((prezzoMerce(m, oggi) - ieri) / ieri) * 100);
  return <Text style={[s.variazione, { color: tinta(v) }]} accessibilityLabel={`${v} per cento da ieri`}>{v > 0 ? "▲" : v < 0 ? "▼" : "="} {Math.abs(v)}%</Text>;
}

// Grafico del prezzo negli ultimi giorni, con il minimo e il massimo
function Grafico({ m, oggi }: { m: Merce; oggi: number }) {
  const prezzi = storicoMerce(m, oggi), min = Math.min(...prezzi), max = Math.max(...prezzi), scarto = max - min || 1;
  const punti = prezzi.map((v, i) => `${(i / (prezzi.length - 1)) * 300} ${94 - ((v - min) / scarto) * 88}`);
  return (
    <View accessible accessibilityLabel={`Prezzo degli ultimi ${GIORNI_GRAFICO} giorni: minimo ${min}, massimo ${max}`}>
      <View style={s.estremi}><Text style={s.nota}>Massimo {formatFull(max)}</Text><Text style={s.nota}>Ultimi {GIORNI_GRAFICO} giorni</Text></View>
      <View style={s.grafico}>
        <Svg width="100%" height="100%" viewBox="0 0 300 100" preserveAspectRatio="none">
          <Path d={`M0 100L${punti.join("L")}L300 100Z`} fill={P.GOLD + "2E"} />
          <Path d={`M${punti.join("L")}`} fill="none" stroke={P.GOLD_LT} strokeWidth={2} {...({ vectorEffect: "non-scaling-stroke" } as object)} />
        </Svg>
      </View>
      <View style={s.estremi}><Text style={s.nota}>Minimo {formatFull(min)}</Text><Text style={s.nota}>Oggi</Text></View>
    </View>
  );
}

// Finestra di una merce: andamento del prezzo, acquisto e vendita
function Dettaglio({ m, oggi, p, occupato, esegui, chiudi }: PropsScheda & { m: Merce; oggi: number; chiudi: () => void }) {
  const [vende, setVende] = useState(false);
  const [testo, setTesto] = useState("");
  const prezzo = prezzoMerce(m, oggi), possiede = p.merci?.[m.id]?.quantita ?? 0, limite = PEZZI_PER_LIVELLO * (p.livello ?? 1);
  const massimo = vende ? possiede : pezziComprabili(p, m), n = Number(testo), ricavo = ricavoMerce(prezzo, n), guadagno = ricavo - spesaPer(p, m, n);

  // Compra o vende i pezzi scelti e svuota il campo
  async function conferma() {
    const ok = await esegui((x) => (vende ? vendiMerce : compraMerce)(x, m, n), vende ? `Vendute: ${formatFull(n)} ${m.nome}` : `Comprate: ${formatFull(n)} ${m.nome}`);
    if (ok) setTesto("");
  }

  return (
    <View style={s.finestra}>
      <View style={s.testa}>
        <IconaMerce merce={m} lato={norm(40)} />
        <View style={s.cresce}><Text style={s.titolo} accessibilityRole="header">{m.nome}</Text><Text style={s.nota}>{m.regione}</Text></View>
        <View style={s.fine}><Importo valuta="argento" n={prezzo} misura={16} /><Variazione m={m} oggi={oggi} /></View>
      </View>
      <DueColonne>
        <View style={s.gruppo}>
          <Grafico m={m} oggi={oggi} />
          <Riga nome="Ne hai">{`${formatFull(possiede)} su ${formatFull(limite)}`}</Riga>
          {possiede > 0 && <Riga nome="Pagate in media"><Importo valuta="argento" n={spesaPer(p, m, 1)} /></Riga>}
        </View>
        <View style={s.gruppo}>
          <View style={s.scelte}>
            <View style={s.cresce}><Scelta testo="Compra" attivo={!vende} onPress={() => { setVende(false); setTesto(""); }} /></View>
            <View style={s.cresce}><Scelta testo="Vendi" attivo={vende} onPress={() => { setVende(true); setTesto(""); }} /></View>
          </View>
          <CampoQuantita valore={testo} cambia={setTesto} massimo={massimo} nome={vende ? "Quante ne vendi" : "Quante ne compri"} />
          {vende ? (
            <>
              <Riga nome={`Ricevi, tolto il ${COMMISSIONE}%`}><Importo valuta="argento" n={ricavo} /></Riga>
              <Riga nome={guadagno < 0 ? "Perdita" : "Guadagno"}><Importo valuta="argento" n={guadagno} segno colore={tinta(guadagno)} /></Riga>
            </>
          ) : <Riga nome="Costo"><Importo valuta="argento" n={prezzo * n} /></Riga>}
          <Bottone testo={n > massimo ? `Al massimo ${formatFull(massimo)}` : vende ? "Vendi" : "Compra"} spento={occupato || n <= 0 || n > massimo} onPress={conferma} />
          <Bottone testo="Chiudi" colore={M.SPENTO} onPress={chiudi} />
        </View>
      </DueColonne>
    </View>
  );
}

// Scheda della Borsa: le merci delle regioni con il prezzo di oggi
export default function Borsa(props: PropsScheda & { avviso: React.ReactNode }) {
  const [scelta, setScelta] = useState<Merce | null>(null);
  const oggi = giornoDiOggi(), { p } = props;
  return (
    <View style={s.gruppo}>
      <Pannello titolo="Merci delle regioni">
        <Text style={s.nota}>I prezzi cambiano ogni giorno. Compra quando costano poco e rivendi quando salgono. Puoi tenere {formatFull(PEZZI_PER_LIVELLO * (p.livello ?? 1))} pezzi per merce: il limite cresce con il tuo livello.</Text>
      </Pannello>
      <Griglia gap={norm(6)}>
        {MERCI.map((m) => {
          const quante = p.merci?.[m.id]?.quantita ?? 0;
          return (
            <Pressable key={m.id} style={({ pressed }) => [s.voce, quante > 0 && { borderColor: P.GOLD }, pressed && { opacity: 0.7 }]} onPress={() => setScelta(m)} accessibilityRole="button">
              <IconaMerce merce={m} lato={norm(34)} />
              <View style={s.cresce}>
                <Text style={s.nome} numberOfLines={1}>{m.nome}</Text>
                <Text style={s.nota} numberOfLines={1}>{m.regione}{quante > 0 ? `, ne hai ${formatFull(quante)}` : ""}</Text>
              </View>
              <View style={s.fine}><Importo valuta="argento" n={prezzoMerce(m, oggi)} misura={14.5} /><Variazione m={m} oggi={oggi} /></View>
            </Pressable>
          );
        })}
      </Griglia>
      <Modal visible={!!scelta} transparent animationType="fade" onRequestClose={() => setScelta(null)}>
        <View style={s.velo}>
          <FinestraScorrevole larga>{scelta && <Dettaglio key={scelta.id} {...props} m={scelta} oggi={oggi} chiudi={() => setScelta(null)} />}</FinestraScorrevole>
          {props.avviso}
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  gruppo:   { gap: norm(10) },
  cresce:   { flex: 1 },
  fine:     { alignItems: "flex-end", gap: norm(2) },
  scelte:   { flexDirection: "row", gap: norm(6) },
  voce:     { flexDirection: "row", alignItems: "center", gap: norm(10), padding: norm(8), borderWidth: 2, borderColor: "#38332E", borderRadius: norm(8), backgroundColor: M.RIQUADRO },
  nome:     { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  nota:     { color: M.NOTA, fontSize: norm(12), lineHeight: norm(17) },
  variazione: { fontSize: norm(12.5), fontWeight: "800" },
  velo:     { flex: 1, justifyContent: "center", padding: norm(12), backgroundColor: "rgba(5,5,8,0.88)" },
  finestra: { width: "100%", gap: norm(12), padding: norm(14), borderWidth: 2, borderColor: P.GOLD, borderRadius: norm(8), backgroundColor: M.RIQUADRO },
  testa:    { flexDirection: "row", alignItems: "center", gap: norm(10) },
  titolo:   { color: P.GOLD_LT, fontSize: norm(16), fontWeight: "800" },
  grafico:  { height: norm(110), borderWidth: 1, borderColor: M.SPENTO, backgroundColor: "#000" },
  estremi:  { flexDirection: "row", justifyContent: "space-between" },
});
