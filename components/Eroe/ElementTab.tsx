import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Personaggio } from "@/lib/personaggi";
import {
  ELEMENTI_BASE,
  ELEMENTI_FUSI,
  LIVELLO_ELEMENTO,
  MAESTRIA_COLORE,
  calcolaElementoSuggerito,
  getElementoById,
  getMaestria,
  getMagiaById,
  puoSbloccare,
  sbloccaElementoUpdate,
  type SlotElemento,
} from "@/lib/data/elementi";
import { getElementoNascita } from "@/lib/data/razze";
import { Griglia } from "@/components/UI/Adattivi";
import { Bottone, Disegno, M, Pannello } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

interface ElementiTabProps {
  personaggio: Personaggio;
  aggiornaStat: (partial: Partial<Personaggio>) => Promise<void>;
}

// Un posto per la magia elementale: elemento, maestria e il suo incantesimo; vuoto se non c'è ancora
function PostoMagia({ slot, numero }: { slot: SlotElemento | undefined; numero: number }) {
  const el = slot ? getElementoById(slot.elemento_id) : undefined;
  if (!slot || !el) {
    return (
      <View style={[s.posto, { borderColor: M.SPENTO }]}>
        <View style={s.riga}>
          <Text style={s.piu}>+</Text>
          <View style={s.cresce}>
            <Text style={s.nome}>{numero === 1 ? "Primo" : "Secondo"} elemento</Text>
            <Text style={s.nota}>Nessuna magia</Text>
          </View>
        </View>
      </View>
    );
  }
  const maestria = getMaestria(slot.livello), magia = getMagiaById(el.id_incantesimo);
  return (
    <View style={[s.posto, { borderColor: el.colore, backgroundColor: el.colore + "2E" }]}>
      <View style={s.riga}>
        <Text style={s.emoji}>{el.emoji}</Text>
        <View style={s.cresce}>
          <Text style={s.nome}>{el.nome}</Text>
          <Text style={[s.nota, { color: MAESTRIA_COLORE[maestria], fontWeight: "700" }]}>Lv {slot.livello}, {maestria}</Text>
        </View>
      </View>
      {magia ? (
        <View style={s.magia}>
          <Text style={s.nomeMagia}>{magia.nome}</Text>
          {magia.descrizione ? <Text style={s.nota}>{magia.descrizione}</Text> : null}
          {(magia.danno_base || magia.consumo_mana) ? (
            <View style={s.numeri}>
              {magia.danno_base ? <View style={s.numero}><Disegno icona="attacca" lato={norm(20)} /><Text style={s.valore}>{magia.danno_base} danni</Text></View> : null}
              {magia.consumo_mana ? <View style={s.numero}><Disegno icona="mana" lato={norm(20)} /><Text style={s.valore}>{magia.consumo_mana} mana</Text></View> : null}
            </View>
          ) : null}
        </View>
      ) : <Text style={s.nota}>Nessuna magia</Text>}
    </View>
  );
}

// Elementi e magie dell'eroe
export default function ElementiTab({ personaggio: p, aggiornaStat }: ElementiTabProps) {
  const [scelto, setScelto] = useState<string | null>(null);
  const [salva, setSalva] = useState(false);
  const nascita = getElementoNascita(p.id_razza), sblocco = puoSbloccare(p);
  const suggerito = sblocco ? calcolaElementoSuggerito(p) : null;

  // Salva l'elemento scelto
  async function conferma() {
    if (!scelto || salva) return;
    setSalva(true);
    try { await aggiornaStat(sbloccaElementoUpdate(scelto)); } finally { setSalva(false); }
  }

  return (
    <View style={s.pagina}>
      {nascita ? (
        <Pannello titolo="Elemento di nascita" colore={nascita.colore}>
          <View style={s.riga}>
            <Text style={s.emoji}>{nascita.emoji}</Text>
            <View style={s.cresce}>
              <Text style={s.nome}>{[nascita.nome, nascita.segno].filter(Boolean).join(", ")}</Text>
              <Text style={s.nota}>Di {p.nome_razza}.{p.elementi?.[0] || sblocco ? "" : ` La magia elementale si sceglie al livello ${LIVELLO_ELEMENTO}.`}</Text>
            </View>
          </View>
        </Pannello>
      ) : null}

      {sblocco ? (
        <Pannello titolo="Scegli il tuo elemento" colore={M.VIOLA}>
          <Text style={s.nota}>Hai raggiunto il livello {LIVELLO_ELEMENTO}. Scegli il tuo elemento primario.</Text>
          <View style={s.carte} accessibilityRole="radiogroup">
            {ELEMENTI_BASE.map((el) => {
              const attivo = scelto === el.id;
              return (
                <Pressable key={el.id} style={[s.carta, { borderColor: attivo ? el.colore : M.SPENTO }, attivo && { backgroundColor: el.colore + "3D" }]} onPress={() => setScelto(el.id)} accessibilityRole="radio" accessibilityState={{ checked: attivo }}>
                  <Text style={s.emojiCarta}>{el.emoji}</Text>
                  <Text style={s.nome}>{el.nome}</Text>
                  <Text style={[s.nota, s.alCentro]}>{getMagiaById(el.id_incantesimo)?.nome ?? ""}</Text>
                  {el.id === suggerito && <Text style={s.consigliato}>Consigliato</Text>}
                </Pressable>
              );
            })}
          </View>
          <Bottone testo={salva ? "Un momento" : scelto ? `Scegli ${getElementoById(scelto)?.nome}` : "Seleziona un elemento"} spento={!scelto || salva} onPress={conferma} />
        </Pannello>
      ) : (
        <Pannello titolo="Magia elementale">
          <Griglia gap={norm(8)}>
            <PostoMagia slot={p.elementi?.[0]} numero={1} />
            <PostoMagia slot={p.elementi?.[1]} numero={2} />
          </Griglia>
        </Pannello>
      )}

      <Pannello titolo="Tutti gli elementi" destra={`${p.elementi?.length ?? 0}/${ELEMENTI_BASE.length + ELEMENTI_FUSI.length}`}>
        <Griglia gap={norm(6)}>
          {[...ELEMENTI_BASE, ...ELEMENTI_FUSI].map((el) => {
            const mio = p.elementi?.find((e) => e.elemento_id === el.id), maestria = mio ? getMaestria(mio.livello) : null;
            return (
              <View key={el.id} style={[s.voce, mio && { borderColor: el.colore, backgroundColor: el.colore + "2E" }]}>
                <Text style={[s.emojiVoce, !mio && s.spento]}>{el.emoji}</Text>
                <View style={s.cresce}>
                  <Text style={[s.nome, !mio && { color: M.NOTA }]}>{el.nome}</Text>
                  <Text style={s.nota}>{el.tipo}</Text>
                </View>
                {mio && maestria ? (
                  <View style={s.fine}>
                    <Text style={s.valore}>Lv {mio.livello}</Text>
                    <Text style={[s.nota, { color: MAESTRIA_COLORE[maestria], fontWeight: "700" }]}>{maestria}</Text>
                  </View>
                ) : <Text style={s.emojiVoce} accessibilityLabel="Bloccato">🔒</Text>}
              </View>
            );
          })}
        </Griglia>
      </Pannello>
    </View>
  );
}

const s = StyleSheet.create({
  pagina:     { gap: norm(12) },
  cresce:     { flex: 1 },
  riga:       { flexDirection: "row", alignItems: "center", gap: norm(10) },
  emoji:      { fontSize: norm(28) },
  nome:       { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  nota:       { color: M.NOTA, fontSize: norm(12), lineHeight: norm(17) },
  alCentro:   { textAlign: "center" },
  posto:      { gap: norm(8), padding: norm(10), borderWidth: 2, borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.05)" },
  piu:        { width: norm(30), color: M.NOTA, fontSize: norm(26), textAlign: "center" },
  magia:      { gap: norm(4), paddingTop: norm(8), borderTopWidth: 1, borderTopColor: "rgba(237,232,220,0.2)" },
  nomeMagia:  { color: P.GOLD_LT, fontSize: norm(13), fontWeight: "800" },
  numeri:     { flexDirection: "row", gap: norm(14) },
  numero:     { flexDirection: "row", alignItems: "center", gap: norm(5) },
  valore:     { color: P.TEXT, fontSize: norm(12.5), fontWeight: "700" },
  carte:      { flexDirection: "row", flexWrap: "wrap", gap: norm(7) },
  carta:      { flexBasis: norm(92), flexGrow: 1, alignItems: "center", gap: norm(2), padding: norm(8), borderWidth: 2, borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.05)" },
  emojiCarta: { fontSize: norm(28) },
  consigliato: { color: P.GOLD_LT, fontSize: norm(11.5), fontWeight: "800" },
  voce:       { flexDirection: "row", alignItems: "center", gap: norm(10), paddingHorizontal: norm(10), paddingVertical: norm(6), borderWidth: 2, borderColor: "#38332E", borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.03)" },
  emojiVoce:  { fontSize: norm(18) },
  spento:     { opacity: 0.5 },
  fine:       { alignItems: "flex-end" },
});
