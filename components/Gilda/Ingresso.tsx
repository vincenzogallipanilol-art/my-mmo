import React, { useRef, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { GILDE, type Gilda } from "@/lib/data/gilde";
import { cercaIndizio, conosce, iscrivi, oggi, sedeDi } from "@/lib/logic/gilde";
import type { Personaggio } from "@/lib/personaggi";
import { ConfirmPopUp } from "@/components/Condivisi/Pop-Up";
import { Griglia } from "@/components/UI/Adattivi";
import { Bottone, M, Pannello } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { Maestro, tinta, type Avviso, type Salva } from "./Comuni";
import { Elenco, SchedaGilda } from "./Elenco";
import { ProvaIngresso } from "./ProvaIngresso";

type Props = { personaggio: Personaggio; citta?: string; salva: Salva; avvisa: (a: Avviso) => void };

// Segno sul muro della sede: chi lo riconosce scopre la gilda segreta. Si può cercare una volta al giorno
function SegnoSulMuro({ personaggio, salva, avvisa }: Omit<Props, "citta">) {
  const occupato = useRef(false), cercato = personaggio.gilda_dati?.cercato === oggi();
  // Lancia il dado della fortuna e racconta com'è andata
  async function cerca() {
    if (occupato.current) return;
    occupato.current = true;
    const { tiro, modifiche } = cercaIndizio(personaggio);
    if (await salva(modifiche)) avvisa(tiro.riesce
      ? { emoji: "🌑", titolo: "Il segno ti risponde", testo: "Sfiori l'incisione e una pietra scorre senza rumore. Dietro, qualcuno ti stava aspettando." }
      : { emoji: "🧱", titolo: "Solo un graffio", testo: "Per quanto lo guardi, sembra un muro come gli altri. Forse domani, con un'altra luce." });
    occupato.current = false;
  }
  return (
    <Pannello titolo="Un segno sul muro" colore={M.SPENTO}>
      <Text style={s.testo}>Dietro il bancone dei Ladri c'è un'incisione che nessuno guarda. Chi la indichi cambia discorso.</Text>
      <Text style={s.nota}>{cercato ? "Oggi l'hai già osservata. Riprova domani, oppure chiedi in città a Viper." : "Tiri con LUK, una volta al giorno."}</Text>
      <Bottone testo="Osserva meglio" colore={P.GOLD} spento={cercato} onPress={cerca} />
    </Pannello>
  );
}

// Sala per chi non ha ancora una gilda: chi ha sede qui accoglie e mette alla prova, le altre si leggono
export function Ingresso({ personaggio, citta, salva, avvisa }: Props) {
  const [prova, setProva] = useState<Gilda | null>(null);
  const [scelta, setScelta] = useState<Gilda | null>(null); // gilda di cui si chiede conferma
  const [salvando, setSalvando] = useState(false);
  const diQui = GILDE.filter((g) => sedeDi(g) === citta), aperte = diQui.filter((g) => conosce(personaggio, g)), nascosta = diQui.some((g) => !conosce(personaggio, g));

  // Iscrive il personaggio dopo la conferma
  async function conferma() {
    const modifiche = scelta && iscrivi(personaggio, scelta);
    if (!scelta || !modifiche || salvando) return;
    setSalvando(true);
    const riuscito = await salva(modifiche);
    setSalvando(false); setScelta(null);
    if (riuscito) avvisa({ emoji: scelta.emoji, titolo: `Benvenuto nella ${scelta.nome}!`, testo: `Il bonus è tuo per sempre: ${scelta.bonus_label}. Gli incarichi di oggi ti aspettano.` });
  }

  return (
    <>
      <Text style={s.nota}>{aperte.length ? "Si può far parte di una sola gilda, per sempre: scegli con calma." : "Qui nessuna gilda accoglie nuovi iscritti: ognuna lo fa solo nella sua sede."}</Text>
      {(aperte.length > 0 || nascosta) && (
        <Griglia gap={norm(12)}>
          {aperte.map((g) => (
            <SchedaGilda key={g.id} gilda={g}>
              <Maestro gilda={g} battuta={g.accoglienza} />
              <Bottone testo="Affronta la prova" colore={tinta(g)} onPress={() => setProva(g)} />
            </SchedaGilda>
          ))}
          {nascosta && <SegnoSulMuro personaggio={personaggio} salva={salva} avvisa={avvisa} />}
        </Griglia>
      )}
      <Text style={s.sezione} accessibilityRole="header">{aperte.length ? "Le altre gilde" : "Le gilde di Alyseum"}</Text>
      <Elenco personaggio={personaggio} tranne={diQui.map((g) => g.id)} />
      {prova && <ProvaIngresso gilda={prova} personaggio={personaggio} chiudi={() => setProva(null)} superata={() => { setScelta(prova); setProva(null); }} />}
      <ConfirmPopUp
        visible={!!scelta} titolo={scelta ? `Unirti alla ${scelta.nome}?` : ""} loading={salvando} labelConferma="Unisciti" labelAnnulla="Ci penso" colorConferma={scelta ? tinta(scelta) : M.VERDE}
        corpo={scelta ? `Ottieni ${scelta.bonus_label}.\n\nNon potrai più cambiare gilda.` : ""} onConferma={conferma} onAnnulla={() => setScelta(null)}
      />
    </>
  );
}

const s = StyleSheet.create({
  testo:   { color: P.TEXT, fontSize: norm(13.5), lineHeight: norm(19) },
  nota:    { color: M.NOTA, fontSize: norm(12.5), lineHeight: norm(18) },
  sezione: { color: P.GOLD_LT, fontSize: norm(15), fontWeight: "800", marginTop: norm(6) },
});
