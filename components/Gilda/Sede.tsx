import React, { useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CAPITOLI, GRADI, REP_CAPITOLO, gradoDi, type Gilda } from "@/lib/data/gilde";
import { accettaCapitolo, chiudiCapitolo, progresso, sedeDi, statoCapitolo } from "@/lib/logic/gilde";
import type { Personaggio } from "@/lib/personaggi";
import { Griglia } from "@/components/UI/Adattivi";
import { Barra, Bottone, M, Pannello } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { Maestro, leggiPremio, tinta, type Avviso, type Salva } from "./Comuni";

type Props = { gilda: Gilda; personaggio: Personaggio; citta?: string; salva: Salva; avvisa: (a: Avviso) => void };

// Scala dei gradi: quelli raggiunti sono accesi, ognuno con il suo vantaggio
function Gradi({ gilda, personaggio }: Pick<Props, "gilda" | "personaggio">) {
  const dati = personaggio.gilda_dati, grado = gradoDi(dati), rep = dati?.rep ?? 0, prossimo = GRADI[grado + 1], colore = tinta(gilda);
  const mancaStoria = prossimo && rep >= prossimo.rep;
  return (
    <Pannello titolo={`Grado: ${GRADI[grado].nome}`} destra={`${rep} reputazione`} colore={colore}>
      {prossimo && <Barra nome={`Verso ${prossimo.nome}`} val={Math.min(rep, prossimo.rep)} max={prossimo.rep} colore={colore} />}
      {mancaStoria ? <Text style={s.nota}>Per diventare {prossimo.nome} concludi la storia della gilda.</Text> : null}
      <View>
        {GRADI.map((g, i) => (
          <View key={g.nome} style={[s.grado, i > grado && s.spento]}>
            <Text style={[s.gradoNome, i === grado && { color: colore }]}>{i <= grado ? "✓" : "🔒"} {g.nome}</Text>
            <Text style={s.gradoTesto}>{i === 0 ? gilda.bonus_label : gilda.vantaggi[i - 1].testo}</Text>
          </View>
        ))}
      </View>
    </Pannello>
  );
}

// Un capitolo della storia, con il pulsante adatto al suo stato
function Capitolo({ indice, gilda, personaggio, citta, salva, avvisa }: Props & { indice: number }) {
  const occupato = useRef(false), c = gilda.storia[indice], stato = statoCapitolo(personaggio, gilda, indice, citta), voce = personaggio.gilda_dati?.capitolo;

  // Comincia o conclude il capitolo, una volta sola anche con un doppio tocco
  async function procedi() {
    if (occupato.current) return;
    occupato.current = true;
    if (stato === "nuovo") await salva(accettaCapitolo(personaggio, c, citta));
    const fine = stato === "pronto" ? chiudiCapitolo(personaggio, gilda, citta) : null;
    if (fine && (await salva(fine.modifiche))) avvisa({ emoji: "📜", titolo: c.titolo, testo: `“${c.fine}”\n\n${leggiPremio(fine.premio)}` });
    occupato.current = false;
  }

  if (stato === "chiuso") return <Text style={[s.chiuso, s.spento]}>🔒 Capitolo {indice + 1}: {indice > (personaggio.gilda_dati?.storia ?? 0) ? "si apre dopo il precedente" : `serve il grado di ${GRADI[c.grado].nome}`}</Text>;
  if (stato === "concluso") return <Text style={s.chiuso}>✓ {c.titolo}</Text>;
  const conta = voce ? progresso(personaggio, c.obiettivo, voce, citta) : null;
  return (
    <View style={s.capitolo}>
      <Text style={s.capitoloNome}>{indice + 1}. {c.titolo}</Text>
      <Text style={s.testo}>{c.testo}</Text>
      {voce?.meta && stato !== "pronto" ? <Text style={s.meta}>Da portare alla sede delle gilde di {voce.meta}</Text> : null}
      {conta && conta.su > 1 ? <Barra nome="Progresso" val={conta.fatti} max={conta.su} colore={tinta(gilda)} /> : null}
      <Text style={s.nota}>Premio: {REP_CAPITOLO[indice]} reputazione, EXP e argento</Text>
      {stato === "lontano" ? <Text style={s.nota}>Il maestro ti aspetta nella sede di {sedeDi(gilda)}.</Text>
        : stato === "in_corso" ? (conta && conta.fatti >= conta.su ? <Text style={s.meta}>Fatto: torna dal maestro a {sedeDi(gilda)}</Text> : null)
        : <Bottone testo={stato === "nuovo" ? "Accetta" : "Concludi il capitolo"} colore={stato === "nuovo" ? tinta(gilda) : M.VERDE} onPress={procedi} />}
    </View>
  );
}

// Sala del maestro: benvenuto, grado e storia
export function Sede(props: Props) {
  const { gilda, citta } = props, qui = citta === sedeDi(gilda);
  return (
    <Griglia>
      <View style={s.colonna}>
        {qui && <Pannello colore={tinta(gilda)}><Maestro gilda={gilda} battuta={gilda.saluto} /></Pannello>}
        <Gradi {...props} />
      </View>
      <Pannello titolo="La storia della gilda" destra={`${props.personaggio.gilda_dati?.storia ?? 0}/${CAPITOLI}`}>
        {gilda.storia.map((c, i) => <Capitolo key={c.titolo} indice={i} {...props} />)}
      </Pannello>
    </Griglia>
  );
}

const s = StyleSheet.create({
  colonna:    { gap: norm(12) },
  grado:      { flexDirection: "row", alignItems: "center", gap: norm(8), minHeight: norm(30), borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  gradoNome:  { width: norm(104), color: P.TEXT, fontSize: norm(13), fontWeight: "800" },
  gradoTesto: { flex: 1, color: M.NOTA, fontSize: norm(12.5) },
  spento:     { opacity: 0.55 },
  capitolo:   { gap: norm(8), padding: norm(10), borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.06)" },
  capitoloNome: { color: P.GOLD_LT, fontSize: norm(14.5), fontWeight: "800" },
  chiuso:     { color: P.TEXT, fontSize: norm(13), fontWeight: "700", paddingVertical: norm(4) },
  testo:      { color: P.TEXT, fontSize: norm(13), lineHeight: norm(19) },
  meta:       { color: P.GOLD_LT, fontSize: norm(13), fontWeight: "700" },
  nota:       { color: M.NOTA, fontSize: norm(12.5), lineHeight: norm(18) },
});
