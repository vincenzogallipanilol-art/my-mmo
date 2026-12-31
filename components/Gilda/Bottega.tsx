import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GRADI, SCONTO_BOTTEGA_GILDA, getBonusGradi, gradoDi, type Gilda } from "@/lib/data/gilde";
import { ITEMS, RARITA_COLOR, fetchItemsFromSupabase } from "@/lib/data/items";
import { bottegaDi, type InVendita } from "@/lib/logic/gilde";
import type { Personaggio } from "@/lib/personaggi";
import { aggiungiItem, formatBonus } from "@/components/Condivisi/Formulario";
import PopUp from "@/components/Condivisi/Pop-Up";
import { Griglia } from "@/components/UI/Adattivi";
import { IconaValuta } from "@/components/UI/IconaValuta";
import { IconaOggetto, M } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { tinta, type Avviso, type Salva } from "./Comuni";

// Bottega riservata ai membri: due oggetti per grado, diversi ogni giorno
export function Bottega({ gilda, personaggio: p, salva, avvisa }: { gilda: Gilda; personaggio: Personaggio; salva: Salva; avvisa: (a: Avviso) => void }) {
  const [, setPronti] = useState(ITEMS.length > 0);
  const [aperto, setAperto] = useState<InVendita | null>(null);
  const occupato = useRef(false), grado = gradoDi(p.gilda_dati), sconto = getBonusGradi(p).sconto + SCONTO_BOTTEGA_GILDA;

  // Carica gli oggetti, se non lo sono già
  useEffect(() => {
    let vivo = true;
    fetchItemsFromSupabase().then(() => { if (vivo) setPronti(true); });
    return () => { vivo = false; };
  }, []);

  // Compra l'oggetto aperto, se il grado e l'argento bastano
  async function compra(v: InVendita) {
    if (occupato.current || v.grado > grado) return;
    if ((p.argento ?? 0) < v.prezzo) { setAperto(null); return avvisa({ emoji: "🪙", titolo: "Argento insufficiente", testo: `Servono ${v.prezzo.toLocaleString("it-IT")} monete d'argento, ne hai ${(p.argento ?? 0).toLocaleString("it-IT")}.` }); }
    occupato.current = true;
    const fatto = await salva({ argento: (p.argento ?? 0) - v.prezzo, inventario: aggiungiItem(p.inventario, v.item.id) });
    setAperto(null);
    if (fatto) avvisa({ emoji: "🛍️", titolo: "Acquistato", testo: `${v.item.nome} è nel tuo zaino.` });
    occupato.current = false;
  }

  const merce = bottegaDi(p, gilda);
  return (
    <>
      <View style={s.testa}>
        <Text style={[s.nota, s.cresce]}>Prezzi più bassi del {sconto}% rispetto alla Bottega. La merce cambia ogni giorno.</Text>
        <Text style={s.argento}>{(p.argento ?? 0).toLocaleString("it-IT")}</Text>
        <IconaValuta valuta="argento" lato={norm(18)} />
      </View>
      {merce.length === 0 && <Text style={s.nota}>Il bancone è vuoto: riprova tra poco.</Text>}
      <Griglia gap={norm(8)}>
        {merce.map((v) => {
          const chiuso = v.grado > grado;
          return (
            <Pressable key={v.item.id} style={({ pressed }) => [s.riga, { borderColor: chiuso ? "#38332E" : tinta(gilda) }, chiuso && s.spento, pressed && { opacity: 0.7 }]} onPress={() => setAperto(v)} accessibilityRole="button" accessibilityLabel={`${v.item.nome}, ${v.prezzo} argento${chiuso ? `, serve il grado di ${GRADI[v.grado].nome}` : ""}`}>
              <IconaOggetto item={v.item} lato={norm(46)} />
              <View style={s.cresce}>
                <Text style={s.nome} numberOfLines={1}>{v.item.nome}</Text>
                <Text style={[s.nota, { color: RARITA_COLOR[v.item.rarita], fontWeight: "700" }]}>{v.item.rarita}{v.item.livello_min > 1 ? `, livello ${v.item.livello_min}` : ""}</Text>
                <Text style={s.bonus} numberOfLines={1}>{formatBonus(v.item) || v.item.effetto}</Text>
              </View>
              {chiuso ? <Text style={s.serve}>🔒 {GRADI[v.grado].nome}</Text> : (
                <View style={s.prezzo}>
                  <Text style={[s.argento, (p.argento ?? 0) < v.prezzo && { color: M.ROSSO }]}>{v.prezzo.toLocaleString("it-IT")}</Text>
                  <IconaValuta valuta="argento" lato={norm(15)} />
                </View>
              )}
            </Pressable>
          );
        })}
      </Griglia>
      <PopUp
        visible={!!aperto} item={aperto?.item ?? null} onClose={() => setAperto(null)}
        extraInfo={aperto ? [{ label: "Prezzo per i membri", valore: `${aperto.prezzo.toLocaleString("it-IT")} argento` }, ...(aperto.grado > grado ? [{ label: "Grado richiesto", valore: GRADI[aperto.grado].nome }] : [])] : []}
        azioni={aperto && aperto.grado <= grado ? [{ label: "Compra", colore: M.VERDE, onPress: () => compra(aperto) }] : []}
      />
    </>
  );
}

const s = StyleSheet.create({
  testa:   { flexDirection: "row", alignItems: "center", gap: norm(6) },
  cresce:  { flex: 1 },
  nota:    { color: M.NOTA, fontSize: norm(12.5), lineHeight: norm(18) },
  argento: { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  riga:    { flexDirection: "row", alignItems: "center", gap: norm(10), padding: norm(8), borderWidth: 2, borderRadius: norm(8), backgroundColor: M.RIQUADRO },
  spento:  { opacity: 0.55 },
  nome:    { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  bonus:   { color: M.VERDE, fontSize: norm(12), fontWeight: "700" },
  serve:   { color: M.NOTA, fontSize: norm(12), fontWeight: "700" },
  prezzo:  { flexDirection: "row", alignItems: "center", gap: norm(4) },
});
