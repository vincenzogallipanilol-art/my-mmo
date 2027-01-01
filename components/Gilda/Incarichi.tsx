import React, { useRef } from "react";
import { StyleSheet, Text } from "react-native";
import { REP_INCARICO, type Gilda, type Obiettivo } from "@/lib/data/gilde";
import { accettaIncarico, chiudiIncarico, incarichiDiOggi, progresso, tentaIncarico, type Stato } from "@/lib/logic/gilde";
import { calcolaStatTotali } from "@/components/Condivisi/Formulario";
import type { Personaggio } from "@/lib/personaggi";
import { Griglia } from "@/components/UI/Adattivi";
import { Barra, Bottone, M, Pannello } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { leggiPremio, leggiTiro, tinta, type Avviso, type Salva } from "./Comuni";

const ICONE: Record<Obiettivo["tipo"], string> = { nemici: "⚔️", missioni: "📜", luoghi: "🧭", oggetti: "📦", plico: "✉️", dado: "🎲" };
const SCRITTE: Record<Stato, string> = { nuovo: "", in_corso: "In corso", pronto: "Pronto", fatto: "Fatto", fallito: "Fallito" };

// Bacheca con i tre incarichi del giorno: si accettano e si consegnano in ogni sede delle gilde
export function Incarichi({ gilda, personaggio: p, citta, salva, avvisa }: { gilda: Gilda; personaggio: Personaggio; citta?: string; salva: Salva; avvisa: (a: Avviso) => void }) {
  const occupato = useRef(false), colore = tinta(gilda), righe = incarichiDiOggi(p, gilda, citta), stat = calcolaStatTotali(p);

  // Fa il passo successivo di un incarico: accettare, tentare la prova o consegnare
  async function procedi({ incarico, stato }: (typeof righe)[number]) {
    if (occupato.current) return;
    occupato.current = true;
    const o = incarico.obiettivo;
    if (o.tipo === "dado") {
      const t = tentaIncarico(p, gilda, incarico.id);
      if (t && (await salva(t.modifiche))) avvisa({ emoji: "🎲", titolo: t.tiro.riesce ? "Ci sei riuscito!" : "Non è andata", testo: `${leggiTiro(t.tiro, o.difficolta)}${t.premio ? `\n\n${leggiPremio(t.premio)}` : "\n\nDomani ci saranno altri incarichi."}` });
    } else if (stato === "nuovo") await salva(accettaIncarico(p, incarico, citta));
    else {
      const fine = chiudiIncarico(p, gilda, incarico.id, citta);
      if (fine && (await salva(fine.modifiche))) avvisa({ emoji: gilda.emoji, titolo: "Incarico concluso", testo: leggiPremio(fine.premio) });
    }
    occupato.current = false;
  }

  return (
    <>
      <Text style={s.nota}>Tre incarichi al giorno, {REP_INCARICO} reputazione l'uno. Li accetti e li consegni in qualsiasi sede delle gilde; quelli cominciati restano validi anche domani.</Text>
      <Griglia gap={norm(12)}>
        {righe.map((riga) => {
          const { incarico: i, voce, stato } = riga, o = i.obiettivo, chiuso = stato === "fatto" || stato === "fallito", conta = voce && !chiuso ? progresso(p, o, voce, citta) : null;
          return (
            <Pannello key={i.id} titolo={`${ICONE[o.tipo]} ${i.titolo}`} destra={SCRITTE[stato]} colore={stato === "pronto" ? M.VERDE : chiuso ? M.SPENTO : colore} stile={chiuso && s.spento}>
              <Text style={s.testo}>{i.testo}</Text>
              {o.tipo === "dado" && !chiuso ? <Text style={s.nota}>Tiri con {o.stat.toUpperCase()} ({stat[o.stat]}): serve almeno {o.difficolta}</Text> : null}
              {voce?.meta && !chiuso ? <Text style={s.meta}>{stato === "pronto" ? `Sei a ${voce.meta}: consegna qui` : `Da portare alla sede delle gilde di ${voce.meta}`}</Text> : null}
              {conta && o.tipo !== "plico" ? <Barra nome={o.tipo === "oggetti" ? o.nome : "Progresso"} val={conta.fatti} max={conta.su} colore={colore} /> : null}
              {stato === "nuovo" ? <Bottone testo={o.tipo === "dado" ? "Tenta" : "Accetta"} colore={colore} onPress={() => procedi(riga)} />
                : stato === "pronto" ? <Bottone testo={o.tipo === "oggetti" ? "Consegna" : "Riscuoti"} colore={M.VERDE} onPress={() => procedi(riga)} /> : null}
            </Pannello>
          );
        })}
      </Griglia>
    </>
  );
}

const s = StyleSheet.create({
  spento: { opacity: 0.6 },
  testo:  { color: P.TEXT, fontSize: norm(13.5), lineHeight: norm(19) },
  meta:   { color: P.GOLD_LT, fontSize: norm(13), fontWeight: "700" },
  nota:   { color: M.NOTA, fontSize: norm(12.5), lineHeight: norm(18) },
});
